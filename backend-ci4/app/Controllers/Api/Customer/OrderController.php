<?php

namespace App\Controllers\Api\Customer;

use App\Controllers\BaseController;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

class OrderController extends BaseController
{
    /**
     * Get logged-in customer ID from session.
     */
    private function getCustomerId(): int
    {
        $customerAuth = session()->get('customer_auth');

        if (!is_array($customerAuth)) {
            return 0;
        }

        return (int) (
            $customerAuth['id']
            ?? $customerAuth['customer_id']
            ?? $customerAuth['user_id']
            ?? 0
        );
    }

    /**
     * Decode address JSON and attach order items.
     */
    private function prepareOrder(array $order, array $items): array
    {
        foreach (['shipping_address', 'billing_address'] as $field) {
            if (isset($order[$field]) && is_string($order[$field])) {
                $decoded = json_decode($order[$field], true);

                if (json_last_error() === JSON_ERROR_NONE) {
                    $order[$field] = $decoded;
                }
            }
        }

        $order['items'] = $items;

        return $order;
    }

    /**
     * GET /api/customer/orders
     *
     * Fetch all orders of the logged-in customer.
     */
    public function index(): ResponseInterface
    {
        $customerId = $this->getCustomerId();

        if ($customerId <= 0) {
            return $this->response
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Please login to view your orders.',
                    'data'    => [],
                ]);
        }

        try {
            $db = db_connect();

            $orders = $db->table('orders')
                ->where('customer_id', $customerId)
                ->orderBy('id', 'DESC')
                ->get()
                ->getResultArray();

            foreach ($orders as &$order) {
                $items = $db->table('order_items')
                    ->where('order_id', $order['id'])
                    ->get()
                    ->getResultArray();

                $order = $this->prepareOrder($order, $items);
            }

            unset($order);

            return $this->response->setJSON([
                'status'  => 'success',
                'message' => 'Customer orders fetched successfully.',
                'total'   => count($orders),
                'data'    => $orders,
            ]);

        } catch (Throwable $e) {
            log_message(
                'error',
                'Customer orders error: ' . $e->getMessage()
            );

            return $this->response
                ->setStatusCode(500)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Unable to fetch customer orders.',
                    'data'    => [],
                ]);
        }
    }

    /**
     * GET /api/customer/orders/track/{orderNumber}
     *
     * Track a specific order of the logged-in customer.
     */
    public function track(string $orderNumber): ResponseInterface
    {
        $customerId = $this->getCustomerId();

        if ($customerId <= 0) {
            return $this->response
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Please login to track your order.',
                    'data'    => null,
                ]);
        }

        $orderNumber = trim($orderNumber);

        if (
            $orderNumber === '' ||
            strlen($orderNumber) > 100
        ) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Please enter a valid order number.',
                    'data'    => null,
                ]);
        }

        try {
            $db = db_connect();

            // Verify order belongs to the logged-in customer.
            $order = $db->table('orders')
                ->where('customer_id', $customerId)
                ->where('order_number', $orderNumber)
                ->get()
                ->getRowArray();

            if (!$order) {
                return $this->response
                    ->setStatusCode(404)
                    ->setJSON([
                        'status'  => 'error',
                        'message' => 'Order not found. Please check your order number.',
                        'data'    => null,
                    ]);
            }

            // Fetch products belonging to this order.
            $items = $db->table('order_items')
                ->where('order_id', $order['id'])
                ->get()
                ->getResultArray();

            // Prepare complete order response.
            $order = $this->prepareOrder($order, $items);

            return $this->response->setJSON([
                'status'  => 'success',
                'message' => 'Order details fetched successfully.',
                'data'    => $order,
            ]);

        } catch (Throwable $e) {
            log_message(
                'error',
                'Order tracking failed: ' . $e->getMessage()
            );

            return $this->response
                ->setStatusCode(500)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Unable to track your order right now.',
                    'data'    => null,
                ]);
        }
    }
}
