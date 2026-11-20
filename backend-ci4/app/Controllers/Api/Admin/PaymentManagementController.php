<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;

class PaymentManagementController extends BaseController
{
    private function adminContext(): array
    {
        $auth = session()->get('admin_auth');

        if (!is_array($auth) || empty($auth['id']) || empty($auth['store_id'])) {
            return [];
        }

        return [
            'admin_id' => (int) $auth['id'],
            'store_id' => (int) $auth['store_id'],
        ];
    }

    private function jsonError(string $message, int $status = 400)
    {
        return $this->response->setStatusCode($status)->setJSON([
            'status' => 'error',
            'message' => $message,
        ]);
    }

    private function jsonSuccess(string $message, array $data = [])
    {
        return $this->response->setJSON(array_merge([
            'status' => 'success',
            'message' => $message,
        ], $data));
    }

    private function getInput(): array
    {
        $input = $this->request->getJSON(true);

        if (!is_array($input)) {
            $input = $this->request->getRawInput();
        }

        return is_array($input) ? $input : [];
    }

    private function qrDirectory(): string
    {
        return WRITEPATH . 'uploads/payment-qr/';
    }

    private function storeQrFile($file): string
    {
        $allowed = [
            'image/png' => 'png',
            'image/jpeg' => 'jpg',
            'image/webp' => 'webp',
        ];

        if (!$file || !$file->isValid() || $file->hasMoved()) {
            throw new \RuntimeException('Please select a valid QR image.');
        }

        if ($file->getSizeByUnit('mb') > 3) {
            throw new \RuntimeException('QR image must be 3 MB or smaller.');
        }

        $mime = $file->getMimeType();

        if (!isset($allowed[$mime])) {
            throw new \RuntimeException('Only PNG, JPG and WEBP images are allowed.');
        }

        $directory = $this->qrDirectory();

        if (!is_dir($directory) && !mkdir($directory, 0750, true) && !is_dir($directory)) {
            throw new \RuntimeException('Unable to create secure upload directory.');
        }

        $filename = bin2hex(random_bytes(16)) . '.' . $allowed[$mime];
        $file->move($directory, $filename);

        return $filename;
    }

    private function getQr(int $id, int $storeId): ?array
    {
        return db_connect()->table('payment_qr_codes')
            ->where('id', $id)
            ->where('store_id', $storeId)
            ->get()
            ->getRowArray();
    }

    private function qrCount(int $storeId): int
    {
        return (int) db_connect()->table('payment_qr_codes')
            ->where('store_id', $storeId)
            ->countAllResults();
    }

    // ==========================================
    // PAYMENT VERIFICATION
    // ==========================================

    public function index()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $db = db_connect();

        $builder = $db->table('payment_submissions p')
            ->select(
                'p.id, p.order_id, p.customer_id, p.payment_method, ' .
                'p.transaction_reference, p.amount, p.status, ' .
                'p.review_note, p.reviewed_at, p.created_at, ' .
                'o.order_number, o.payment_status'
            )
            ->join('orders o', 'o.id = p.order_id')
            ->where('p.store_id', $context['store_id'])
            ->where('o.store_id', $context['store_id']);

        $status = trim((string) $this->request->getGet('status'));
        $search = trim((string) $this->request->getGet('search'));
        $method = trim((string) $this->request->getGet('method'));

