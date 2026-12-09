<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Models\CustomerModel;
use App\Models\OrderModel;

class CustomerController extends BaseController
{
    private function storeId(): int
    {
        return (int) (session()->get('admin_auth')['store_id'] ?? 1);
    }

    // GET /api/admin/customers
    public function index()
    {
        $customers = (new CustomerModel())
            ->select('id, store_id, name, email, phone, country_code, account_status, email_verified_at, phone_verified_at, created_at, updated_at')
            ->where('store_id', $this->storeId())
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'total' => count($customers),
            'data' => $customers,
        ]);
    }

    // GET /api/admin/customers/1
    public function show($id)
    {
        $customer = (new CustomerModel())
            ->select('id, store_id, name, email, phone, country_code, account_status, email_verified_at, phone_verified_at, created_at, updated_at')
            ->where('store_id', $this->storeId())
            ->find($id);

        if (!$customer) {
            return $this->response->setStatusCode(404)->setJSON([
                'status' => 'error',
                'message' => 'Customer not found.',
            ]);
        }

        $orders = (new OrderModel())
            ->where('store_id', $this->storeId())
            ->where('customer_id', $id)
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->response->setJSON([
            'status' => 'success',
            'customer' => $customer,
            'orders' => $orders,
        ]);
    }
}
