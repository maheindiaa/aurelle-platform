<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\CollectionModel;
use Config\Database;

class CollectionController extends BaseController
{
    private function model(): CollectionModel
    {
        return new CollectionModel();
    }

    /**
     * Get authenticated admin's store ID.
     */
    private function storeId(): int
    {
        $adminAuth = session()->get('admin_auth');

        return is_array($adminAuth) && !empty($adminAuth['store_id'])
            ? (int) $adminAuth['store_id']
            : 0;
    }

    /**
     * Synchronize products assigned to a collection.
     *
     * $manageTransaction = true:
     * Function manages its own transaction.
     *
     * $manageTransaction = false:
     * Uses the transaction started by the calling method.
     */
    private function syncProducts(
        int $collectionId,
        array $productIds,
        bool $manageTransaction = true
    ): bool {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return false;
        }

        $db = Database::connect();

        $productIds = array_values(
            array_unique(
                array_map('intval', $productIds)
            )
        );

        // Validate products before changing existing assignments.
        if (!empty($productIds)) {
            $validCount = $db->table('products')
                ->where('store_id', $storeId)
                ->whereIn('id', $productIds)
                ->countAllResults();

            if ($validCount !== count($productIds)) {
                return false;
            }
        }

        if ($manageTransaction) {
            $db->transBegin();
        }

        // Remove existing assignments.
        $deleted = $db->table('product_collections')
            ->where('store_id', $storeId)
            ->where('collection_id', $collectionId)
            ->delete();

        if (!$deleted || $db->transStatus() === false) {
            if ($manageTransaction) {
                $db->transRollback();
            }

            return false;
        }

        // Insert new assignments.
        if (!empty($productIds)) {
            $rows = [];

            foreach ($productIds as $productId) {
                $rows[] = [
                    'store_id'      => $storeId,
                    'collection_id' => $collectionId,
                    'product_id'    => $productId,
                    'created_at'    => date('Y-m-d H:i:s'),
                ];
            }

            $inserted = $db->table('product_collections')
                ->insertBatch($rows);

            if ($inserted === false || $db->transStatus() === false) {
                if ($manageTransaction) {
                    $db->transRollback();
                }

                return false;
            }
        }

        if ($db->transStatus() === false) {
            if ($manageTransaction) {
                $db->transRollback();
            }

            return false;
        }

        if ($manageTransaction) {
            $db->transCommit();

            if ($db->transStatus() === false) {
                return false;
            }
        }