        if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $builder->where('p.status', $status);
        }

        if ($search !== '') {
            $builder->groupStart()
                ->like('p.transaction_reference', $search)
                ->orLike('o.order_number', $search)
                ->orLike('p.id', $search)
                ->orLike('p.order_id', $search)
                ->groupEnd();
        }

        $allowedMethods = [
            'upi',
            'phonepe',
            'gpay',
            'paytm',
            'bank_transfer',
            'online',
        ];

        if ($method !== '' && $method !== 'all' && in_array($method, $allowedMethods, true)) {
            $builder->where('p.payment_method', $method);
        }

        $payments = $builder
            ->orderBy('p.created_at', 'DESC')
            ->get()
            ->getResultArray();

        return $this->jsonSuccess('Payments fetched successfully.', [
            'payments' => $payments,
        ]);
    }

    public function show($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $payment = db_connect()->table('payment_submissions p')
            ->select(
                'p.*, o.order_number, o.payment_status, ' .
                'o.payment_method AS order_payment_method, o.total_amount'
            )
            ->join('orders o', 'o.id = p.order_id')
            ->where('p.id', (int) $id)
            ->where('p.store_id', $context['store_id'])
            ->where('o.store_id', $context['store_id'])
            ->get()
            ->getRowArray();

        if (!$payment) {
            return $this->jsonError('Payment record not found.', 404);
        }

        unset($payment['proof_path']);

        return $this->jsonSuccess('Payment details fetched.', [
            'payment' => $payment,
            'proof_url' => base_url('api/admin/payments/' . (int) $id . '/proof'),
        ]);
    }

    public function approve($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $db = db_connect();
        $db->transBegin();

        try {
            $payment = $db->query(
                'SELECT * FROM payment_submissions
                 WHERE id = ? AND store_id = ?
                 FOR UPDATE',
                [(int) $id, $context['store_id']]
            )->getRowArray();

            if (!$payment) {
                $db->transRollback();
                return $this->jsonError('Payment record not found.', 404);
            }

            if ($payment['status'] !== 'pending') {
                $db->transRollback();
                return $this->jsonError('Only pending payments can be approved.', 409);
            }

            $order = $db->query(
                'SELECT id, store_id, payment_status, total_amount
                 FROM orders
                 WHERE id = ? AND store_id = ?
                 FOR UPDATE',
                [(int) $payment['order_id'], $context['store_id']]
            )->getRowArray();

            if (!$order) {
                $db->transRollback();
                return $this->jsonError('Related order not found.', 404);
            }

            if (strtolower((string) $order['payment_status']) === 'paid') {
                $db->transRollback();
                return $this->jsonError('This order is already marked as paid.', 409);
            }

            $paymentAmount = (int) round((float) $payment['amount'] * 100);
            $orderAmount = (int) round((float) $order['total_amount'] * 100);

            if ($paymentAmount !== $orderAmount) {
                $db->transRollback();
                return $this->jsonError('Payment amount does not match order total.', 409);
            }

            $utr = trim((string) $payment['transaction_reference']);

            if ($utr === '') {
                $db->transRollback();
                return $this->jsonError('UTR number is missing.', 409);
            }

            $duplicateUtr = $db->table('payment_submissions')
                ->where('store_id', $context['store_id'])
                ->where('transaction_reference', $utr)
                ->where('id !=', (int) $id)
                ->countAllResults();

            if ($duplicateUtr > 0) {
                $db->transRollback();
                return $this->jsonError('This UTR is already used by another payment.', 409);
            }

            $now = date('Y-m-d H:i:s');

            $db->table('payment_submissions')
                ->where('id', (int) $id)
                ->where('store_id', $context['store_id'])
                ->where('status', 'pending')
                ->update([
                    'status' => 'approved',
                    'reviewed_by' => $context['admin_id'],
                    'reviewed_at' => $now,
                    'updated_at' => $now,
                ]);

            $db->table('orders')
                ->where('id', (int) $order['id'])
                ->where('store_id', $context['store_id'])
                ->update(['payment_status' => 'paid']);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Database update failed.');
            }

            $db->transCommit();

            return $this->jsonSuccess('Payment approved and order marked as paid.');
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'Payment approval failed: ' . $e->getMessage());

            return $this->jsonError('Unable to approve payment. Please try again.', 500);
        }
    }

    public function reject($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $input = $this->getInput();
        $note = trim((string) ($input['review_note'] ?? ''));

        if ($note === '') {
            return $this->jsonError('A rejection reason is required.');
        }

        if (mb_strlen($note) > 2000) {
            return $this->jsonError('Review note is too long.');
        }

        $db = db_connect();
        $db->transBegin();

        try {
            $payment = $db->query(
                'SELECT id, status FROM payment_submissions
                 WHERE id = ? AND store_id = ?
                 FOR UPDATE',
                [(int) $id, $context['store_id']]
            )->getRowArray();

            if (!$payment) {
                $db->transRollback();
                return $this->jsonError('Payment record not found.', 404);
            }

            if ($payment['status'] !== 'pending') {
                $db->transRollback();
                return $this->jsonError('Only pending payments can be rejected.', 409);
            }

            $db->table('payment_submissions')
                ->where('id', (int) $id)
                ->where('store_id', $context['store_id'])
                ->where('status', 'pending')
                ->update([
                    'status' => 'rejected',
                    'review_note' => $note,
                    'reviewed_by' => $context['admin_id'],
                    'reviewed_at' => date('Y-m-d H:i:s'),
                    'updated_at' => date('Y-m-d H:i:s'),
                ]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Payment rejection update failed.');
            }

            $db->transCommit();

            return $this->jsonSuccess('Payment rejected successfully.');
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'Payment rejection failed: ' . $e->getMessage());

            return $this->jsonError('Unable to reject payment. Please try again.', 500);
        }
    }

    public function paymentProof($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $payment = db_connect()->table('payment_submissions')
            ->where('id', (int) $id)
            ->where('store_id', $context['store_id'])
            ->get()
            ->getRowArray();

        if (!$payment || empty($payment['proof_path'])) {
            return $this->jsonError('Payment proof not found.', 404);
        }

        $path = WRITEPATH . 'uploads/payment-proofs/' . basename($payment['proof_path']);

        if (!is_file($path)) {
            return $this->jsonError('Payment proof file not found.', 404);
        }

        $mime = mime_content_type($path);

        if (!in_array($mime, [
            'image/png',
            'image/jpeg',
            'image/webp',
            'application/pdf',
        ], true)) {
            return $this->jsonError('Invalid proof file.', 415);
        }

        return $this->response
            ->setHeader('Content-Type', $mime)
            ->setHeader('Content-Disposition', 'inline')
            ->setHeader('Cache-Control', 'private, no-store')
            ->setHeader('X-Content-Type-Options', 'nosniff')
            ->setBody(file_get_contents($path));
    }

    // ==========================================
    // UPI PAYMENT SETTINGS
    // ==========================================

    public function getUpiSettings()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $settings = db_connect()->table('payment_settings')
            ->where('store_id', $context['store_id'])
            ->get()
            ->getRowArray();

        return $this->jsonSuccess('Payment settings fetched.', [
            'settings' => $settings,
        ]);
    }

    public function saveUpiSettings()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $input = $this->getInput();

        $upiId = trim((string) ($input['upi_id'] ?? ''));
        $merchantName = trim((string) ($input['merchant_name'] ?? ''));
        $instructions = trim((string) ($input['instructions'] ?? ''));

        if ($upiId !== '' && !preg_match('/^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/', $upiId)) {
            return $this->jsonError('Enter a valid UPI ID.');
        }

        if ($merchantName !== '' && mb_strlen($merchantName) > 150) {
            return $this->jsonError('Merchant name is too long.');
        }

        if (mb_strlen($instructions) > 5000) {
            return $this->jsonError('Payment instructions are too long.');
        }

        $mode = (string) ($input['payment_mode'] ?? 'demo');

        if (!in_array($mode, ['demo', 'live'], true)) {
            return $this->jsonError('Invalid payment mode.');
        }

        $enabled = filter_var($input['is_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        $qrEnabled = filter_var($input['qr_payment_enabled'] ?? true, FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
        $bankEnabled = filter_var($input['bank_transfer_enabled'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0;

        $defaultQrId = !empty($input['default_qr_id']) ? (int) $input['default_qr_id'] : null;
        $db = db_connect();

        if ($defaultQrId) {
            $qr = $db->table('payment_qr_codes')
                ->where('id', $defaultQrId)
                ->where('store_id', $context['store_id'])
                ->where('is_active', 1)
                ->get()
                ->getRowArray();

            if (!$qr) {
                return $this->jsonError('Selected QR is not active or does not belong to this store.');
            }
        }

        $existing = $db->table('payment_settings')
            ->where('store_id', $context['store_id'])
            ->get()
            ->getRowArray();

        $data = [
            'upi_id' => $upiId,
            'merchant_name' => $merchantName,
            'instructions' => $instructions,
            'is_enabled' => $enabled,
            'payment_mode' => $mode,
            'qr_payment_enabled' => $qrEnabled,
            'bank_transfer_enabled' => $bankEnabled,
            'default_qr_id' => $defaultQrId,
            'updated_at' => date('Y-m-d H:i:s'),
        ];

        if ($existing) {
            $db->table('payment_settings')
                ->where('store_id', $context['store_id'])
                ->update($data);
        } else {
            $data['store_id'] = $context['store_id'];
            $data['created_at'] = date('Y-m-d H:i:s');
            $db->table('payment_settings')->insert($data);
        }

        if ($db->transStatus() === false) {
            return $this->jsonError('Unable to save payment settings.', 500);
        }

        return $this->jsonSuccess('Payment settings saved successfully.');
    }

    public function updateUpiStatus()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $input = $this->getInput();

        if (!array_key_exists('is_enabled', $input)) {
            return $this->jsonError('is_enabled is required.');
        }

        $db = db_connect();

        $updated = $db->table('payment_settings')
            ->where('store_id', $context['store_id'])
            ->update([
                'is_enabled' => filter_var($input['is_enabled'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

        if (!$updated) {
            return $this->jsonError('Payment settings not found or unchanged.', 404);
        }

        return $this->jsonSuccess('UPI payment status updated.');
    }

    // ==========================================
    // QR CODE MANAGEMENT
    // ==========================================

    public function qrIndex()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $codes = db_connect()->table('payment_qr_codes')
            ->select('id, title, image_path, provider, merchant_name, upi_id, is_primary, is_active, created_at')
            ->where('store_id', $context['store_id'])
            ->orderBy('is_primary', 'DESC')
            ->orderBy('id', 'ASC')
            ->get()
            ->getResultArray();

        foreach ($codes as $index => &$code) {
            unset($code['image_path']);
            $code['slot_number'] = $index + 1;
            $code['preview_url'] = base_url(
                'api/admin/payments/qr-codes/' . $code['id'] . '/preview'
            );
            $code['is_primary'] = (int) $code['is_primary'];
            $code['is_active'] = (int) $code['is_active'];
        }

        return $this->jsonSuccess('QR codes fetched.', [
            'qr_codes' => $codes,
            'limit' => 4,
            'count' => count($codes),
        ]);
    }

    public function uploadQr()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        if ($this->qrCount($context['store_id']) >= 4) {
            return $this->jsonError('Maximum four QR codes are allowed.', 409);
        }

        $title = trim((string) $this->request->getPost('title'));
        $provider = strtolower(trim((string) $this->request->getPost('provider')));
        $merchant = trim((string) $this->request->getPost('merchant_name'));
        $upiId = trim((string) $this->request->getPost('upi_id'));

        if ($title === '' || mb_strlen($title) > 150) {
            return $this->jsonError('Enter a valid QR title.');
        }

        if (!in_array($provider, ['phonepe', 'gpay', 'paytm', 'other'], true)) {
            return $this->jsonError('Select a valid QR provider.');
        }

        if (mb_strlen($merchant) > 150 || mb_strlen($upiId) > 150) {
            return $this->jsonError('QR details are too long.');
        }

        if ($upiId !== '' && !preg_match('/^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/', $upiId)) {
            return $this->jsonError('Enter a valid UPI ID.');
        }

        $file = $this->request->getFile('image');

        try {
            $filename = $this->storeQrFile($file);
            $db = db_connect();

            $db->table('payment_qr_codes')->insert([
                'store_id' => $context['store_id'],
                'title' => $title,
                'image_path' => $filename,
                'provider' => $provider,
                'merchant_name' => $merchant,
                'upi_id' => $upiId,
                'is_primary' => 0,
                'is_active' => 0,
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Unable to save QR record.');
            }

            return $this->jsonSuccess('QR code uploaded successfully.', [
                'id' => $db->insertID(),
            ]);
        } catch (\Throwable $e) {
            log_message('error', 'QR upload failed: ' . $e->getMessage());

            if (!empty($filename) && is_file($this->qrDirectory() . $filename)) {
                unlink($this->qrDirectory() . $filename);
            }

            return $this->jsonError($e->getMessage(), 400);
        }
    }

    public function updateQr($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $qr = $this->getQr((int) $id, $context['store_id']);

        if (!$qr) {
            return $this->jsonError('QR code not found.', 404);
        }

        $input = $this->getInput();

        $title = trim((string) ($input['title'] ?? $qr['title']));
        $provider = strtolower(trim((string) ($input['provider'] ?? $qr['provider'])));
        $merchant = trim((string) ($input['merchant_name'] ?? $qr['merchant_name']));
        $upiId = trim((string) ($input['upi_id'] ?? $qr['upi_id']));

        if ($title === '' || mb_strlen($title) > 150) {
            return $this->jsonError('Enter a valid QR title.');
        }

        if (!in_array($provider, ['phonepe', 'gpay', 'paytm', 'other'], true)) {
            return $this->jsonError('Invalid QR provider.');
        }

        if ($upiId !== '' && !preg_match('/^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/', $upiId)) {
            return $this->jsonError('Enter a valid UPI ID.');
        }

        db_connect()->table('payment_qr_codes')
            ->where('id', (int) $id)
            ->where('store_id', $context['store_id'])
            ->update([
                'title' => $title,
                'provider' => $provider,
                'merchant_name' => $merchant,
                'upi_id' => $upiId,
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

        return $this->jsonSuccess('QR details updated successfully.');
    }

    public function replaceQrImage($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $qr = $this->getQr((int) $id, $context['store_id']);

        if (!$qr) {
            return $this->jsonError('QR code not found.', 404);
        }

        try {
            $file = $this->request->getFile('image');
            $filename = $this->storeQrFile($file);

            $updated = db_connect()->table('payment_qr_codes')
                ->where('id', (int) $id)
                ->where('store_id', $context['store_id'])
                ->update([
                    'image_path' => $filename,
                    'updated_at' => date('Y-m-d H:i:s'),
                ]);

            if (!$updated) {
                throw new \RuntimeException('Unable to update QR image.');
            }

            $oldPath = $this->qrDirectory() . basename($qr['image_path']);

            if (is_file($oldPath)) {
                unlink($oldPath);
            }

            return $this->jsonSuccess('QR image replaced successfully.');
        } catch (\Throwable $e) {
            if (!empty($filename) && is_file($this->qrDirectory() . $filename)) {
                unlink($this->qrDirectory() . $filename);
            }

            return $this->jsonError($e->getMessage(), 400);
        }
    }

    public function previewQr($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $qr = $this->getQr((int) $id, $context['store_id']);

        if (!$qr) {
            return $this->jsonError('QR code not found.', 404);
        }

        $path = $this->qrDirectory() . basename($qr['image_path']);

        if (!is_file($path)) {
            return $this->jsonError('QR image file not found.', 404);
        }

        $mime = mime_content_type($path);

        if (!in_array($mime, ['image/png', 'image/jpeg', 'image/webp'], true)) {
            return $this->jsonError('Invalid QR image.', 415);
        }

        return $this->response
            ->setHeader('Content-Type', $mime)
            ->setHeader('Cache-Control', 'private, no-store')
            ->setHeader('X-Content-Type-Options', 'nosniff')
            ->setBody(file_get_contents($path));
    }

    public function updateQrStatus($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $qr = $this->getQr((int) $id, $context['store_id']);

        if (!$qr) {
            return $this->jsonError('QR code not found.', 404);
        }

        $input = $this->getInput();

        if (!array_key_exists('is_active', $input)) {
            return $this->jsonError('is_active is required.');
        }

        $active = filter_var($input['is_active'], FILTER_VALIDATE_BOOLEAN) ? 1 : 0;

        db_connect()->table('payment_qr_codes')
            ->where('id', (int) $id)
            ->where('store_id', $context['store_id'])
            ->update([
                'is_active' => $active,
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

        if (!$active && !empty($qr['is_primary'])) {
            db_connect()->table('payment_qr_codes')
                ->where('id', (int) $id)
                ->where('store_id', $context['store_id'])
                ->update(['is_primary' => 0]);
        }

        return $this->jsonSuccess('QR code status updated.');
    }

    public function setPrimaryQr($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $db = db_connect();
        $qr = $this->getQr((int) $id, $context['store_id']);

        if (!$qr) {
            return $this->jsonError('QR code not found.', 404);
        }

        if (!(int) $qr['is_active']) {
            return $this->jsonError('Activate this QR before setting it as primary.');
        }

        $db->transBegin();

        try {
            $db->table('payment_qr_codes')
                ->where('store_id', $context['store_id'])
                ->update(['is_primary' => 0]);

            $db->table('payment_qr_codes')
                ->where('id', (int) $id)
                ->where('store_id', $context['store_id'])
                ->update([
                    'is_primary' => 1,
                    'updated_at' => date('Y-m-d H:i:s'),
                ]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Unable to set primary QR.');
            }

            $db->transCommit();

            return $this->jsonSuccess('Primary QR updated.');
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'Primary QR update failed: ' . $e->getMessage());

            return $this->jsonError('Unable to set primary QR.', 500);
        }
    }

    public function deleteQr($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $db = db_connect();
        $qr = $this->getQr((int) $id, $context['store_id']);

        if (!$qr) {
            return $this->jsonError('QR code not found.', 404);
        }

        $db->transBegin();

        try {
            $db->table('payment_qr_codes')
                ->where('id', (int) $id)
                ->where('store_id', $context['store_id'])
                ->delete();

            $db->table('payment_settings')
                ->where('store_id', $context['store_id'])
                ->where('default_qr_id', (int) $id)
                ->update([
                    'default_qr_id' => null,
                    'updated_at' => date('Y-m-d H:i:s'),
                ]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Unable to delete QR record.');
            }

            $db->transCommit();

            $path = $this->qrDirectory() . basename($qr['image_path']);

            if (is_file($path)) {
                unlink($path);
            }

            return $this->jsonSuccess('QR code deleted successfully.');
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'QR deletion failed: ' . $e->getMessage());

            return $this->jsonError('Unable to delete QR code.', 500);
        }
    }

    // ==========================================
    // BANK ACCOUNT MANAGEMENT
    // ==========================================

    public function bankAccounts()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $accounts = db_connect()->table('payment_bank_accounts')
            ->select(
                'id, account_holder, bank_name, account_number, ' .
                'ifsc_code, branch_name, account_type, is_active'
            )
            ->where('store_id', $context['store_id'])
            ->orderBy('id', 'DESC')
            ->get()
            ->getResultArray();

        return $this->jsonSuccess('Bank accounts fetched.', [
            'bank_accounts' => $accounts,
        ]);
    }

    public function saveBankAccount()
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $input = $this->getInput();

        $holder = trim((string) ($input['account_holder'] ?? ''));
        $bank = trim((string) ($input['bank_name'] ?? ''));
        $account = trim((string) ($input['account_number'] ?? ''));
        $ifsc = strtoupper(trim((string) ($input['ifsc_code'] ?? '')));
        $branch = trim((string) ($input['branch_name'] ?? ''));
        $type = strtolower(trim((string) ($input['account_type'] ?? 'current')));

        if ($holder === '' || mb_strlen($holder) > 150) {
            return $this->jsonError('Enter a valid account holder name.');
        }

        if ($bank === '' || mb_strlen($bank) > 150) {
            return $this->jsonError('Enter a valid bank name.');
        }

        if (!preg_match('/^[0-9]{6,30}$/', $account)) {
            return $this->jsonError('Account number must contain 6 to 30 digits.');
        }

        if (!preg_match('/^[A-Z]{4}0[A-Z0-9]{6}$/', $ifsc)) {
            return $this->jsonError('Enter a valid IFSC code.');
        }

        if (!in_array($type, ['current', 'savings'], true)) {
            return $this->jsonError('Account type must be current or savings.');
        }

        if (mb_strlen($branch) > 150) {
            return $this->jsonError('Branch name is too long.');
        }

        $data = [
            'account_holder' => $holder,
            'bank_name' => $bank,
            'account_number' => $account,
            'ifsc_code' => $ifsc,
            'branch_name' => $branch,
            'account_type' => $type,
            'is_active' => 1,
            'updated_at' => date('Y-m-d H:i:s'),
        ];

        $db = db_connect();
        $id = (int) ($input['id'] ?? 0);

        if ($id > 0) {
            $exists = $db->table('payment_bank_accounts')
                ->where('id', $id)
                ->where('store_id', $context['store_id'])
                ->countAllResults();

            if (!$exists) {
                return $this->jsonError('Bank account not found.', 404);
            }

            $db->table('payment_bank_accounts')
                ->where('id', $id)
                ->where('store_id', $context['store_id'])
                ->update($data);
        } else {
            $data['store_id'] = $context['store_id'];
            $data['created_at'] = date('Y-m-d H:i:s');
            $db->table('payment_bank_accounts')->insert($data);
            $id = (int) $db->insertID();
        }

        return $this->jsonSuccess('Bank account saved successfully.', [
            'id' => $id,
        ]);
    }

    public function deleteBankAccount($id)
    {
        $context = $this->adminContext();

        if (!$context) {
            return $this->jsonError('Admin session is invalid.', 401);
        }

        $db = db_connect();

        $account = $db->table('payment_bank_accounts')
            ->where('id', (int) $id)
            ->where('store_id', $context['store_id'])
            ->get()
            ->getRowArray();

        if (!$account) {
            return $this->jsonError('Bank account not found.', 404);
        }

        $db->table('payment_bank_accounts')
            ->where('id', (int) $id)
            ->where('store_id', $context['store_id'])
            ->delete();

        return $this->jsonSuccess('Bank account deleted successfully.');
    }
}
