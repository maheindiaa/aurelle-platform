<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Models\OrderModel;

class CustomerController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/customers
     * Returns only customers legitimately associated with this store, without sensitive credentials.
     */
    public function index()
    {
        $ctx = $this->requireContext('store.customers.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $search = trim((string) $this->request->getGet('search'));

        $builder = db_connect()->table('customers c')
            ->select(
                'c.id, c.name, c.email, c.phone, c.country_code, c.account_status, c.created_at, ' .
                'COUNT(o.id) AS orders_count, ' .
                'COALESCE(SUM(CASE WHEN o.payment_status = "paid" THEN o.total_amount ELSE 0 END), 0) AS total_spent, ' .
                'MAX(o.created_at) AS last_order_at',
                false
            )
            ->join('orders o', 'o.customer_id = c.id AND o.store_id = c.store_id', 'left')
            ->where('c.store_id', $storeId)
            ->where('c.deleted_at', null);

        if ($search !== '') {
            $builder->groupStart()
                ->like('c.name', $search)
                ->orLike('c.email', $search)
                ->orLike('c.phone', $search)
                ->groupEnd();
        }

        $customers = $builder
            ->groupBy('c.id')
            ->orderBy('c.id', 'DESC')
            ->get()
            ->getResultArray();

        return $this->jsonSuccess([
            'total' => count($customers),
            'data'  => $customers,
        ]);
    }

    /**
     * GET /api/store-admin/customers/{id}
     */
    public function show($id)
    {
        $ctx = $this->requireContext('store.customers.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $customerId = (int) $id;

        $customer = db_connect()->table('customers')
            ->select('id, store_id, name, email, phone, country_code, account_status, created_at')
            ->where('store_id', $storeId)
            ->where('id', $customerId)
            ->where('deleted_at', null)
            ->get()
            ->getRowArray();

        if (!$customer) {
            return $this->jsonError('Customer not found in your store.', 404);
        }

        $orders = (new OrderModel())
            ->select('id, order_number, status, payment_status, payment_method, total_amount, created_at')
            ->where('store_id', $storeId)
            ->where('customer_id', $customerId)
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->jsonSuccess([
            'customer' => $customer,
            'orders'   => $orders,
        ]);
    }
}
