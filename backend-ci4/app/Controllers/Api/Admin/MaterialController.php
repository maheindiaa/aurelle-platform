<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\MaterialModel;

class MaterialController extends BaseController
{
    private function model(): MaterialModel
    {
        return new MaterialModel();
    }

    private function storeId(): int
    {
        return (int) (session()->get('admin_auth')['store_id'] ?? 1);
    }

    // GET: List materials
    public function index()
    {
        $data = $this->model()
            ->where('store_id', $this->storeId())
            ->orderBy('sort_order', 'ASC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'total'  => count($data),
            'data'   => $data,
        ]);
    }

    // POST: Create material
    public function create()
    {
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

        $storeId = $this->storeId();

        $duplicate = $this->model()
            ->where('store_id', $storeId)
            ->where('slug', $data['slug'])
            ->first();

        if ($duplicate) {
            return $this->response->setStatusCode(409)->setJSON([
                'status'  => 'error',
                'message' => 'This material slug already exists.',
            ]);
        }

        $data['store_id'] = $storeId;

        $id = $this->model()->insert($data);

        if (!$id) {
            return $this->response->setStatusCode(400)->setJSON([
                'status'  => 'error',
                'message' => 'Material could not be created.',
            ]);
        }

        return $this->response->setStatusCode(201)->setJSON([
            'status'  => 'success',
            'message' => 'Material created successfully.',
            'id'      => $id,
        ]);
    }

    // PUT: Update material
    public function update($id)
    {
        $model = $this->model();

        $material = $model
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$material) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Material not found.',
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

        $duplicate = $model
            ->where('store_id', $this->storeId())
            ->where('slug', $data['slug'])
            ->where('id !=', $id)
            ->first();

        if ($duplicate) {
            return $this->response->setStatusCode(409)->setJSON([
                'status'  => 'error',
                'message' => 'This material slug already exists.',
            ]);
        }

        unset($data['store_id']);

        if (!$model->update($id, $data)) {
            return $this->response->setStatusCode(400)->setJSON([
                'status'  => 'error',
                'message' => 'Material could not be updated.',
            ]);
        }

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Material updated successfully.',
        ]);
    }

    // DELETE: Soft delete material
    public function delete($id)
    {
        $model = $this->model();

        $material = $model
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$material) {
            return $this->response->setStatusCode(404)->setJSON([
                'status'  => 'error',
                'message' => 'Material not found.',
            ]);
        }

        $model->delete($id);

        return $this->response->setJSON([
            'status'  => 'success',
            'message' => 'Material deleted successfully.',
        ]);
    }
}
