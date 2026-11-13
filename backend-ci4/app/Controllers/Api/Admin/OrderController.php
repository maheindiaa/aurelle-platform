<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\OrderModel;
use App\Models\OrderItemModel;

class OrderController extends BaseController
{
    private function storeId(): int
    {
        return (int) (session()->get('admin_auth')['store_id'] ?? 1);
    }

    // GET /api/admin/orders
    public function index()
    {
        $orders = (new OrderModel())
            ->where('store_id', $this->storeId())
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'total' => count($orders),
            'data' => $orders,
        ]);
    }

    // GET /api/admin/orders/1
    public function show($id)
    {
        $order = (new OrderModel())
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$order) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Order not found.',
            ]);
        }

        $order['items'] = (new OrderItemModel())
            ->where('order_id', $id)
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'data' => $order,
        ]);
    }

    // PATCH /api/admin/orders/1/status
    public function updateStatus($id)
    {
        $model = new OrderModel();

        $order = $model
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$order) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Order not found.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? [];

        $validation = service('validation');
        $validation->setRules([
            'status' => 'required|in_list[pending,confirmed,processing,shipped,delivered,cancelled]',
            'payment_status' => 'permit_empty|in_list[pending,paid,failed,refunded]',
        ]);

        if (!$validation->run($data)) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'errors' => $validation->getErrors(),
            ]);
        }

        $update = ['status' => $data['status']];

        if (isset($data['payment_status'])) {
            $update['payment_status'] = $data['payment_status'];
        }

        $model->update($id, $update);

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Order updated successfully.',
        ]);
    }
}