        return true;
    }

    // GET /api/admin/collections
    public function index()
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Invalid admin store session.',
            ]);
        }

        $model = $this->model();

        $model->where('store_id', $storeId);

        $search = trim((string) $this->request->getGet('search'));

        if ($search !== '') {
            $model->groupStart()
                ->like('name', $search)
                ->orLike('slug', $search)
                ->groupEnd();
        }

        $data = $model
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'total'  => count($data),
            'data'   => $data,
        ]);
    }

    // GET /api/admin/collections/1
    public function show($id)
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Invalid admin store session.',
            ]);
        }

        $collection = $this->model()
            ->where('store_id', $storeId)
            ->find($id);

        if (!$collection) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Collection not found.',
            ]);
        }

        $products = Database::connect()
            ->table('product_collections')
            ->select('products.id, products.name, products.sku, products.price, products.featured_image')
            ->join(
                'products',
                'products.id = product_collections.product_id'
            )
            ->where('product_collections.store_id', $storeId)
            ->where('product_collections.collection_id', $id)
            ->where('products.store_id', $storeId)
            ->get()
            ->getResultArray();

        $collection['products'] = $products;

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $collection,
        ]);
    }

    // POST /api/admin/collections
    public function create()
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Invalid admin store session.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');

        $validation->setRules([
            'name'       => 'required|min_length[2]|max_length[150]',
            'slug'       => 'required|min_length[2]|max_length[180]',
            'status'     => 'permit_empty|in_list[active,inactive]',
            'sort_order' => 'permit_empty|integer',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $productIds = $data['product_ids'] ?? [];

        if (!is_array($productIds)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'Product IDs must be an array.',
            ]);
        }

        unset($data['product_ids']);

        $data['store_id'] = $storeId;

        $model = $this->model();
        $db = Database::connect();

        // Check for an existing or previously deleted collection.
        $deletedCollection = $model
            ->withDeleted()
            ->where('store_id', $storeId)
            ->where('slug', $data['slug'])
            ->first();

        $db->transBegin();

        // Restore previously deleted collection.
        if (
            $deletedCollection &&
            !empty($deletedCollection['deleted_at'])
        ) {
            $restoreSuccess = $db->table('collections')
                ->where('id', $deletedCollection['id'])
                ->where('store_id', $storeId)
                ->update([
                    'name'        => $data['name'],
                    'slug'        => $data['slug'],
                    'description' => $data['description'] ?? null,
                    'image'       => $data['image'] ?? null,
                    'status'      => $data['status'] ?? 'active',
                    'sort_order'  => $data['sort_order'] ?? 0,
                    'deleted_at'  => null,
                    'updated_at'  => date('Y-m-d H:i:s'),
                ]);

            if (!$restoreSuccess) {
                $db->transRollback();

                return $this->response->setStatusCode(400)->setJSON([
                    'status'  => 'error',
                    'message' => 'Collection could not be restored.',
                ]);
            }

            $id = (int) $deletedCollection['id'];
        } else {
            // Create new collection.
            $id = $model->insert($data);

            if (!$id) {
                $db->transRollback();

                return $this->response->setStatusCode(400)->setJSON([
                    'status'  => 'error',
                    'message' => 'Collection could not be created. Check for duplicate slug.',
                ]);
            }
        }

        // Assign products inside the current transaction.
        if (!$this->syncProducts((int) $id, $productIds, false)) {
            $db->transRollback();

            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'One or more selected products are invalid.',
            ]);
        }

        if ($db->transStatus() === false) {
            $db->transRollback();

            return $this->response->setStatusCode(500)->setJSON([
                'status'  => 'error',
                'message' => 'Collection transaction failed.',
            ]);
        }

        $db->transCommit();

        return $this->response->setStatusCode(201)->setJSON([
            'status'  => 'success',
            'message' => 'Collection created successfully.',
            'id'      => $id,
        ]);
    }

    // PUT /api/admin/collections/1
    public function update($id)
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Invalid admin store session.',
            ]);
        }

        $model = $this->model();

        $collection = $model
            ->where('store_id', $storeId)
            ->find($id);

        if (!$collection) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Collection not found.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');

        $validation->setRules([
            'name'       => 'required|min_length[2]|max_length[150]',
            'slug'       => 'required|min_length[2]|max_length[180]',
            'status'     => 'permit_empty|in_list[active,inactive]',
            'sort_order' => 'permit_empty|integer',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $productIds = $data['product_ids'] ?? null;

        if ($productIds !== null && !is_array($productIds)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'Product IDs must be an array.',
            ]);
        }

        unset(
            $data['product_ids'],
            $data['store_id'],
            $data['deleted_at']
        );

        $db = Database::connect();

        $db->transBegin();

        // Update collection.
        if (!$model->update($id, $data)) {
            $db->transRollback();

            return $this->response->setStatusCode(400)->setJSON([
                'status'  => 'error',
                'message' => 'Collection update failed. Check for duplicate slug.',
            ]);
        }

        // Synchronize products only when product_ids is provided.
        if (
            $productIds !== null &&
            !$this->syncProducts((int) $id, $productIds, false)
        ) {
            $db->transRollback();

            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'One or more selected products are invalid.',
            ]);
        }

        if ($db->transStatus() === false) {
            $db->transRollback();

            return $this->response->setStatusCode(500)->setJSON([
                'status'  => 'error',
                'message' => 'Collection transaction failed.',
            ]);
        }

        $db->transCommit();

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Collection updated successfully.',
        ]);
    }

    // POST /api/admin/collections/1/products
    public function assignProducts($id)
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Invalid admin store session.',
            ]);
        }

        $collection = $this->model()
            ->where('store_id', $storeId)
            ->find($id);

        if (!$collection) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Collection not found.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];

        $productIds = $data['product_ids'] ?? null;

        if (!is_array($productIds)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'Please provide product_ids as an array.',
            ]);
        }

        if (!$this->syncProducts((int) $id, $productIds)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => 'One or more selected products are invalid.',
            ]);
        }

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Collection products updated successfully.',
        ]);
    }

    // DELETE /api/admin/collections/1
    public function delete($id)
    {
        $storeId = $this->storeId();

        if ($storeId <= 0) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Invalid admin store session.',
            ]);
        }

        $model = $this->model();

        $collection = $model
            ->where('store_id', $storeId)
            ->find($id);

        if (!$collection) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Collection not found.',
            ]);
        }

        if (!$model->delete($id)) {
            return $this->response->setStatusCode(400)->setJSON([
                'status'  => 'error',
                'message' => 'Collection could not be deleted.',
            ]);
        }

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Collection deleted successfully.',
        ]);
    }
}
