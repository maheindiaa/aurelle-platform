<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Models\CategoryModel;
use App\Models\CollectionModel;
use App\Models\MaterialModel;
use App\Models\ProductImageModel;
use App\Models\ProductModel;
use App\Models\ProductSpecificationModel;
use App\Models\ProductVariantModel;
use App\Models\ProductVideoModel;
use App\Services\Admin\AuditLogService;
use App\Services\Admin\StoreRoleService;
use Config\Database;

class ProductController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/products
     */
    public function index()
    {
        $ctx = $this->requireContext('store.products.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $search = trim((string) $this->request->getGet('search'));
        $status = trim((string) $this->request->getGet('status'));
        $category = trim((string) $this->request->getGet('category'));
        $stockFilter = trim((string) $this->request->getGet('stock_filter'));

        $model = (new ProductModel())
            ->where('store_id', $storeId);

        if ($search !== '') {
            $model->groupStart()
                ->like('name', $search)
                ->orLike('sku', $search)
                ->orLike('category', $search)
                ->groupEnd();
        }

        if (in_array($status, ['active', 'draft', 'inactive'], true)) {
            $model->where('status', $status);
        }

        if ($category !== '') {
            $model->where('category', $category);
        }

        if ($stockFilter === 'low_stock') {
            $model->where('stock >', 0)->where('stock <=', 5);
        } elseif ($stockFilter === 'out_of_stock') {
            $model->where('stock', 0);
        } elseif ($stockFilter === 'in_stock') {
            $model->where('stock >', 5);
        }

        $products = $model->orderBy('id', 'DESC')->findAll();

        return $this->jsonSuccess([
            'total' => count($products),
            'data'  => $products,
        ]);
    }

    /**
     * GET /api/store-admin/products/meta
     * Returns store-specific categories, collections, and materials for product forms.
     */
    public function meta()
    {
        $ctx = $this->requireContext('store.products.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];

        $categories = (new CategoryModel())
            ->where('store_id', $storeId)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        $collections = (new CollectionModel())
            ->where('store_id', $storeId)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        $materials = (new MaterialModel())
            ->where('store_id', $storeId)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        return $this->jsonSuccess([
            'categories'  => $categories,
            'collections' => $collections,
            'materials'   => $materials,
        ]);
    }

    /**
     * GET /api/store-admin/products/{id}
     */
    public function show($id)
    {
        $ctx = $this->requireContext('store.products.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $productId = (int) $id;

        $product = (new ProductModel())
            ->where('store_id', $storeId)
            ->find($productId);

        if (!$product) {
            return $this->jsonError('Product not found.', 404);
        }

        $db = Database::connect();

        $materialRows = $db->table('product_materials')
            ->select('material_id')
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->get()
            ->getResultArray();

        $product['material_ids'] = array_map(
            static fn ($row) => (int) $row['material_id'],
            $materialRows
        );

        $collectionRows = $db->table('product_collections')
            ->select('collection_id')
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->get()
            ->getResultArray();

        $product['collection_ids'] = array_map(
            static fn ($row) => (int) $row['collection_id'],
            $collectionRows
        );

        $product['variants'] = (new ProductVariantModel())
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->findAll();

        $product['specifications'] = (new ProductSpecificationModel())
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->first();

        $product['images'] = (new ProductImageModel())
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        $product['videos'] = (new ProductVideoModel())
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        return $this->jsonSuccess([
            'data' => $product,
        ]);
    }

    /**
     * POST /api/store-admin/products
     */
    public function create()
    {
        $ctx = $this->requireContext('store.products.create');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $data = $this->readInput();

        $errors = $this->validateProduct($data);
        if (!empty($errors)) {
            return $this->jsonError('Please fix the product validation errors.', 422, ['errors' => $errors]);
        }

        $db = Database::connect();
        $uploadedPaths = [];

        try {
            $materialIds = $this->validateMaterialIds($storeId, $data);
            $collectionIds = $this->validateCollectionIds($storeId, $data);

            $db->transBegin();
            $imagePath = $this->uploadFeaturedImage();
            if ($imagePath) {
                $uploadedPaths[] = $imagePath;
            }

            $productData = [
                'store_id'         => $storeId,
                'name'             => trim((string) $data['name']),
                'slug'             => $this->normalizeSlug((string) $data['slug']),
                'sku'              => trim((string) $data['sku']),
                'description'      => $data['description'] ?? null,
                'category'         => $data['category'] ?? null,
                'material'         => $data['material'] ?? null,
                'gender'           => $data['gender'] ?? 'unisex',
                'price'            => $data['price'],
                'compare_at_price' => !empty($data['compare_at_price']) ? $data['compare_at_price'] : null,
                'stock'            => max(0, (int) ($data['stock'] ?? 0)),
                'status'           => $data['status'],
                'is_featured'      => !empty($data['is_featured']) ? 1 : 0,
            ];

            if ($imagePath) {
                $productData['featured_image'] = $imagePath;
            }

            $model = new ProductModel();
            $productId = $model->insert($productData);

            if (!$productId) {
                throw new \RuntimeException('Product could not be created. Check for duplicate SKU or slug.');
            }

            $this->syncProductMaterials($storeId, (int) $productId, $materialIds);
            $this->syncProductCollections($storeId, (int) $productId, $collectionIds);
            $this->syncProductVariants($storeId, (int) $productId, $data);
            $this->syncProductSpecifications($storeId, (int) $productId, $data);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Database transaction failed while creating product.');
            }

            $db->transCommit();

            AuditLogService::record(
                'product.created',
                (int) $ctx['id'],
                $storeId,
                StoreRoleService::STORE_ADMIN_SLUG,
                'product',
                (int) $productId,
                'Store Admin created product: ' . $productData['name'],
                ['sku' => $productData['sku']],
                $this->request
            );

            return $this->jsonSuccess([
                'message' => 'Product created successfully.',
                'id'      => (int) $productId,
            ], 201);
        } catch (\InvalidArgumentException $e) {
            $db->transRollback();
            $this->cleanupFiles($uploadedPaths);
            return $this->jsonError($e->getMessage(), 422);
        } catch (\Throwable $e) {
            $db->transRollback();
            $this->cleanupFiles($uploadedPaths);
            log_message('error', 'StoreAdmin product creation failed: ' . $e->getMessage());
            return $this->jsonError($e->getMessage(), 400);
        }
    }

    /**
     * PUT /api/store-admin/products/{id}
     * POST /api/store-admin/products/{id}
     */
    public function update($id)
    {
        $ctx = $this->requireContext('store.products.edit');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $productId = (int) $id;

        $model = new ProductModel();
        $product = $model->where('store_id', $storeId)->find($productId);

        if (!$product) {
            return $this->jsonError('Product not found.', 404);
        }

        $data = $this->readInput();
        $errors = $this->validateProduct($data);
        if (!empty($errors)) {
            return $this->jsonError('Please fix the product validation errors.', 422, ['errors' => $errors]);
        }

        $db = Database::connect();
        $uploadedPaths = [];

        try {
            $materialIds = $this->validateMaterialIds($storeId, $data);
            $collectionIds = $this->validateCollectionIds($storeId, $data);

            $db->transBegin();

            $productData = [
                'name'             => trim((string) $data['name']),
                'slug'             => $this->normalizeSlug((string) $data['slug']),
                'sku'              => trim((string) $data['sku']),
                'description'      => $data['description'] ?? null,
                'category'         => $data['category'] ?? null,
                'material'         => $data['material'] ?? null,
                'gender'           => $data['gender'] ?? ($product['gender'] ?? 'unisex'),
                'price'            => $data['price'],
                'compare_at_price' => !empty($data['compare_at_price']) ? $data['compare_at_price'] : null,
                'stock'            => max(0, (int) ($data['stock'] ?? $product['stock'])),
                'status'           => $data['status'],
                'is_featured'      => !empty($data['is_featured']) ? 1 : 0,
            ];

            $imagePath = $this->uploadFeaturedImage();
            if ($imagePath) {
                $uploadedPaths[] = $imagePath;
                $productData['featured_image'] = $imagePath;
            }

            if (!$model->update($productId, $productData)) {
                throw new \RuntimeException('Product could not be updated. Check for duplicate SKU or slug.');
            }

            if (array_key_exists('material_ids', $data)) {
                $this->syncProductMaterials($storeId, $productId, $materialIds);
            }

            if (array_key_exists('collection_ids', $data)) {
                $this->syncProductCollections($storeId, $productId, $collectionIds);
            }

            $this->syncProductVariants($storeId, $productId, $data);
            $this->syncProductSpecifications($storeId, $productId, $data);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Database transaction failed while updating product.');
            }

            $db->transCommit();

            AuditLogService::record(
                'product.updated',
                (int) $ctx['id'],
                $storeId,
                StoreRoleService::STORE_ADMIN_SLUG,
                'product',
                $productId,
                'Store Admin updated product: ' . $productData['name'],
                ['sku' => $productData['sku']],
                $this->request
            );

            return $this->jsonSuccess([
                'message' => 'Product updated successfully.',
            ]);
        } catch (\InvalidArgumentException $e) {
            $db->transRollback();
            $this->cleanupFiles($uploadedPaths);
            return $this->jsonError($e->getMessage(), 422);
        } catch (\Throwable $e) {
            $db->transRollback();
            $this->cleanupFiles($uploadedPaths);
            log_message('error', 'StoreAdmin product update failed: ' . $e->getMessage());
            return $this->jsonError($e->getMessage(), 400);
        }
    }

    /**
     * POST /api/store-admin/products/{id}/media/images
     */
    public function uploadImages($id)
    {
        $ctx = $this->requireContext('store.products.edit');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $productId = (int) $id;
        $product = (new ProductModel())->where('store_id', $storeId)->find($productId);

        if (!$product) {
            return $this->jsonError('Product not found.', 404);
        }

        $files = $this->request->getFileMultiple('images');
        if (empty($files)) {
            return $this->jsonError('Please select at least one image.', 422);
        }

        $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        $uploadPath = FCPATH . 'uploads/products';

        if (!is_dir($uploadPath) && !mkdir($uploadPath, 0755, true) && !is_dir($uploadPath)) {
            return $this->jsonError('Upload directory could not be created.', 500);
        }

        $db = Database::connect();
        $uploadedPaths = [];

        try {
            $db->transBegin();
            $model = new ProductImageModel();
            $existingCount = $model
                ->where('store_id', $storeId)
                ->where('product_id', $productId)
                ->countAllResults();

            $savedImages = [];
            $altText = trim((string) $this->request->getPost('alt_text'));

            foreach ($files as $file) {
                if (!$file || !$file->isValid() || $file->hasMoved()) {
                    throw new \RuntimeException('One of the selected images is invalid.');
                }

                if (!in_array($file->getMimeType(), $allowedTypes, true)) {
                    throw new \RuntimeException('Only JPG, PNG and WEBP images are allowed.');
                }

                if ($file->getSizeByUnit('mb') > 5) {
                    throw new \RuntimeException('Each image must not exceed 5 MB.');
                }

                $newName = $file->getRandomName();
                $file->move($uploadPath, $newName);

                $relativePath = 'uploads/products/' . $newName;
                $uploadedPaths[] = $relativePath;

                $savedImages[] = [
                    'store_id'   => $storeId,
                    'product_id' => $productId,
                    'image_path' => $relativePath,
                    'alt_text'   => $altText !== '' ? $altText : $product['name'],
                    'is_primary' => ($existingCount === 0 && count($savedImages) === 0) ? 1 : 0,
                    'sort_order' => $existingCount + count($savedImages),
                ];
            }

            foreach ($savedImages as $imageData) {
                if (!$model->insert($imageData)) {
                    throw new \RuntimeException('Unable to save product image metadata.');
                }
            }

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Unable to save product images.');
            }

            $db->transCommit();

            if ($existingCount === 0 && !empty($savedImages)) {
                (new ProductModel())->update($productId, [
                    'featured_image' => $savedImages[0]['image_path'],
                ]);
            }

            return $this->jsonSuccess([
                'message' => 'Product images uploaded successfully.',
                'data'    => $savedImages,
            ], 201);
        } catch (\Throwable $e) {
            $db->transRollback();
            $this->cleanupFiles($uploadedPaths);
            return $this->jsonError($e->getMessage(), 400);
        }
    }

    /**
     * PUT /api/store-admin/products/{id}/media/images/{imageId}/primary
     */
    public function setPrimaryImage($id, $imageId)
    {
        $ctx = $this->requireContext('store.products.edit');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $productId = (int) $id;
        $imageId = (int) $imageId;

        if (!(new ProductModel())->where('store_id', $storeId)->find($productId)) {
            return $this->jsonError('Product not found.', 404);
        }

        $model = new ProductImageModel();
        $image = $model->where('store_id', $storeId)->where('product_id', $productId)->find($imageId);
        if (!$image) {
            return $this->jsonError('Product image not found.', 404);
        }

        $db = Database::connect();
        $db->transBegin();
        $db->table('product_images')
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->update(['is_primary' => 0]);
        $model->update($imageId, ['is_primary' => 1]);
        $db->transCommit();

        (new ProductModel())->update($productId, ['featured_image' => $image['image_path']]);

        return $this->jsonSuccess(['message' => 'Primary image updated.']);
    }

    /**
     * DELETE /api/store-admin/products/{id}/media/images/{imageId}
     */
    public function deleteImage($id, $imageId)
    {
        $ctx = $this->requireContext('store.products.edit');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $productId = (int) $id;
        $imageId = (int) $imageId;

        if (!(new ProductModel())->where('store_id', $storeId)->find($productId)) {
            return $this->jsonError('Product not found.', 404);
        }

        $model = new ProductImageModel();
        $image = $model->where('store_id', $storeId)->where('product_id', $productId)->find($imageId);
        if (!$image) {
            return $this->jsonError('Product image not found.', 404);
        }

        $model->delete($imageId);
        $this->cleanupFiles([$image['image_path']]);

        if (!empty($image['is_primary'])) {
            $nextImage = $model->where('store_id', $storeId)->where('product_id', $productId)->orderBy('sort_order', 'ASC')->first();
            $featured = $nextImage ? $nextImage['image_path'] : null;
            if ($nextImage) {
                $model->update($nextImage['id'], ['is_primary' => 1]);
            }
            (new ProductModel())->update($productId, ['featured_image' => $featured]);
        }

        return $this->jsonSuccess(['message' => 'Product image deleted.']);
    }

    /**
     * GET /api/store-admin/categories
     */
    public function categories()
    {
        $ctx = $this->requireContext('store.categories.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $rows = (new CategoryModel())
            ->where('store_id', (int) $ctx['store_id'])
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        return $this->jsonSuccess([
            'total' => count($rows),
            'data'  => $rows,
        ]);
    }

    /**
     * POST /api/store-admin/categories
     */
    public function createCategory()
    {
        $ctx = $this->requireContext('store.categories.manage');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $data = $this->readInput();
        $validation = service('validation');
        $validation->setRules([
            'name'       => 'required|min_length[2]|max_length[150]',
            'slug'       => 'required|min_length[2]|max_length[180]',
            'status'     => 'permit_empty|in_list[active,inactive]',
            'sort_order' => 'permit_empty|integer',
        ]);

        if (!$validation->run($data)) {
            return $this->jsonError('Validation failed.', 422, ['errors' => $validation->getErrors()]);
        }

        $slug = $this->normalizeSlug((string) $data['slug']);
        $model = new CategoryModel();
        $existing = $model->withDeleted()->where('store_id', $storeId)->where('slug', $slug)->first();

        if ($existing && empty($existing['deleted_at'])) {
            return $this->jsonError('A category with this slug already exists.', 409);
        }

        if ($existing && !empty($existing['deleted_at'])) {
            Database::connect()->table('categories')
                ->where('id', $existing['id'])
                ->where('store_id', $storeId)
                ->update([
                    'name'        => trim((string) $data['name']),
                    'description' => $data['description'] ?? null,
                    'status'      => $data['status'] ?? 'active',
                    'sort_order'  => (int) ($data['sort_order'] ?? 0),
                    'deleted_at'  => null,
                    'updated_at'  => date('Y-m-d H:i:s'),
                ]);

            return $this->jsonSuccess(['message' => 'Category restored.', 'id' => (int) $existing['id']], 201);
        }

        $id = $model->insert([
            'store_id'    => $storeId,
            'name'        => trim((string) $data['name']),
            'slug'        => $slug,
            'description' => $data['description'] ?? null,
            'status'      => $data['status'] ?? 'active',
            'sort_order'  => (int) ($data['sort_order'] ?? 0),
        ]);

        return $this->jsonSuccess(['message' => 'Category created.', 'id' => (int) $id], 201);
    }

    /**
     * GET /api/store-admin/collections
     */
    public function collections()
    {
        $ctx = $this->requireContext('store.collections.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $collections = (new CollectionModel())
            ->where('store_id', $storeId)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        $db = Database::connect();
        foreach ($collections as &$collection) {
            $collection['product_count'] = (int) $db->table('product_collections pc')
                ->join('products p', 'p.id = pc.product_id')
                ->where('pc.store_id', $storeId)
                ->where('pc.collection_id', (int) $collection['id'])
                ->where('p.store_id', $storeId)
                ->where('p.deleted_at', null)
                ->countAllResults();
        }

        return $this->jsonSuccess([
            'total' => count($collections),
            'data'  => $collections,
        ]);
    }

    /**
     * POST /api/store-admin/collections
     */
    public function createCollection()
    {
        $ctx = $this->requireContext('store.collections.manage');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $data = $this->readInput();
        $validation = service('validation');
        $validation->setRules([
            'name'       => 'required|min_length[2]|max_length[150]',
            'slug'       => 'required|min_length[2]|max_length[180]',
            'status'     => 'permit_empty|in_list[active,inactive]',
            'sort_order' => 'permit_empty|integer',
        ]);

        if (!$validation->run($data)) {
            return $this->jsonError('Validation failed.', 422, ['errors' => $validation->getErrors()]);
        }

        $slug = $this->normalizeSlug((string) $data['slug']);
        $model = new CollectionModel();
        if ($model->where('store_id', $storeId)->where('slug', $slug)->first()) {
            return $this->jsonError('A collection with this slug already exists.', 409);
        }

        $id = $model->insert([
            'store_id'    => $storeId,
            'name'        => trim((string) $data['name']),
            'slug'        => $slug,
            'description' => $data['description'] ?? null,
            'status'      => $data['status'] ?? 'active',
            'sort_order'  => (int) ($data['sort_order'] ?? 0),
        ]);

        return $this->jsonSuccess(['message' => 'Collection created.', 'id' => (int) $id], 201);
    }

    private function validateProduct(array $data): array
    {
        $validation = service('validation');
        $validation->setRules([
            'name'             => 'required|min_length[2]|max_length[200]',
            'slug'             => 'required|min_length[2]|max_length[220]',
            'sku'              => 'required|max_length[100]',
            'price'            => 'required|decimal|greater_than_equal_to[0]',
            'compare_at_price' => 'permit_empty|decimal|greater_than_equal_to[0]',
            'stock'            => 'permit_empty|integer|greater_than_equal_to[0]',
            'status'           => 'required|in_list[draft,active,inactive]',
            'gender'           => 'permit_empty|in_list[for_her,for_him,unisex]',
        ]);

        return $validation->run($data) ? [] : $validation->getErrors();
    }

    private function normalizeSlug(string $slug): string
    {
        $clean = strtolower(trim($slug));
        $clean = preg_replace('/[^a-z0-9-]+/', '-', $clean);
        return trim((string) $clean, '-');
    }

    private function uploadFeaturedImage(): ?string
    {
        $file = $this->request->getFile('featured_image');
        if (!$file || !$file->isValid() || $file->hasMoved()) {
            return null;
        }

        $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!in_array($file->getMimeType(), $allowedTypes, true)) {
            throw new \InvalidArgumentException('Only JPG, PNG and WEBP images are allowed.');
        }

        if ($file->getSizeByUnit('mb') > 5) {
            throw new \InvalidArgumentException('Product image must not exceed 5 MB.');
        }

        $uploadPath = FCPATH . 'uploads/products';
        if (!is_dir($uploadPath) && !mkdir($uploadPath, 0755, true) && !is_dir($uploadPath)) {
            throw new \RuntimeException('Upload directory could not be created.');
        }

        $newName = $file->getRandomName();
        $file->move($uploadPath, $newName);

        return 'uploads/products/' . $newName;
    }

    private function cleanupFiles(array $relativePaths): void
    {
        foreach ($relativePaths as $path) {
            if (!$path || str_contains($path, '..')) {
                continue;
            }
            $full = FCPATH . ltrim($path, '/');
            if (is_file($full)) {
                @unlink($full);
            }
        }
    }

    private function decodeJsonField(array $data, string $field, $default = null)
    {
        if (!array_key_exists($field, $data)) {
            return $default;
        }
        if (is_array($data[$field])) {
            return $data[$field];
        }
        if ($data[$field] === '' || $data[$field] === null) {
            return $default;
        }

        $decoded = json_decode((string) $data[$field], true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new \InvalidArgumentException("Invalid JSON for {$field}.");
        }

        return $decoded;
    }

    private function validateMaterialIds(int $storeId, array $data): array
    {
        $ids = $this->decodeJsonField($data, 'material_ids', []);
        if (!is_array($ids)) {
            $ids = [$ids];
        }
        $ids = array_values(array_unique(array_filter(array_map('intval', $ids), static fn ($v) => $v > 0)));
        if (empty($ids)) {
            return [];
        }

        $valid = (new MaterialModel())
            ->where('store_id', $storeId)
            ->where('status', 'active')
            ->whereIn('id', $ids)
            ->findAll();

        if (count($valid) !== count($ids)) {
            throw new \InvalidArgumentException('One or more selected materials are invalid for this store.');
        }

        return $ids;
    }

    private function validateCollectionIds(int $storeId, array $data): array
    {
        $ids = $this->decodeJsonField($data, 'collection_ids', []);
        if (!is_array($ids)) {
            $ids = [$ids];
        }
        $ids = array_values(array_unique(array_filter(array_map('intval', $ids), static fn ($v) => $v > 0)));
        if (empty($ids)) {
            return [];
        }

        $valid = (new CollectionModel())
            ->where('store_id', $storeId)
            ->whereIn('id', $ids)
            ->findAll();

        if (count($valid) !== count($ids)) {
            throw new \InvalidArgumentException('One or more selected collections are invalid for this store.');
        }

        return $ids;
    }

    private function syncProductMaterials(int $storeId, int $productId, array $materialIds): void
    {
        $db = Database::connect();
        $db->table('product_materials')
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->delete();

        if (!empty($materialIds)) {
            $rows = array_map(static fn ($mId) => [
                'store_id'    => $storeId,
                'product_id'  => $productId,
                'material_id' => $mId,
            ], $materialIds);
            $db->table('product_materials')->insertBatch($rows);
        }
    }

    private function syncProductCollections(int $storeId, int $productId, array $collectionIds): void
    {
        $db = Database::connect();
        $db->table('product_collections')
            ->where('store_id', $storeId)
            ->where('product_id', $productId)
            ->delete();

        if (!empty($collectionIds)) {
            $now = date('Y-m-d H:i:s');
            $rows = array_map(static fn ($cId) => [
                'store_id'      => $storeId,
                'collection_id' => $cId,
                'product_id'    => $productId,
                'created_at'    => $now,
            ], $collectionIds);
            $db->table('product_collections')->insertBatch($rows);
        }
    }

    private function syncProductVariants(int $storeId, int $productId, array $data): void
    {
        if (!array_key_exists('variants', $data)) {
            return;
        }

        $variants = $this->decodeJsonField($data, 'variants', []);
        if (!is_array($variants)) {
            throw new \InvalidArgumentException('Variants must be an array.');
        }

        $model = new ProductVariantModel();
        $defaultVariantSelected = false;

        foreach ($variants as $variant) {
            if (!is_array($variant)) {
                throw new \InvalidArgumentException('Invalid variant entry.');
            }

            $sku = trim((string) ($variant['sku'] ?? ''));
            $price = $variant['price'] ?? null;
            $stock = $variant['stock'] ?? 0;

            if ($sku === '') {
                continue;
            }

            if (!is_numeric($price) || (float) $price < 0) {
                throw new \InvalidArgumentException("Invalid price for variant SKU: {$sku}");
            }

            if (filter_var($stock, FILTER_VALIDATE_INT) === false || (int) $stock < 0) {
                throw new \InvalidArgumentException("Invalid stock for variant SKU: {$sku}");
            }

            $status = $variant['status'] ?? 'active';
            if (!in_array($status, ['active', 'inactive', 'draft'], true)) {
                throw new \InvalidArgumentException("Invalid status for variant SKU: {$sku}");
            }

            $isDefault = !empty($variant['is_default']);
            if ($isDefault && $defaultVariantSelected) {
                throw new \InvalidArgumentException('Only one default variant is allowed.');
            }

            if ($isDefault) {
                $defaultVariantSelected = true;
                $model->where('store_id', $storeId)
                    ->where('product_id', $productId)
                    ->set(['is_default' => 0])
                    ->update();
            }

            $variantData = [
                'store_id'         => $storeId,
                'product_id'       => $productId,
                'sku'              => $sku,
                'variant_name'     => $variant['variant_name'] ?? null,
                'purity'           => $variant['purity'] ?? null,
                'metal_color'      => $variant['metal_color'] ?? null,
                'size'             => $variant['size'] ?? null,
                'attributes'       => isset($variant['attributes'])
                    ? (is_string($variant['attributes']) ? $variant['attributes'] : json_encode($variant['attributes']))
                    : null,
                'price'            => $price,
                'compare_at_price' => (isset($variant['compare_at_price']) && $variant['compare_at_price'] !== '') ? $variant['compare_at_price'] : null,
                'stock'            => (int) $stock,
                'status'           => $status,
                'is_default'       => $isDefault ? 1 : 0,
            ];

            $variantId = (int) ($variant['id'] ?? 0);
            if ($variantId > 0) {
                $existing = $model->where('store_id', $storeId)->where('product_id', $productId)->find($variantId);
                if (!$existing) {
                    throw new \InvalidArgumentException("Variant {$variantId} does not belong to this product.");
                }
                $model->update($variantId, $variantData);
            } else {
                $model->insert($variantData);
            }
        }
    }

    private function syncProductSpecifications(int $storeId, int $productId, array $data): void
    {
        if (!array_key_exists('specifications', $data)) {
            return;
        }

        $specs = $this->decodeJsonField($data, 'specifications', []);
        if (!is_array($specs)) {
            throw new \InvalidArgumentException('Specifications must be an object.');
        }

        $allowed = [
            'metal_type',
            'gross_weight',
            'net_weight',
            'stone_type',
            'stone_weight_carat',
            'diamond_cut',
            'diamond_clarity',
            'diamond_color',
            'dimensions',
            'certification',
            'care_instructions',
            'additional_specs',
        ];

        $specData = [
            'store_id'   => $storeId,
            'product_id' => $productId,
        ];

        foreach ($allowed as $field) {
            if (array_key_exists($field, $specs)) {
                $value = $specs[$field];
                if ($field === 'additional_specs' && is_array($value)) {
                    $value = json_encode($value);
                }
                $specData[$field] = $value !== '' ? $value : null;
            }
        }

        $model = new ProductSpecificationModel();
        $existing = $model->where('store_id', $storeId)->where('product_id', $productId)->first();
        if ($existing) {
            $model->update($existing['id'], $specData);
        } else {
            $model->insert($specData);
        }
    }
}
