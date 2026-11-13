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

    // GET /api/admin/products/1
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

        return $this->response->setJSON([
            'status' => 'success',
            'data' => $product,
        ]);
    }

    // POST /api/admin/products
    public function create()
    {
        $data = $this->request->getJSON(true) ?? [];

        $rules = [
            'name'   => 'required|min_length[2]|max_length[200]',
            'slug'   => 'required|min_length[2]|max_length[220]',
            'sku'    => 'required|max_length[100]',
            'price'  => 'required|decimal',
            'stock'  => 'permit_empty|integer',
            'status' => 'required|in_list[draft,active,inactive]',
        ];

        $validation = service('validation');
        $validation->setRules($rules);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $data['store_id'] = $this->storeId();

        $model = new ProductModel();
        $id = $model->insert($data);

        if (!$id) {
            return $this->response->setStatusCode(400)->setJSON([
                'status' => 'error',
                'message' => 'Product could not be created.',
                'errors' => $model->errors(),
            ]);
        }

        return $this->response->setStatusCode(201)->setJSON([
            'status' => 'success',
            'message' => 'Product created successfully.',
            'id' => $id,
        ]);
    }

    // PUT /api/admin/products/1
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

        $data = $this->request->getJSON(true) ?? [];

        $rules = [
            'name'   => 'required|min_length[2]|max_length[200]',
            'slug'   => 'required|min_length[2]|max_length[220]',
            'sku'    => 'required|max_length[100]',
            'price'  => 'required|decimal',
            'stock'  => 'permit_empty|integer',
            'status' => 'required|in_list[draft,active,inactive]',
        ];

        $validation = service('validation');
        $validation->setRules($rules);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        unset($data['store_id']);
        $model->update($id, $data);

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Product updated successfully.',
        ]);
    }

    // DELETE /api/admin/products/1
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

        $model->delete($id);

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Product deleted successfully.',
        ]);
    }
}
