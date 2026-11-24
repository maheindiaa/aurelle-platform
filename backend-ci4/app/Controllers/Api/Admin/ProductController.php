<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\ProductModel;
use App\Models\MaterialModel;
use Config\Database;

use App\Models\ProductVariantModel;
use App\Models\ProductSpecificationModel;
use App\Models\ProductImageModel;
use App\Models\ProductVideoModel;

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
    * Decode JSON fields sent through multipart FormData.
    */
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

        $decoded = json_decode($data[$field], true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new \InvalidArgumentException(
                "Invalid JSON data received for {$field}."
            );
        }

        return $decoded;
    }

    /**
    * Save product variants without deleting existing variants.
    */
    private function syncProductVariants(int $productId, array $data): void
    {
        if (!array_key_exists('variants', $data)) {
            return;
        }

        $variants = $this->decodeJsonField($data, 'variants', []);

        if (!is_array($variants)) {
            throw new \InvalidArgumentException('Variants must be an array.');
        }

        $model = new ProductVariantModel();
        $storeId = $this->storeId();
        $defaultVariantSelected = false;

        foreach ($variants as $variant) {
            if (!is_array($variant)) {
                throw new \InvalidArgumentException('Invalid variant data.');
            }

            $sku = trim((string) ($variant['sku'] ?? ''));
            $price = $variant['price'] ?? null;
            $stock = $variant['stock'] ?? 0;

            if ($sku === '') {
                throw new \InvalidArgumentException(
                    'Every product variant must have an SKU.'
                );
            }

            if (!is_numeric($price) || (float) $price < 0) {
                throw new \InvalidArgumentException(
                    "Invalid price for variant SKU: {$sku}"
                );
            }

            if (
                filter_var($stock, FILTER_VALIDATE_INT) === false ||
                (int) $stock < 0
            ) {
                throw new \InvalidArgumentException(
                    "Invalid stock for variant SKU: {$sku}"
                );
            }

            $status = $variant['status'] ?? 'active';

            if (!in_array($status, ['active', 'inactive', 'draft'], true)) {
                throw new \InvalidArgumentException(
                    "Invalid status for variant SKU: {$sku}"
                );
            }

            $isDefault = !empty($variant['is_default']);

            if ($isDefault && $defaultVariantSelected) {
                throw new \InvalidArgumentException(
                    'Only one default variant is allowed per product.'
                );
            }

            if ($isDefault) {
                $defaultVariantSelected = true;

                $model->where('store_id', $storeId)
                    ->where('product_id', $productId)
                    ->set(['is_default' => 0])
                    ->update();
            }

            $variantData = [
                'store_id' => $storeId,
                'product_id' => $productId,
                'sku' => $sku,
                'variant_name' => $variant['variant_name'] ?? null,
                'purity' => $variant['purity'] ?? null,
                'metal_color' => $variant['metal_color'] ?? null,
                'size' => $variant['size'] ?? null,
                'attributes' => isset($variant['attributes'])
                    ? json_encode($variant['attributes'])
                    : null,
                'price' => $price,
                'compare_at_price' => (
                    isset($variant['compare_at_price']) &&
                    $variant['compare_at_price'] !== ''
                ) ? $variant['compare_at_price'] : null,
                'stock' => (int) $stock,
                'status' => $status,
                'is_default' => $isDefault ? 1 : 0,
            ];

            $variantId = (int) ($variant['id'] ?? 0);

            if ($variantId > 0) {
                $existing = $model
                    ->where('store_id', $storeId)
                    ->where('product_id', $productId)
                    ->find($variantId);

                if (!$existing) {
                    throw new \InvalidArgumentException(
                        "Variant {$variantId} does not belong to this product."
                    );
                }

                $model->update($variantId, $variantData);
            } else {
                unset($variantData['store_id'], $variantData['product_id']);
                $variantData['store_id'] = $storeId;
                $variantData['product_id'] = $productId;

                $model->insert($variantData);
            }
        }
    }

    /**
     * Save or update jewellery specifications.
    */
    private function syncProductSpecifications(
        int $productId,
        array $data
    ): void {
        if (!array_key_exists('specifications', $data)) {
            return;
        }

        $specifications = $this->decodeJsonField(
            $data,
            'specifications',
            []
        );

        if (!is_array($specifications)) {
            throw new \InvalidArgumentException(
                'Specifications must be an object.'
            );
        }

        $allowedFields = [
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

        $specificationData = [
            'store_id' => $this->storeId(),
            'product_id' => $productId,
        ];

        foreach ($allowedFields as $field) {
            if (array_key_exists($field, $specifications)) {
                $value = $specifications[$field];

                if ($field === 'additional_specs' && is_array($value)) {
                    $value = json_encode($value);
                }

                $specificationData[$field] = $value;
            }
        }

        $model = new ProductSpecificationModel();

        $existing = $model
            ->where('store_id', $this->storeId())
            ->where('product_id', $productId)
            ->first();

        if ($existing) {
            $model->update($existing['id'], $specificationData);
        } else {
            $model->insert($specificationData);
        }
    }


    


    /**
     * Ensure the product belongs to the current admin's store.
     */
    private function findAdminProduct(int $productId): ?array
    {
        return (new ProductModel())
            ->where('store_id', $this->storeId())
            ->find($productId);
    }

    /**
     * Upload multiple product images.
     */
    public function uploadImages($id)
    {
        $productId = (int) $id;
        $product = $this->findAdminProduct($productId);

        if (!$product) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $files = $this->request->getFileMultiple('images');

        if (empty($files)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'message' => 'Please select at least one image.',
            ]);
        }

        $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        $uploadPath = FCPATH . 'uploads/products';

        if (!is_dir($uploadPath) && !mkdir($uploadPath, 0755, true) && !is_dir($uploadPath)) {
            return $this->response->setStatusCode(500)->setJSON([
                'status' => 'error',
                'message' => 'Product upload directory could not be created.',
            ]);
        }

        $db = Database::connect();
        $uploadedPaths = [];

        try {
            $db->transBegin();

            $model = new ProductImageModel();
            $existingCount = $model
                ->where('store_id', $this->storeId())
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
                    'store_id' => $this->storeId(),
                    'product_id' => $productId,
                    'image_path' => $relativePath,
                    'alt_text' => $altText !== '' ? $altText : $product['name'],
                    'is_primary' => ($existingCount === 0 && count($savedImages) === 0) ? 1 : 0,
                    'sort_order' => $existingCount + count($savedImages),
                ];
            }

            foreach ($savedImages as $imageData) {
                if (!$model->insert($imageData)) {
                    throw new \RuntimeException('Unable to save product image information.');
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

            return $this->response->setStatusCode(201)->setJSON([
                'status' => 'success',
                'message' => 'Product images uploaded successfully.',
                'data' => $savedImages,
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();

            foreach ($uploadedPaths as $path) {
                $fullPath = FCPATH . $path;
                if (is_file($fullPath)) {
                    unlink($fullPath);
                }
            }

            log_message('error', 'Product image upload failed: ' . $e->getMessage());

            return $this->response->setStatusCode(400)->setJSON([
                'status' => 'error',
                'message' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Set a product image as the primary image.
     */
    public function setPrimaryImage($id, $imageId)
    {
        $productId = (int) $id;
        $imageId = (int) $imageId;

        if (!$this->findAdminProduct($productId)) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $model = new ProductImageModel();
        $image = $model
            ->where('store_id', $this->storeId())
            ->where('product_id', $productId)
            ->find($imageId);

        if (!$image) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product image not found.',
            ]);
        }

        $db = Database::connect();
        $db->transBegin();

        try {
            $db->table('product_images')
                ->where('store_id', $this->storeId())
                ->where('product_id', $productId)
                ->update(['is_primary' => 0]);

            $model->update($imageId, ['is_primary' => 1]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Unable to update primary image.');
            }

            $db->transCommit();

            (new ProductModel())->update($productId, [
                'featured_image' => $image['image_path'],
            ]);

            return $this->response->setJSON([
                'status' => 'success',
                'message' => 'Primary image updated successfully.',
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();

            return $this->response->setStatusCode(500)->setJSON([
                'status' => 'error',
                'message' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Delete a product image.
     */
    public function deleteImage($id, $imageId)
    {
        $productId = (int) $id;
        $imageId = (int) $imageId;

        if (!$this->findAdminProduct($productId)) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $model = new ProductImageModel();
        $image = $model
            ->where('store_id', $this->storeId())
            ->where('product_id', $productId)
            ->find($imageId);

        if (!$image) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product image not found.',
            ]);
        }

        $model->delete($imageId);

        $fullPath = FCPATH . $image['image_path'];
        if (is_file($fullPath)) {
            unlink($fullPath);
        }

        if (!empty($image['is_primary'])) {
            $nextImage = $model
                ->where('store_id', $this->storeId())
                ->where('product_id', $productId)
                ->orderBy('sort_order', 'ASC')
                ->first();

            $featuredImage = null;

            if ($nextImage) {
                $model->update($nextImage['id'], ['is_primary' => 1]);
                $featuredImage = $nextImage['image_path'];
            }

            (new ProductModel())->update($productId, [
                'featured_image' => $featuredImage,
            ]);
        }

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Product image deleted successfully.',
        ]);
    }

    /**
     * Add a product video by uploading a file or providing a YouTube/Vimeo URL.
     */
    public function addVideo($id)
    {
        $productId = (int) $id;
        $product = $this->findAdminProduct($productId);

        if (!$product) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $file = $this->request->getFile('video');
        $videoUrl = trim((string) $this->request->getPost('video_url'));
        $title = trim((string) $this->request->getPost('title'));
        $hasUpload = $file && $file->isValid() && !$file->hasMoved();

        if (!$hasUpload && $videoUrl === '') {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'message' => 'Upload a video or provide a video URL.',
            ]);
        }

        if ($hasUpload && $videoUrl !== '') {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'message' => 'Provide either a video file or a video URL, not both.',
            ]);
        }

        $videoPath = null;

        try {
            if ($hasUpload) {
                $allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime'];

                if (!in_array($file->getMimeType(), $allowedTypes, true)) {
                    throw new \RuntimeException('Only MP4, WEBM and MOV videos are allowed.');
                }

                if ($file->getSizeByUnit('mb') > 50) {
                    throw new \RuntimeException('Video size must not exceed 50 MB.');
                }

                $uploadPath = FCPATH . 'uploads/products/videos';

                if (!is_dir($uploadPath) && !mkdir($uploadPath, 0755, true) && !is_dir($uploadPath)) {
                    throw new \RuntimeException('Video upload directory could not be created.');
                }

                $newName = $file->getRandomName();
                $file->move($uploadPath, $newName);
                $videoPath = 'uploads/products/videos/' . $newName;
                $videoUrl = '';
            } else {
                $validatedUrl = filter_var($videoUrl, FILTER_VALIDATE_URL);
                $host = $validatedUrl
                    ? strtolower((string) parse_url($videoUrl, PHP_URL_HOST))
                    : '';

                $allowedHosts = [
                    'youtube.com', 'www.youtube.com', 'm.youtube.com',
                    'youtu.be', 'www.youtu.be',
                    'vimeo.com', 'www.vimeo.com', 'player.vimeo.com',
                ];

                if (!$validatedUrl || !in_array($host, $allowedHosts, true)) {
                    throw new \RuntimeException('Only valid YouTube and Vimeo URLs are allowed.');
                }
            }

            $model = new ProductVideoModel();
            $sortOrder = $model
                ->where('store_id', $this->storeId())
                ->where('product_id', $productId)
                ->countAllResults();

            $videoId = $model->insert([
                'store_id' => $this->storeId(),
                'product_id' => $productId,
                'title' => $title !== '' ? $title : ($product['name'] . ' Video'),
                'video_path' => $videoPath,
                'video_url' => $videoPath ? null : $videoUrl,
                'thumbnail_path' => null,
                'sort_order' => $sortOrder,
                'status' => 'active',
            ]);

            if (!$videoId) {
                throw new \RuntimeException('Unable to save product video.');
            }

            return $this->response->setStatusCode(201)->setJSON([
                'status' => 'success',
                'message' => 'Product video added successfully.',
                'id' => $videoId,
            ]);
        } catch (\Throwable $e) {
            if ($videoPath && is_file(FCPATH . $videoPath)) {
                unlink(FCPATH . $videoPath);
            }

            log_message('error', 'Product video upload failed: ' . $e->getMessage());

            return $this->response->setStatusCode(400)->setJSON([
                'status' => 'error',
                'message' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Delete a product video.
     */
    public function deleteVideo($id, $videoId)
    {
        $productId = (int) $id;
        $videoId = (int) $videoId;

        if (!$this->findAdminProduct($productId)) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $model = new ProductVideoModel();
        $video = $model
            ->where('store_id', $this->storeId())
            ->where('product_id', $productId)
            ->find($videoId);

        if (!$video) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Product video not found.',
            ]);
        }

        $model->delete($videoId);

        foreach (['video_path', 'thumbnail_path'] as $field) {
            if (!empty($video[$field])) {
                $path = FCPATH . $video[$field];
                if (is_file($path)) {
                    unlink($path);
                }
            }
        }

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Product video deleted successfully.',
        ]);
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



        $product['variants'] = (new ProductVariantModel())
            ->where('store_id', $this->storeId())
            ->where('product_id', $id)
            ->findAll();

        $product['specifications'] = (new ProductSpecificationModel())
            ->where('store_id', $this->storeId())
            ->where('product_id', $id)
            ->first();

        $product['images'] = (new ProductImageModel())
            ->where('store_id', $this->storeId())
            ->where('product_id', $id)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        $product['videos'] = (new ProductVideoModel())
            ->where('store_id', $this->storeId())
            ->where('product_id', $id)
            ->orderBy('sort_order', 'ASC')
            ->findAll();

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

            $this->syncProductVariants((int) $id, $data);

            $this->syncProductSpecifications((int) $id, $data);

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

            $this->syncProductVariants((int) $id, $data);

            $this->syncProductSpecifications((int) $id, $data);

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
