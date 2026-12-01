<?php

namespace App\Controllers\Api\Store;

use App\Controllers\BaseController;
use Throwable;
use RuntimeException;

class PaymentController extends BaseController
{
    private int $storeId = 1;

    /**
     * GET /api/payment/upi-details
     * Public customer endpoint.
     */
    public function upiDetails()
    {
        $db = db_connect();

        try {
            $settings = $db->table('payment_settings')
                ->where('store_id', $this->storeId)
                ->get()
                ->getRowArray();

            if (
                !$settings ||
                !(int) ($settings['is_enabled'] ?? 0) ||
                !(int) ($settings['qr_payment_enabled'] ?? 0)
            ) {
                return $this->response
                    ->setStatusCode(404)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'UPI payment is currently unavailable.',
                    ]);
            }

            $qr = null;

            $defaultQrId = (int) ($settings['default_qr_id'] ?? 0);

            // Use configured default QR first.
            if ($defaultQrId > 0) {
                $qr = $db->table('payment_qr_codes')
                    ->where('id', $defaultQrId)
                    ->where('store_id', $this->storeId)
                    ->where('is_active', 1)
                    ->get()
                    ->getRowArray();
            }

            // Fallback to active primary QR.
            if (!$qr) {
                $qr = $db->table('payment_qr_codes')
                    ->where('store_id', $this->storeId)
                    ->where('is_active', 1)
                    ->where('is_primary', 1)
                    ->get()
                    ->getRowArray();
            }

