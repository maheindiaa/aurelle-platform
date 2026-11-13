<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\ProductModel;
use App\Models\InventoryMovementModel;

class InventoryController extends BaseController
{
    private function storeId(): int
    {
        return (int) (session()->get('admin_auth')['store_id'] ?? 1);
    }

    // GET /api/admin/inventory
    public function index()
    {
        $products = (new ProductModel())
            ->where('store_id', $this->storeId())
            ->select('id, name, sku, stock, status')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'total' => count($products),
            'data' => $products,
        ]);
    }

    // POST /api/admin/inventory/adjust
    public function adjust()
    {
        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');
        $validation->setRules([
            'product_id' => 'required|integer',
            'movement_type' => 'required|in_list[increase,decrease,set]',
            'quantity' => 'required|integer|greater_than_equal_to[0]',
            'reason' => 'permit_empty|max_length[255]',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $db = db_connect();
        $db->transBegin();

        try {
            $product = $db->query(
                'SELECT * FROM products
                WHERE store_id = ? AND id = ? AND deleted_at IS NULL
                FOR UPDATE',
                [$this->storeId(), (int) $data['product_id']]
            )->getRowArray();

            if (!$product) {
                $db->transRollback();

                return $this->response->setStatusCode(404)->setJSON([
                    'status' => 'error',
                    'message' => 'Product not found.',
                ]);
            }

            $previous = (int) $product['stock'];
            $quantity = (int) $data['quantity'];

            if ($data['movement_type'] === 'increase') {
                $newStock = $previous + $quantity;
            } elseif ($data['movement_type'] === 'decrease') {
                $newStock = $previous - $quantity;
            } else {
                $newStock = $quantity;
            }

            if ($newStock < 0) {
                $db->transRollback();

                return $this->response->setStatusCode(422)->setJSON([
                    'status' => 'error',
                    'message' => 'Insufficient stock.',
                ]);
            }

            (new ProductModel())->update($product['id'], [
                'stock' => $newStock,
            ]);

            (new InventoryMovementModel())->insert([
                'store_id' => $this->storeId(),
                'product_id' => $product['id'],
                'movement_type' => $data['movement_type'],
                'quantity' => $quantity,
                'previous_stock' => $previous,
                'new_stock' => $newStock,
                'reason' => $data['reason'] ?? null,
                'created_at' => date('Y-m-d H:i:s'),
            ]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Database transaction failed.');
            }

            $db->transCommit();

            return $this->response->setJSON([
                'status' => 'success',
                'message' => 'Stock updated successfully.',
                'previous_stock' => $previous,
                'new_stock' => $newStock,
            ]);

        } catch (\Throwable $e) {
            $db->transRollback();

            log_message('error', 'Inventory adjustment failed: ' . $e->getMessage());

            return $this->response->setStatusCode(500)->setJSON([
                'status' => 'error',
                'message' => 'Unable to update stock.',
            ]);
        }
    }

    // GET /api/admin/inventory/history/1
    public function history($productId)
    {
        $product = (new ProductModel())
            ->where('store_id', $this->storeId())
            ->find($productId);

        if (!$product) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $history = (new InventoryMovementModel())
            ->where('store_id', $this->storeId())
            ->where('product_id', $productId)
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'product' => $product['name'],
            'total' => count($history),
            'data' => $history,
        ]);
    }
}
