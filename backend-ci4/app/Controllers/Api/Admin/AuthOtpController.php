<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Services\Admin\AdminOtpService;

class AuthOtpController extends BaseController
{
    private AdminOtpService $otpService;

    public function __construct()
    {
        $this->otpService = new AdminOtpService();
    }

    private function payload(): array
    {
        return $this->request->getJSON(true) ?? $this->request->getPost();
    }

    private function findAdmin(string $email): ?array
    {
        $db = db_connect();

        return $db->table('admin_users')
            ->select('admin_users.*, roles.slug AS role_slug')
            ->join(
                'roles',
                'roles.id = admin_users.role_id AND roles.store_id = admin_users.store_id',
                'left'
            )
            ->where('admin_users.email', strtolower(trim($email)))
            ->where('admin_users.status', 'active')
            ->where('admin_users.deleted_at', null)
            ->get()
            ->getRowArray() ?: null;
    }

    private function createAdminSession(array $admin): void
    {
        $session = session();
        $session->regenerate(true);

        $session->set('admin_auth', [
            'id'        => (int) $admin['id'],
            'store_id'  => (int) $admin['store_id'],
            'role_id'   => (int) $admin['role_id'],
            'role_slug' => $admin['role_slug'] ?? '',
        ]);
    }

    // SEND LOGIN OTP
    public function sendLoginOtp()
    {
        $data = $this->payload();
        $email = strtolower(trim($data['email'] ?? ''));

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Enter a valid email address.',
            ]);
        }

        $admin = $this->findAdmin($email);

        // Avoid revealing whether an admin email exists.
        if (!$admin) {
            return $this->response->setJSON([
                'success' => true,
                'message' => 'If the account exists, an OTP will be sent.',
            ]);
        }

        $result = $this->otpService->sendOtp(
            (int) $admin['id'],
            $email,
            'login'
        );

        return $this->response->setJSON([
            'success' => $result['success'],
            'message' => $result['success']
                ? $result['message']
                : 'Unable to process OTP request.',
        ]);
    }

    // VERIFY LOGIN OTP
    public function verifyLoginOtp()
    {
        $data = $this->payload();

        $email = strtolower(trim($data['email'] ?? ''));
        $otp = trim($data['otp'] ?? '');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Invalid email address.',
            ]);
        }

        $result = $this->otpService->verifyOtp(
            $email,
            $otp,
            'login'
        );

        if (!$result['success']) {
            return $this->response->setStatusCode(401)->setJSON($result);
        }

        $admin = $this->findAdmin($email);

        if (!$admin || (int) $admin['id'] !== $result['admin_id']) {
            return $this->response->setStatusCode(401)->setJSON([
                'success' => false,
                'message' => 'Admin account is unavailable.',
            ]);
        }

        $this->createAdminSession($admin);

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Login successful.',
            'admin' => [
                'id' => (int) $admin['id'],
                'name' => $admin['name'] ?? '',
                'email' => $admin['email'],
                'role' => $admin['role_slug'] ?? '',
            ],
        ]);
    }

    // FORGOT PASSWORD
    public function forgotPassword()
    {
        $data = $this->payload();
        $email = strtolower(trim($data['email'] ?? ''));

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Enter a valid email address.',
            ]);
        }

        $admin = $this->findAdmin($email);

        if ($admin) {
            $this->otpService->sendOtp(
                (int) $admin['id'],
                $email,
                'password_reset'
            );
        }

        return $this->response->setJSON([
            'success' => true,
            'message' => 'If the account exists, a password reset OTP will be sent.',
        ]);
    }

    // RESET PASSWORD
    public function resetPassword()
    {
        $data = $this->payload();

        $email = strtolower(trim($data['email'] ?? ''));
        $otp = trim($data['otp'] ?? '');
        $password = $data['password'] ?? '';

        if (
            !filter_var($email, FILTER_VALIDATE_EMAIL) ||
            !is_string($password) ||
            strlen($password) < 12
        ) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Valid email and a password of at least 12 characters are required.',
            ]);
        }

        $result = $this->otpService->verifyOtp(
            $email,
            $otp,
            'password_reset'
        );

        if (!$result['success']) {
            return $this->response->setStatusCode(400)->setJSON($result);
        }

        $admin = $this->findAdmin($email);

        if (!$admin || (int) $admin['id'] !== $result['admin_id']) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Admin account not found.',
            ]);
        }

        $updated = db_connect()->table('admin_users')
            ->where('id', $admin['id'])
            ->update([
                'password' => password_hash($password, PASSWORD_DEFAULT),
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

        if (!$updated) {
            return $this->response->setStatusCode(500)->setJSON([
                'success' => false,
                'message' => 'Unable to update password.',
            ]);
        }

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Password reset successful. Please login again.',
        ]);
    }
}
