<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Models\OrderItemModel;
use App\Models\OrderModel;
use App\Services\Admin\AuditLogService;
use App\Services\Admin\StoreRoleService;

class OrderController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/orders
     */
    public function index()
    {
        $ctx = $this->requireContext('store.orders.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $search = trim((string) $this->request->getGet('search'));
        $status = trim((string) $this->request->getGet('status'));
        $paymentStatus = trim((string) $this->request->getGet('payment_status'));
        $from = trim((string) $this->request->getGet('from'));
        $to = trim((string) $this->request->getGet('to'));

        $builder = db_connect()->table('orders o')
            ->select(
                'o.id, o.store_id, o.customer_id, o.order_number, o.status, o.payment_status, ' .
                'o.payment_method, o.subtotal, o.discount_amount, o.coupon_code, o.shipping_amount, ' .
                'o.tax_amount, o.total_amount, o.customer_email, o.customer_phone, o.shipping_address, ' .
                'o.created_at, o.updated_at, COALESCE(c.name, "Guest") AS customer_name',
                false
            )
            ->join('customers c', 'c.id = o.customer_id AND c.store_id = o.store_id', 'left')
            ->where('o.store_id', $storeId);

        if ($search !== '') {
            $builder->groupStart()
                ->like('o.order_number', $search)
                ->orLike('o.customer_email', $search)
                ->orLike('o.customer_phone', $search)
                ->orLike('c.name', $search)
                ->groupEnd();
        }

        if (in_array($status, ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'], true)) {
            $builder->where('o.status', $status);
        }

        if (in_array($paymentStatus, ['pending', 'paid', 'failed', 'refunded'], true)) {
            $builder->where('o.payment_status', $paymentStatus);
        }

        if ($from !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
            $builder->where('o.created_at >=', $from . ' 00:00:00');
        }
        if ($to !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
            $builder->where('o.created_at <=', $to . ' 23:59:59');
        }

        $orders = $builder->orderBy('o.id', 'DESC')->get()->getResultArray();

        return $this->jsonSuccess([
            'total' => count($orders),
            'data'  => $orders,
        ]);
    }

    /**
     * GET /api/store-admin/orders/{id}
     */
    public function show($id)
    {
        $ctx = $this->requireContext('store.orders.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $orderId = (int) $id;

        $order = db_connect()->table('orders o')
            ->select(
                'o.id, o.store_id, o.customer_id, o.order_number, o.status, o.payment_status, ' .
                'o.payment_method, o.subtotal, o.discount_amount, o.coupon_code, o.shipping_amount, ' .
                'o.tax_amount, o.total_amount, o.customer_email, o.customer_phone, ' .
                'o.shipping_address, o.billing_address, o.notes, o.created_at, o.updated_at, ' .
                'c.name AS customer_name'
            )
            ->join('customers c', 'c.id = o.customer_id AND c.store_id = o.store_id', 'left')
            ->where('o.store_id', $storeId)
            ->where('o.id', $orderId)
            ->get()
            ->getRowArray();

        if (!$order) {
            return $this->jsonError('Order not found in your store.', 404);
        }

        $order['items'] = (new OrderItemModel())
            ->where('order_id', $orderId)
            ->findAll();

        return $this->jsonSuccess([
            'data' => $order,
        ]);
    }

    /**
     * PATCH /api/store-admin/orders/{id}/status
     * Store Admin can update order fulfillment status only (no unauthorized payment/refund overrides).
     */
    public function updateStatus($id)
    {
        $ctx = $this->requireContext('store.orders.update_status');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $orderId = (int) $id;

        $model = new OrderModel();
        $order = $model->where('store_id', $storeId)->find($orderId);

        if (!$order) {
            return $this->jsonError('Order not found in your store.', 404);
        }

        $data = $this->readInput();

        if (isset($data['payment_status'])) {
            return $this->jsonError('Store Admins cannot modify payment verification or refund status directly.', 403);
        }

        $validation = service('validation');
        $validation->setRules([
            'status' => 'required|in_list[pending,confirmed,processing,shipped,delivered,cancelled]',
        ]);

        if (!$validation->run($data)) {
            return $this->jsonError('Invalid order status.', 422, ['errors' => $validation->getErrors()]);
        }

        $newStatus = (string) $data['status'];
        $oldStatus = (string) $order['status'];

        $model->update($orderId, ['status' => $newStatus]);

        AuditLogService::record(
            'order.status_updated',
            (int) $ctx['id'],
            $storeId,
            StoreRoleService::STORE_ADMIN_SLUG,
            'order',
            $orderId,
            "Order {$order['order_number']} status updated ({$oldStatus} -> {$newStatus}).",
            [
                'order_number' => $order['order_number'],
                'old_status'   => $oldStatus,
                'new_status'   => $newStatus,
            ],
            $this->request
        );

        return $this->jsonSuccess([
            'message' => 'Order status updated successfully.',
            'status_value' => $newStatus,
        ]);
    }
}
