<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\CategoryModel;

class CategoryController extends BaseController
{
    private function model(): CategoryModel
    {
        return new CategoryModel();
    }

    private function storeId(): int
    {
        return (int) (session()->get('admin_auth')['store_id'] ?? 1);
    }

    // GET /api/admin/categories
    public function index()
    {
        $data = $this->model()
            ->where('store_id', $this->storeId())
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'total' => count($data),
            'data' => $data,
        ]);
    }

    // POST /api/admin/categories
    public function create()
    {
        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');
        $validation->setRules([
            'name' => 'required|min_length[2]|max_length[150]',
            'slug' => 'required|min_length[2]|max_length[180]',
            'status' => 'permit_empty|in_list[active,inactive]',
            'sort_order' => 'permit_empty|integer',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $data['store_id'] = $this->storeId();

        // Restore previously soft-deleted category if the same slug is reused.
        $model = $this->model();

        $deletedCategory = $model
            ->withDeleted()
            ->where('store_id', $this->storeId())
            ->where('slug', $data['slug'])
            ->first();

        if ($deletedCategory && !empty($deletedCategory['deleted_at'])) {

            $restoreData = [
                'name' => $data['name'],
                'slug' => $data['slug'],
                'description' => $data['description'] ?? null,
                'status' => $data['status'] ?? 'active',
                'sort_order' => $data['sort_order'] ?? 0,
                'deleted_at' => null,
                'updated_at' => date('Y-m-d H:i:s'),
            ];

            \Config\Database::connect()
                ->table('categories')
                ->where('id', $deletedCategory['id'])
                ->where('store_id', $this->storeId())
                ->update($restoreData);

            return $this->response->setJSON([
                'status' => 'success',
                'message' => 'Previously deleted category restored successfully.',
                'id' => $deletedCategory['id'],
            ]);
        }

        $id = $model->insert($data);

        $id = $this->model()->insert($data);

        if (!$id) {
            return $this->response->setStatusCode(400)->setJSON([
                'status' => 'error',
                'message' => 'Category could not be created. Check for duplicate slug.',
            ]);
        }

        return $this->response->setStatusCode(201)->setJSON([
            'status' => 'success',
            'message' => 'Category created successfully.',
            'id' => $id,
        ]);
    }

    // PUT /api/admin/categories/1
    public function update($id)
    {
        $model = $this->model();

        $category = $model
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$category) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Category not found.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');
        $validation->setRules([
            'name' => 'required|min_length[2]|max_length[150]',
            'slug' => 'required|min_length[2]|max_length[180]',
            'status' => 'permit_empty|in_list[active,inactive]',
            'sort_order' => 'permit_empty|integer',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        unset($data['store_id']);

        if (!$model->update($id, $data)) {
            return $this->response->setStatusCode(400)->setJSON([
                'status' => 'error',
                'message' => 'Category update failed. Check for duplicate slug.',
            ]);
        }

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Category updated successfully.',
        ]);
    }

    // DELETE /api/admin/categories/1
    public function delete($id)
    {
        $model = $this->model();

        $category = $model
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$category) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Category not found.',
            ]);
        }

        $model->delete($id);

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Category deleted successfully.',
        ]);
    }
}