            if (!$qr) {
                return $this->response
                    ->setStatusCode(404)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'No active UPI QR code is configured.',
                    ]);
            }

            $upiId = trim((string) ($qr['upi_id'] ?? ''));

            if ($upiId === '') {
                $upiId = trim((string) ($settings['upi_id'] ?? ''));
            }

            $merchantName = trim(
                (string) ($qr['merchant_name'] ?? '')
            );

            if ($merchantName === '') {
                $merchantName = trim(
                    (string) ($settings['merchant_name'] ?? '')
                );
            }

            return $this->response->setJSON([
                'status' => 'success',
                'data' => [
                    'upi_id' => $upiId,
                    'merchant_name' => $merchantName,
                    'instructions' => $settings['instructions'] ?? '',
                    'qr' => [
                        'id' => (int) $qr['id'],
                        'title' => $qr['title'] ?? 'UPI QR',
                        'image_url' => base_url(
                            'api/payment/qr-image/' . (int) $qr['id']
                        ),
                    ],
                ],
            ]);

        } catch (Throwable $e) {
            log_message(
                'error',
                'UPI details error: ' . $e->getMessage()
            );

            return $this->response
                ->setStatusCode(500)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Unable to load UPI payment details.',
                ]);
        }
    }

    /**
     * GET /api/payment/qr-image/{id}
     * Serves active QR images belonging to this store.
     */
    public function qrImage($id)
    {
        $id = (int) $id;

        if ($id < 1) {
            return $this->response->setStatusCode(404);
        }

        try {
            $qr = db_connect()->table('payment_qr_codes')
                ->where('id', $id)
                ->where('store_id', $this->storeId)
                ->where('is_active', 1)
                ->get()
                ->getRowArray();

            if (!$qr) {
                return $this->response->setStatusCode(404);
            }

            $filename = basename(
                (string) ($qr['image_path'] ?? '')
            );

            if ($filename === '' || $filename === '.') {
                return $this->response->setStatusCode(404);
            }

            $path = WRITEPATH . 'uploads/payment-qr/' . $filename;

            if (!is_file($path)) {
                return $this->response->setStatusCode(404);
            }

            $mime = mime_content_type($path);

            if (!in_array($mime, [
                'image/png',
                'image/jpeg',
                'image/webp',
            ], true)) {
                return $this->response->setStatusCode(415);
            }

            return $this->response
                ->setHeader('Content-Type', $mime)
                ->setHeader('Cache-Control', 'public, max-age=300')
                ->setHeader('X-Content-Type-Options', 'nosniff')
                ->setBody(file_get_contents($path));

        } catch (Throwable $e) {
            log_message(
                'error',
                'UPI QR image error: ' . $e->getMessage()
            );

            return $this->response->setStatusCode(500);
        }
    }

    /**
     * POST /api/payment/submit-utr
     *
     * Required JSON:
     * order_number
     * phone
     * transaction_reference
     * amount
     */
    public function submitUtr()
    {
        $data = $this->request->getJSON(true) ?? [];

        $orderNumber = trim(
            (string) ($data['order_number'] ?? '')
        );

        $phone = trim(
            (string) ($data['phone'] ?? '')
        );

        $utr = strtoupper(trim(
            (string) ($data['transaction_reference'] ?? '')
        ));

        $amount = $data['amount'] ?? null;

        if (
            $orderNumber === '' ||
            $phone === '' ||
            $utr === '' ||
            !is_numeric($amount) ||
            (float) $amount <= 0
        ) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Order number, phone, UTR and valid amount are required.',
                ]);
        }

        // UTR format validation.
        if (
            strlen($utr) < 6 ||
            strlen($utr) > 150 ||
            !preg_match('/^[A-Z0-9\-]+$/', $utr)
        ) {
            return $this->response
                ->setStatusCode(422)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Please enter a valid UTR/reference number.',
                ]);
        }

        $db = db_connect();

        try {
            $db->transBegin();

            /*
             * IMPORTANT FIX:
             * Checkout stores the customer phone in customer_phone.
             * Earlier this query used phone, causing order lookup failure.
             */
            $order = $db->table('orders')
                ->where('store_id', $this->storeId)
                ->where('order_number', $orderNumber)
                ->where('customer_phone', $phone)
                ->get()
                ->getRowArray();

            if (!$order) {
                $db->transRollback();

                return $this->response
                    ->setStatusCode(404)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'Order could not be found. Check your order number and checkout phone number.',
                    ]);
            }

            // Only UPI orders can submit UTR.
            if (($order['payment_method'] ?? '') !== 'upi') {
                $db->transRollback();

                return $this->response
                    ->setStatusCode(422)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'This order is not a UPI order.',
                    ]);
            }

            // Already paid orders cannot submit another payment.
            if (($order['payment_status'] ?? '') === 'paid') {
                $db->transRollback();

                return $this->response
                    ->setStatusCode(409)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'This order is already paid.',
                    ]);
            }

            // Amount must match the order total exactly.
            if (
                round((float) $amount, 2) !==
                round((float) ($order['total_amount'] ?? 0), 2)
            ) {
                $db->transRollback();

                return $this->response
                    ->setStatusCode(422)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'Submitted amount does not match the order total.',
                        'order_amount' => (float) ($order['total_amount'] ?? 0),
                    ]);
            }

            /*
             * Prevent another pending or approved submission
             * for the same order.
             */
            $existing = $db->table('payment_submissions')
                ->where('store_id', $this->storeId)
                ->where('order_id', (int) $order['id'])
                ->whereIn('status', ['pending', 'approved'])
                ->get()
                ->getRowArray();

            if ($existing) {
                $db->transRollback();

                return $this->response
                    ->setStatusCode(409)
                    ->setJSON([
                        'status' => 'error',
                        'message' => 'A payment submission already exists for this order.',
                        'submission_status' => $existing['status'],
                    ]);
            }

            /*
             * Duplicate UTR protection:
             * The database unique index also prevents reuse
             * of the same transaction reference.
             */
            $db->table('payment_submissions')->insert([
                'store_id' => $this->storeId,
                'order_id' => (int) $order['id'],
                'customer_id' => !empty($order['customer_id'])
                    ? (int) $order['customer_id']
                    : null,
                'payment_method' => 'upi',
                'transaction_reference' => $utr,
                'amount' => round((float) $amount, 2),
                'proof_path' => null,
                'status' => 'pending',
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

            $submissionId = (int) $db->insertID();

            if (
                $db->transStatus() === false ||
                $submissionId < 1
            ) {
                throw new RuntimeException(
                    'Unable to save payment submission.'
                );
            }

            $db->transCommit();

            /*
             * Important:
             * Do not mark the order paid here.
             * Admin approval will mark it paid.
             */
            return $this->response
                ->setStatusCode(201)
                ->setJSON([
                    'status' => 'success',
                    'message' => 'UTR submitted successfully. Payment is pending admin verification.',
                    'data' => [
                        'submission_id' => $submissionId,
                        'order_number' => $orderNumber,
                        'transaction_reference' => $utr,
                        'amount' => round((float) $amount, 2),
                        'payment_status' => 'pending',
                    ],
                ]);

        } catch (Throwable $e) {
            if ($db->transStatus() !== false) {
                $db->transRollback();
            }

            log_message(
                'error',
                'UPI UTR submission failed: ' . $e->getMessage()
            );

            /*
             * FIX:
             * Do not return 409 for every database exception.
             * 409 is for genuine conflicts; unexpected DB errors
             * should be logged and returned as 500.
             */
            return $this->response
                ->setStatusCode(500)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Payment submission failed. Please try again.',
                ]);
        }
    }
}
