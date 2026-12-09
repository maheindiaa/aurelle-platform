<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Models\InventoryMovementModel;
use App\Models\ProductModel;
use App\Services\Admin\AuditLogService;
use App\Services\Admin\StoreRoleService;

class InventoryController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/inventory
     */
    public function index()
    {
        $ctx = $this->requireContext('store.inventory.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $search = trim((string) $this->request->getGet('search'));
        $stockFilter = trim((string) $this->request->getGet('stock_filter'));

        $model = (new ProductModel())
            ->select('id, name, sku, category, price, stock, status, featured_image, updated_at')
            ->where('store_id', $storeId);

        if ($search !== '') {
            $model->groupStart()
                ->like('name', $search)
                ->orLike('sku', $search)
                ->orLike('category', $search)
                ->groupEnd();
        }

        if ($stockFilter === 'low_stock') {
            $model->where('stock >', 0)->where('stock <=', 5);
        } elseif ($stockFilter === 'out_of_stock') {
            $model->where('stock', 0);
        } elseif ($stockFilter === 'in_stock') {
            $model->where('stock >', 5);
        }

        $products = $model->orderBy('stock', 'ASC')->findAll();

        $allStats = db_connect()->table('products')
            ->select("
                COUNT(*) AS total_skus,
                COALESCE(SUM(stock), 0) AS total_units,
                SUM(CASE WHEN stock > 0 AND stock <= 5 THEN 1 ELSE 0 END) AS low_stock_count,
                SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END) AS out_of_stock_count
            ", false)
            ->where('store_id', $storeId)
            ->where('deleted_at', null)
            ->get()
            ->getRowArray() ?? [];

        return $this->jsonSuccess([
            'total'   => count($products),
            'summary' => [
                'total_skus'         => (int) ($allStats['total_skus'] ?? 0),
                'total_units'        => (int) ($allStats['total_units'] ?? 0),
                'low_stock_count'    => (int) ($allStats['low_stock_count'] ?? 0),
                'out_of_stock_count' => (int) ($allStats['out_of_stock_count'] ?? 0),
            ],
            'data'    => $products,
        ]);
    }

    /**
     * POST /api/store-admin/inventory/adjust
     */
    public function adjust()
    {
        $ctx = $this->requireContext('store.inventory.adjust');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $adminId = (int) $ctx['id'];
        $data = $this->readInput();

        $validation = service('validation');
        $validation->setRules([
            'product_id'    => 'required|integer',
            'movement_type' => 'required|in_list[increase,decrease,set]',
            'quantity'      => 'required|integer|greater_than_equal_to[0]',
            'reason'        => 'permit_empty|max_length[255]',
        ]);

        if (!$validation->run($data)) {
            return $this->jsonError('Invalid inventory adjustment input.', 422, ['errors' => $validation->getErrors()]);
        }

        $productId = (int) $data['product_id'];
        $quantity = (int) $data['quantity'];
        $movementType = (string) $data['movement_type'];
        $reason = trim((string) ($data['reason'] ?? ''));

        $db = db_connect();
        $db->transBegin();

        try {
            $product = $db->query(
                'SELECT id, name, sku, stock FROM products WHERE store_id = ? AND id = ? AND deleted_at IS NULL FOR UPDATE',
                [$storeId, $productId]
            )->getRowArray();

            if (!$product) {
                $db->transRollback();
                return $this->jsonError('Product not found in your store.', 404);
            }

            $previous = (int) $product['stock'];
            if ($movementType === 'increase') {
                $newStock = $previous + $quantity;
            } elseif ($movementType === 'decrease') {
                $newStock = $previous - $quantity;
            } else {
                $newStock = $quantity;
            }

            if ($newStock < 0) {
                $db->transRollback();
                return $this->jsonError('Stock cannot become negative.', 422);
            }

            (new ProductModel())->update($product['id'], ['stock' => $newStock]);

            (new InventoryMovementModel())->insert([
                'store_id'       => $storeId,
                'admin_user_id'  => $adminId,
                'product_id'     => $product['id'],
                'movement_type'  => $movementType,
                'quantity'       => $quantity,
                'previous_stock' => $previous,
                'new_stock'      => $newStock,
                'reason'         => $reason !== '' ? $reason : null,
                'created_at'     => date('Y-m-d H:i:s'),
            ]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Database transaction failed.');
            }

            $db->transCommit();

            AuditLogService::record(
                'inventory.adjusted',
                $adminId,
                $storeId,
                StoreRoleService::STORE_ADMIN_SLUG,
                'product',
                (int) $product['id'],
                "Stock adjusted for {$product['name']} ({$previous} -> {$newStock}).",
                [
                    'sku'            => $product['sku'],
                    'movement_type'  => $movementType,
                    'quantity'       => $quantity,
                    'previous_stock' => $previous,
                    'new_stock'      => $newStock,
                ],
                $this->request
            );

            return $this->jsonSuccess([
                'message'        => 'Stock updated successfully.',
                'previous_stock' => $previous,
                'new_stock'      => $newStock,
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'StoreAdmin inventory adjust failed: ' . $e->getMessage());
            return $this->jsonError('Unable to update stock.', 500);
        }
    }

    /**
     * GET /api/store-admin/inventory/history
     * GET /api/store-admin/inventory/history/{productId}
     */
    public function history($productId = null)
    {
        $ctx = $this->requireContext('store.inventory.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $db = db_connect();

        $builder = $db->table('inventory_movements im')
            ->select('im.*, p.name AS product_name, p.sku AS product_sku, au.name AS performed_by_name, au.user_id AS performed_by_user_id')
            ->join('products p', 'p.id = im.product_id AND p.store_id = im.store_id')
            ->join('admin_users au', 'au.id = im.admin_user_id', 'left')
            ->where('im.store_id', $storeId);

        if ($productId !== null) {
            $pid = (int) $productId;
            $product = (new ProductModel())->where('store_id', $storeId)->find($pid);
            if (!$product) {
                return $this->jsonError('Product not found in your store.', 404);
            }
            $builder->where('im.product_id', $pid);
        }

        $movementType = trim((string) $this->request->getGet('movement_type'));
        if (in_array($movementType, ['increase', 'decrease', 'set'], true)) {
            $builder->where('im.movement_type', $movementType);
        }

        $from = trim((string) $this->request->getGet('from'));
        $to = trim((string) $this->request->getGet('to'));
        if ($from !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
            $builder->where('im.created_at >=', $from . ' 00:00:00');
        }
        if ($to !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
            $builder->where('im.created_at <=', $to . ' 23:59:59');
        }

        $history = $builder->orderBy('im.id', 'DESC')->limit(200)->get()->getResultArray();

        return $this->jsonSuccess([
            'total' => count($history),
            'data'  => $history,
        ]);
    }
}
