<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\ProductModel;
use App\Models\MaterialModel;
use Config\Database;

class ProductController extends BaseController
{
    private function storeId(): int
    {
        $admin = session()->get('admin_auth');
        return (int) ($admin['store_id'] ?? 1);
    }
    /**
    * Validate selected materials and return their IDs.
    */
    private function validateMaterialIds(array $data): array
    {
        $materialIds = $data['material_ids'] ?? [];

        if (!is_array($materialIds)) {
            $materialIds = [$materialIds];
        }

        $materialIds = array_values(array_unique(array_filter(
            array_map('intval', $materialIds),
            static fn ($id) => $id > 0
        )));

        if (empty($materialIds)) {
            return [];
        }

        $validMaterials = (new MaterialModel())
            ->where('store_id', $this->storeId())
            ->where('status', 'active')
            ->whereIn('id', $materialIds)
            ->findAll();

        if (count($validMaterials) !== count($materialIds)) {
            throw new \RuntimeException(
                'One or more selected materials are invalid or inactive.'
            );
        }

        return $materialIds;
    }

    /**
    * Sync product materials in product_materials table.
    */
    private function syncProductMaterials(int $productId, array $materialIds): void
    {
        $db = Database::connect();

        // Remove previous selections for this product.
        $db->table('product_materials')
            ->where('store_id', $this->storeId())
            ->where('product_id', $productId)
            ->delete();

        // Insert current selections.
        if (!empty($materialIds)) {
            $rows = [];

            foreach ($materialIds as $materialId) {
                $rows[] = [
                    'store_id' => $this->storeId(),
                    'product_id' => $productId,
                    'material_id' => $materialId,
                ];
            }

            $db->table('product_materials')->insertBatch($rows);
        }
    }

    /**
     * Read multipart FormData or JSON safely.
     */
    private function getProductData(): array
    {
        $contentType = strtolower(
            $this->request->getHeaderLine('Content-Type')
        );

        if (str_contains($contentType, 'application/json')) {
            return $this->request->getJSON(true) ?? [];
        }

        return $this->request->getPost() ?? [];
    }

    /**
     * Handle optional product image upload.
     */
    private function uploadProductImage(): ?string
    {
        $file = $this->request->getFile('featured_image');

        if (!$file || !$file->isValid() || $file->hasMoved()) {
            return null;
        }

        $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

        if (!in_array($file->getMimeType(), $allowedTypes, true)) {
            throw new \RuntimeException(
                'Only JPG, PNG and WEBP images are allowed.'
            );
        }

        if ($file->getSizeByUnit('mb') > 5) {
            throw new \RuntimeException(
                'Product image must not exceed 5 MB.'
            );
        }

        $uploadPath = FCPATH . 'uploads/products';

        if (!is_dir($uploadPath)) {
            mkdir($uploadPath, 0755, true);
        }

        $newName = $file->getRandomName();
        $file->move($uploadPath, $newName);

        return 'uploads/products/' . $newName;
    }

    private function validateProduct(array $data)
    {
        $validation = service('validation');

        $validation->setRules([
            'name' => 'required|min_length[2]|max_length[200]',
            'slug' => 'required|min_length[2]|max_length[220]',
            'sku' => 'required|max_length[100]',
            'price' => 'required|decimal',
            'stock' => 'permit_empty|integer',
            'status' => 'required|in_list[draft,active,inactive]',
            'gender' => 'permit_empty|in_list[for_her,for_him,unisex]',
        ]);

        if (!$validation->run($data)) {
            return $validation->getErrors();
        }

        return [];
    }

