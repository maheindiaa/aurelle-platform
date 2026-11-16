<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\ProductModel;

class ProductController extends BaseController
{
    private function storeId(): int
    {
        $admin = session()->get('admin_auth');
        return (int) ($admin['store_id'] ?? 1);
    }

    private function productRules(): array
    {
        return [
            'name'   => 'required|min_length[2]|max_length[200]',
            'slug'   => 'required|min_length[2]|max_length[220]',
            'sku'    => 'required|max_length[100]',
            'price'  => 'required|decimal',
            'stock'  => 'permit_empty|integer',
            'status' => 'required|in_list[draft,active,inactive]',
        ];
    }

    private function uploadImage(): ?string
    {
        $image = $this->request->getFile('featured_image');

        if (!$image || !$image->isValid() || $image->hasMoved()) {
            return null;
        }

        $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

        if (!in_array($image->getMimeType(), $allowedTypes, true)) {
            throw new \RuntimeException(
                'Only JPG, PNG and WEBP images are allowed.'
            );
        }

        if ($image->getSizeByUnit('mb') > 5) {
            throw new \RuntimeException(
                'Image size must not exceed 5 MB.'
            );
        }

        $uploadPath = FCPATH . 'uploads/products/';

        if (!is_dir($uploadPath)) {
            mkdir($uploadPath, 0755, true);
        }

        $newName = $image->getRandomName();
        $image->move($uploadPath, $newName);

        return 'uploads/products/' . $newName;
    }

    private function deleteImage(?string $path): void
    {
        if (
            !$path ||
            !str_starts_with($path, 'uploads/products/')
        ) {
            return;
        }

        $fullPath = FCPATH . $path;

        if (is_file($fullPath)) {
            unlink($fullPath);
        }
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
            'total'  => count($products),
            'data'   => $products,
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
                'status'  => 'error',
                'message' => 'Product not found.',
            ]);
        }

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => $product,
        ]);
    }

    // POST /api/admin/products
    public function create()
    {
        $data = $this->request->getPost();

        $validation = service('validation');
        $validation->setRules($this->productRules());

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $imagePath = null;

        try {
            $imagePath = $this->uploadImage();

            if ($imagePath) {
                $data['featured_image'] = $imagePath;
            }
        } catch (\RuntimeException $e) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => $e->getMessage(),
            ]);
        }

        $data['store_id'] = $this->storeId();
        $data['is_featured'] = (int) ($data['is_featured'] ?? 0);

        $model = new ProductModel();
        $id = $model->insert($data);

        if (!$id) {
            if ($imagePath) {
                $this->deleteImage($imagePath);
            }

            return $this->response->setStatusCode(400)->setJSON([
                'status'  => 'error',
                'message' => 'Product could not be created.',
                'errors'  => $model->errors(),
            ]);
        }

        return $this->response->setStatusCode(201)->setJSON([
            'status'  => 'success',
            'message' => 'Product created successfully.',
            'id'      => $id,
        ]);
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
                'status'  => 'error',
                'message' => 'Product not found.',
            ]);
        }

        $data = $this->request->getPost();

        $validation = service('validation');
        $validation->setRules($this->productRules());

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $newImage = null;

        try {
            $newImage = $this->uploadImage();

            if ($newImage) {
                $data['featured_image'] = $newImage;
            }
        } catch (\RuntimeException $e) {
            return $this->response->setStatusCode(422)->setJSON([
                'status'  => 'error',
                'message' => $e->getMessage(),
            ]);
        }

        $data['is_featured'] = (int) ($data['is_featured'] ?? 0);

        if ($model->update($id, $data) === false) {
            if ($newImage) {
                $this->deleteImage($newImage);
            }

            return $this->response->setStatusCode(400)->setJSON([
                'status'  => 'error',
                'message' => 'Product could not be updated.',
                'errors'  => $model->errors(),
            ]);
        }

        if ($newImage && !empty($product['featured_image'])) {
            $this->deleteImage($product['featured_image']);
        }

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Product updated successfully.',
        ]);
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
                'status'  => 'error',
                'message' => 'Product not found.',
            ]);
        }

        // Soft delete: product and its image are retained.
        $model->delete($id);

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Product deleted successfully.',
        ]);
    }
}
