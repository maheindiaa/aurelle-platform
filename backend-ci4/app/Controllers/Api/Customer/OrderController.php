<?php

namespace App\Controllers\Api\Customer;

use App\Controllers\BaseController;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

class OrderController extends BaseController
{
    /**
     * GET /api/customer/orders
     *
     * Fetch orders for the currently logged-in customer.
     */
    public function index(): ResponseInterface
    {
        $session = session();

        // Customer authentication session
        $customerAuth = $session->get('customer_auth');

        // Check customer session
        if (!is_array($customerAuth)) {
            return $this->response
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Please login to view your orders.',
                    'data'    => [],
                ]);
        }

        // Extract customer ID from available session keys
        $customerId = (int) (
            $customerAuth['id']
            ?? $customerAuth['customer_id']
            ?? $customerAuth['user_id']
            ?? 0
        );

        // Verify customer ID
        if ($customerId <= 0) {
            log_message(
                'error',
                'Customer orders: Customer ID missing from session.'
            );

            return $this->response
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Customer session is invalid. Please login again.',
                    'data'    => [],
                ]);
        }

        try {
            $db = db_connect();

            // Fetch orders belonging to this customer
            $orders = $db
                ->table('orders')
                ->where('customer_id', $customerId)
                ->orderBy('id', 'DESC')
                ->get()
                ->getResultArray();

            // Debug information
            log_message(
                'error',
                'CUSTOMER ORDERS: customer_id=' . $customerId
            );

            log_message(
                'error',
                'CUSTOMER ORDERS: total=' . count($orders)
            );

            // Return orders to frontend
            return $this->response->setJSON([
                'status'  => 'success',
                'message' => 'Customer orders fetched successfully.',
                'data'    => $orders,
            ]);

        } catch (Throwable $e) {
            log_message(
                'error',
                'Customer OrderController error: ' . $e->getMessage()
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
}