    // GET /api/admin/products
    public function index()
    {
        $products = (new ProductModel())
            ->where('store_id', $this->storeId())
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'total' => count($products),
            'data' => $products,
        ]);
    }

    // GET /api/admin/products/{id}
    public function show($id)
    {
        $product = (new ProductModel())
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$product) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $db = \Config\Database::connect();

        $materialRows = $db->table('product_materials')
            ->select('material_id')
            ->where('store_id', $this->storeId())
            ->where('product_id', $id)
            ->get()
            ->getResultArray();

        $product['material_ids'] = array_map(
            static fn ($row) => (int) $row['material_id'],
            $materialRows
        );

        return $this->response->setJSON([
            'status' => 'success',
            'data' => $product,
        ]);
    }
    

    // POST /api/admin/products
    public function create()
    {
        $data = $this->getProductData();

        $errors = $this->validateProduct($data);

        if ($errors) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $errors,
            ]);
        }

        try {
            $materialIds = $this->validateMaterialIds($data);
            $db = Database::connect();
            $db->transBegin();
            $imagePath = $this->uploadProductImage();

            $productData = [
                'store_id' => $this->storeId(),
                'name' => trim($data['name']),
                'slug' => trim($data['slug']),
                'sku' => trim($data['sku']),
                'description' => $data['description'] ?? null,
                'category' => $data['category'] ?? null,
                'material' => $data['material'] ?? null,
                'gender' => $data['gender'] ?? 'unisex',
                'price' => $data['price'],
                'compare_at_price' => !empty($data['compare_at_price'])
                    ? $data['compare_at_price']
                    : null,
                'stock' => (int) ($data['stock'] ?? 0),
                'status' => $data['status'],
                'is_featured' => !empty($data['is_featured']) ? 1 : 0,
            ];

            if ($imagePath) {
                $productData['featured_image'] = $imagePath;
            }

            $model = new ProductModel();
            $id = $model->insert($productData);

            if (!$id) {
                $db->transRollback();

                return $this->response->setStatusCode(400)->setJSON([
                    'status' => 'error',
                    'message' => 'Product could not be created.',
                    'errors' => $model->errors(),
                ]);
            }

            $this->syncProductMaterials((int) $id, $materialIds);

            if ($db->transStatus() === false) {
                $db->transRollback();

                return $this->response->setStatusCode(500)->setJSON([
                    'status' => 'error',
                    'message' => 'Product and materials could not be saved.',
                ]);
            }

            $db->transCommit();

            return $this->response->setStatusCode(201)->setJSON([
                'status' => 'success',
                'message' => 'Product created successfully.',
                'id' => $id,
            ]);

        } catch (\Throwable $e) {
            if (isset($db)) {
                $db->transRollback();
            }
            log_message('error', 'Product creation failed: ' . $e->getMessage());

            return $this->response->setStatusCode(500)->setJSON([
                'status' => 'error',
                'message' => $e->getMessage(),
            ]);
        }
    }

    // PUT /api/admin/products/{id}
    public function update($id)
    {
        $model = new ProductModel();

        $product = $model
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$product) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $data = $this->getProductData();

        $errors = $this->validateProduct($data);

        if ($errors) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $errors,
            ]);
        }

        try {
            $materialIds = $this->validateMaterialIds($data);

            $db = Database::connect();
            $db->transBegin();


            $productData = [
                'name' => trim($data['name']),
                'slug' => trim($data['slug']),
                'sku' => trim($data['sku']),
                'description' => $data['description'] ?? null,
                'category' => $data['category'] ?? null,
                'material' => $data['material'] ?? null,
                'gender' => $data['gender'] ?? ($product['gender'] ?? 'unisex'),
                'price' => $data['price'],
                'compare_at_price' => !empty($data['compare_at_price'])
                    ? $data['compare_at_price']
                    : null,
                'stock' => (int) ($data['stock'] ?? 0),
                'status' => $data['status'],
                'is_featured' => !empty($data['is_featured']) ? 1 : 0,
            ];

            $imagePath = $this->uploadProductImage();

            if ($imagePath) {
                $productData['featured_image'] = $imagePath;
            }

            if (!$model->update($id, $productData)) {
                $db->transRollback();

                return $this->response->setStatusCode(400)->setJSON([
                    'status' => 'error',
                    'message' => 'Product could not be updated.',
                    'errors' => $model->errors(),
                ]);
            }

            $this->syncProductMaterials((int) $id, $materialIds);

            if ($db->transStatus() === false) {
                $db->transRollback();

                return $this->response->setStatusCode(500)->setJSON([
                    'status' => 'error',
                    'message' => 'Product materials could not be updated.',
                ]);
            }

            $db->transCommit();

            return $this->response->setJSON([
                'status' => 'success',
                'message' => 'Product updated successfully.',
            ]);

        } catch (\Throwable $e) {
            if (isset($db)) {
                $db->transRollback();
            }
            log_message('error', 'Product update failed: ' . $e->getMessage());

            return $this->response->setStatusCode(500)->setJSON([
                'status' => 'error',
                'message' => $e->getMessage(),
            ]);
        }
    }

    // DELETE /api/admin/products/{id}
    public function delete($id)
    {
        $model = new ProductModel();

        $product = $model
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$product) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        if (!$model->delete($id)) {
            return $this->response->setStatusCode(400)->setJSON([
                'status' => 'error',
                'message' => 'Product could not be deleted.',
            ]);
        }

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Product deleted successfully.',
        ]);
    }
}
