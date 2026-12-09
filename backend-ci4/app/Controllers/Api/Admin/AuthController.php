<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use CodeIgniter\HTTP\Exceptions\HTTPException;

class AuthController extends BaseController
{
    /**
     * GET /api/admin/csrf
     */
    public function csrf()
    {
        return $this->response->setJSON([
            'status' => 'success',
            'csrf' => [
                'name' => csrf_token(),
                'hash' => csrf_hash(),
            ],
        ]);
    }

    /**
     * POST /api/admin/login
     */
    public function login()
    {
        // Read JSON or standard form-data safely.
        $contentType = $this->request->getHeaderLine('Content-Type');
        $input = [];

        if (stripos($contentType, 'application/json') !== false) {
            try {
                $input = $this->request->getJSON(true) ?? [];
            } catch (HTTPException $e) {
                $input = [];
            }
        } else {
            $input = $this->request->getPost();
        }

        if (!is_array($input)) {
            $input = [];
        }

        $email = strtolower(trim((string) ($input['email'] ?? '')));
        $password = (string) ($input['password'] ?? '');

        if (
            !filter_var($email, FILTER_VALIDATE_EMAIL)
            || $password === ''
            || strlen($password) > 4096
        ) {
            return $this->response->setStatusCode(422)->setJSON([
                'status' => 'error',
                'message' => 'Please enter a valid email and password.',
            ]);
        }

        $db = db_connect();

        // Find active admin and verify associated role exists.
        $admin = $db->table('admin_users au')
            ->select('au.*')
            ->join(
                'roles r',
                'r.id = au.role_id AND r.store_id = au.store_id'
            )
            ->where('au.email', $email)
            ->where('au.status', 'active')
            ->where('au.deleted_at', null)
            ->get()
            ->getRowArray();

        $genericError = [
            'status' => 'error',
            'message' => 'Invalid email or password.',
        ];

        if (!$admin) {
            return $this->response
                ->setStatusCode(401)
                ->setJSON($genericError);
        }

        $now = time();

        // Check temporary account lock.
        if (!empty($admin['locked_until'])) {
            $lockedUntil = strtotime($admin['locked_until']);

            if ($lockedUntil !== false && $lockedUntil > $now) {
                return $this->response->setStatusCode(429)->setJSON([
                    'status' => 'error',
                    'message' => 'Too many failed attempts. Try again later.',
                ]);
            }

            // Reset expired lock.
            $db->table('admin_users')
                ->where('id', $admin['id'])
                ->update([
                    'failed_login_attempts' => 0,
                    'locked_until' => null,
                ]);

            $admin['failed_login_attempts'] = 0;
        }

        // Verify password hash.
        if (!password_verify($password, $admin['password_hash'])) {
            $attempts = (int) $admin['failed_login_attempts'] + 1;

            $update = [
                'failed_login_attempts' => $attempts,
                'updated_at' => date('Y-m-d H:i:s'),
            ];

            if ($attempts >= 5) {
                $update['locked_until'] = date(
                    'Y-m-d H:i:s',
                    $now + 900
                );
            }

            $db->table('admin_users')
                ->where('id', $admin['id'])
                ->update($update);

            if ($attempts >= 5) {
                return $this->response->setStatusCode(429)->setJSON([
                    'status' => 'error',
                    'message' => 'Too many failed attempts. Try again later.',
                ]);
            }

            return $this->response
                ->setStatusCode(401)
                ->setJSON($genericError);
        }

        // Upgrade hash if algorithm settings change.
        if (password_needs_rehash(
            $admin['password_hash'],
            PASSWORD_DEFAULT
        )) {
            $db->table('admin_users')
                ->where('id', $admin['id'])
                ->update([
                    'password_hash' => password_hash(
                        $password,
                        PASSWORD_DEFAULT
                    ),
                ]);
        }

        // Fetch role and ensure Store Admin accounts cannot sign into Master Admin.
        $role = $db->table('roles')
            ->select('slug, name')
            ->where('id', $admin['role_id'])
            ->where('store_id', $admin['store_id'])
            ->get()
            ->getRowArray();

        if (!$role) {
            return $this->response->setStatusCode(403)->setJSON([
                'status' => 'error',
                'message' => 'Admin role is not configured.',
            ]);
        }

        if ($role['slug'] === 'store-admin') {
            return $this->response
                ->setStatusCode(401)
                ->setJSON($genericError);
        }

        // Regenerate session ID after successful authentication.
        $session = session();
        $session->regenerate(true);

        $session->set('admin_auth', [
            'id' => (int) $admin['id'],
            'store_id' => (int) $admin['store_id'],
            'role_id' => (int) $admin['role_id'],
            'role_slug' => $role['slug'],
        ]);

        // Reset failed login attempts.
        $db->table('admin_users')
            ->where('id', $admin['id'])
            ->update([
                'failed_login_attempts' => 0,
                'locked_until' => null,
                'last_login_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Login successful.',
            'admin' => [
                'id' => (int) $admin['id'],
                'name' => $admin['name'],
                'email' => $admin['email'],
                'role' => $role['name'],
                'role_slug' => $role['slug'],
                'store_id' => (int) $admin['store_id'],
            ],
        ]);
    }

    /**
     * GET /api/admin/me
     */
    public function me()
    {
        $auth = session()->get('admin_auth');

        // Validate session before accessing its values.
        if (
            !is_array($auth)
            || empty($auth['id'])
            || empty($auth['store_id'])
        ) {
            return $this->response->setStatusCode(401)->setJSON([
                'status' => 'error',
                'message' => 'Admin session not found. Please login again.',
            ]);
        }

        $admin = db_connect()->table('admin_users au')
            ->select(
                'au.id, au.name, au.email, au.store_id, ' .
                'au.phone_country_code, au.phone_number, au.avatar, ' .
                'r.name AS role, r.slug AS role_slug'
            )
            ->join(
                'roles r',
                'r.id = au.role_id AND r.store_id = au.store_id'
            )
            ->where('au.id', $auth['id'])
            ->where('au.store_id', $auth['store_id'])
            ->where('au.status', 'active')
            ->where('au.deleted_at', null)
            ->get()
            ->getRowArray();

        if (!$admin) {
            session()->remove('admin_auth');

            return $this->response->setStatusCode(401)->setJSON([
                'status' => 'error',
                'message' => 'Admin session is invalid.',
            ]);
        }

        return $this->response->setJSON([
            'status' => 'success',
            'admin' => $admin,
        ]);
    }

    /**
     * POST /api/admin/logout
     */
    public function logout()
    {
        session()->destroy();

        return $this->response->setJSON([
            'status' => 'success',
            'message' => 'Logged out successfully.',
        ]);
    }
}
