<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Services\Admin\AuditLogService;
use App\Services\Admin\StoreRoleService;

class AuthController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/csrf
     */
    public function csrf()
    {
        return $this->jsonSuccess([
            'csrf' => [
                'name' => csrf_token(),
                'hash' => csrf_hash(),
            ],
        ]);
    }

    /**
     * POST /api/store-admin/login
     * Authenticates Store Admin strictly via User ID + Password.
     */
    public function login()
    {
        if (!$this->enforceRateLimit('store_admin_login', 15, 60)) {
            return $this->jsonError('Too many login attempts. Please wait a minute and try again.', 429);
        }

        $input = $this->readInput();
        $userId = strtoupper(trim((string) ($input['user_id'] ?? '')));
        $password = (string) ($input['password'] ?? '');

        if (
            !preg_match('/^[A-Z0-9._-]{3,64}$/', $userId)
            || $password === ''
            || strlen($password) > 4096
        ) {
            return $this->jsonError('Please enter a valid User ID and password.', 422);
        }

        $genericError = 'Invalid User ID or password.';
        $db = db_connect();

        // Lookup by user_id across store-admin accounts.
        $admin = $db->table('admin_users au')
            ->select(
                'au.*, r.slug AS role_slug, r.name AS role_name, r.permissions, ' .
                's.name AS store_name, s.slug AS store_slug, s.city AS store_city, ' .
                's.state AS store_state, s.country AS store_country, s.currency AS store_currency, ' .
                's.status AS store_status, s.deleted_at AS store_deleted_at'
            )
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id', 'left')
            ->join('stores s', 's.id = au.store_id', 'left')
            ->where('au.user_id', $userId)
            ->where('au.deleted_at', null)
            ->get()
            ->getRowArray();

        // Reject unknown User IDs or non-store-admin roles (never allow Master Admin login here).
        if (!$admin || ($admin['role_slug'] ?? '') !== StoreRoleService::STORE_ADMIN_SLUG) {
            AuditLogService::record(
                'store_admin.login_failed',
                null,
                null,
                StoreRoleService::STORE_ADMIN_SLUG,
                'admin_user',
                null,
                'Failed Store Admin login attempt.',
                ['reason' => 'unknown_or_wrong_role', 'submitted_user_id' => $userId],
                $this->request
            );

            return $this->jsonError($genericError, 401);
        }

        $now = time();

        if (!empty($admin['locked_until'])) {
            $lockedUntil = strtotime((string) $admin['locked_until']);
            if ($lockedUntil !== false && $lockedUntil > $now) {
                return $this->jsonError('Too many failed attempts. Please try again later.', 429);
            }

            $db->table('admin_users')
                ->where('id', $admin['id'])
                ->update([
                    'failed_login_attempts' => 0,
                    'locked_until'          => null,
                ]);
            $admin['failed_login_attempts'] = 0;
        }

        if (!password_verify($password, (string) $admin['password_hash'])) {
            $attempts = (int) $admin['failed_login_attempts'] + 1;
            $update = [
                'failed_login_attempts' => $attempts,
                'updated_at'            => date('Y-m-d H:i:s'),
            ];

            if ($attempts >= 5) {
                $update['locked_until'] = date('Y-m-d H:i:s', $now + 900);
            }

            $db->table('admin_users')
                ->where('id', $admin['id'])
                ->update($update);

            AuditLogService::record(
                'store_admin.login_failed',
                (int) $admin['id'],
                (int) $admin['store_id'],
                StoreRoleService::STORE_ADMIN_SLUG,
                'admin_user',
                (int) $admin['id'],
                'Invalid password entered for Store Admin.',
                ['attempts' => $attempts],
                $this->request
            );

            if ($attempts >= 5) {
                return $this->jsonError('Too many failed attempts. Account temporarily locked for 15 minutes.', 429);
            }

            return $this->jsonError($genericError, 401);
        }

        // Verify account status and assigned store status AFTER verifying password to avoid user enumeration.
        if (($admin['status'] ?? '') !== 'active') {
            AuditLogService::record(
                'store_admin.login_blocked',
                (int) $admin['id'],
                (int) $admin['store_id'],
                StoreRoleService::STORE_ADMIN_SLUG,
                'admin_user',
                (int) $admin['id'],
                'Inactive Store Admin attempted login.',
                ['account_status' => $admin['status'] ?? 'unknown'],
                $this->request
            );

            return $this->jsonError('Your Store Admin account is inactive or suspended. Contact Master Admin.', 403);
        }

        if (
            empty($admin['store_id'])
            || ($admin['store_status'] ?? '') !== 'active'
            || !empty($admin['store_deleted_at'])
        ) {
            return $this->jsonError('Your assigned store is currently inactive or unavailable. Contact Master Admin.', 403);
        }

        if (password_needs_rehash((string) $admin['password_hash'], PASSWORD_DEFAULT)) {
            $db->table('admin_users')
                ->where('id', $admin['id'])
                ->update([
                    'password_hash' => password_hash($password, PASSWORD_DEFAULT),
                ]);
        }

        // Regenerate session ID on authentication and store isolated Store Admin session payload.
        $session = session();
        $session->regenerate(true);

        $session->set('store_admin_auth', [
            'id'        => (int) $admin['id'],
            'store_id'  => (int) $admin['store_id'],
            'role_id'   => (int) $admin['role_id'],
            'role_slug' => StoreRoleService::STORE_ADMIN_SLUG,
            'user_id'   => $admin['user_id'],
        ]);

        $db->table('admin_users')
            ->where('id', $admin['id'])
            ->update([
                'failed_login_attempts' => 0,
                'locked_until'          => null,
                'last_login_at'         => date('Y-m-d H:i:s'),
                'updated_at'            => date('Y-m-d H:i:s'),
            ]);

        AuditLogService::record(
            'store_admin.login',
            (int) $admin['id'],
            (int) $admin['store_id'],
            StoreRoleService::STORE_ADMIN_SLUG,
            'admin_user',
            (int) $admin['id'],
            'Store Admin signed in successfully.',
            ['user_id' => $admin['user_id']],
            $this->request
        );

        $permissions = json_decode((string) ($admin['permissions'] ?? '[]'), true) ?: [];

        return $this->jsonSuccess([
            'message' => 'Login successful.',
            'admin'   => [
                'id'                   => (int) $admin['id'],
                'user_id'              => $admin['user_id'],
                'name'                 => $admin['name'],
                'email'                => $admin['email'],
                'phone_country_code'   => $admin['phone_country_code'],
                'phone_number'         => $admin['phone_number'],
                'role'                 => $admin['role_name'],
                'role_slug'            => $admin['role_slug'],
                'store_id'             => (int) $admin['store_id'],
                'must_change_password' => (bool) ($admin['must_change_password'] ?? false),
                'permissions'          => $permissions,
            ],
            'store' => [
                'id'       => (int) $admin['store_id'],
                'name'     => $admin['store_name'],
                'slug'     => $admin['store_slug'],
                'city'     => $admin['store_city'],
                'state'    => $admin['store_state'],
                'country'  => $admin['store_country'],
                'currency' => $admin['store_currency'],
            ],
        ]);
    }

    /**
     * GET /api/store-admin/me
     */
    public function me()
    {
        $ctx = $this->storeAdminContext();

        if (!$ctx) {
            return $this->jsonError('Store Admin session not found.', 401);
        }

        return $this->jsonSuccess([
            'admin' => [
                'id'                   => (int) $ctx['id'],
                'user_id'              => $ctx['user_id'],
                'name'                 => $ctx['name'],
                'email'                => $ctx['email'],
                'phone_country_code'   => $ctx['phone_country_code'],
                'phone_number'         => $ctx['phone_number'],
                'avatar'               => $ctx['avatar'],
                'status'               => $ctx['status'],
                'role'                 => $ctx['role_name'],
                'role_slug'            => $ctx['role_slug'],
                'store_id'             => (int) $ctx['store_id'],
                'must_change_password' => (bool) ($ctx['must_change_password'] ?? false),
                'last_login_at'        => $ctx['last_login_at'],
                'password_changed_at'  => $ctx['password_changed_at'],
                'permissions'          => $ctx['permissions_list'],
            ],
            'store' => [
                'id'       => (int) $ctx['store_id'],
                'name'     => $ctx['store_name'],
                'slug'     => $ctx['store_slug'],
                'city'     => $ctx['store_city'],
                'state'    => $ctx['store_state'],
                'country'  => $ctx['store_country'],
                'currency' => $ctx['store_currency'],
                'email'    => $ctx['store_email'],
                'phone'    => $ctx['store_phone'],
                'status'   => $ctx['store_status'],
            ],
        ]);
    }

    /**
     * POST /api/store-admin/logout
     */
    public function logout()
    {
        $ctx = $this->storeAdminContext();

        if ($ctx) {
            AuditLogService::record(
                'store_admin.logout',
                (int) $ctx['id'],
                (int) $ctx['store_id'],
                StoreRoleService::STORE_ADMIN_SLUG,
                'admin_user',
                (int) $ctx['id'],
                'Store Admin signed out.',
                [],
                $this->request
            );
        }

        $session = session();
        $session->remove('store_admin_auth');

        if (empty($session->get('admin_auth'))) {
            $session->destroy();
        } else {
            $session->regenerate(true);
        }

        return $this->jsonSuccess([
            'message' => 'Logged out successfully.',
        ]);
    }

    /**
     * POST /api/store-admin/profile/update
     */
    public function updateProfile()
    {
        $ctx = $this->storeAdminContext();
        if (!$ctx) {
            return $this->jsonError('Unauthenticated.', 401);
        }

        $input = $this->readInput();
        $name = trim((string) ($input['name'] ?? ''));
        $countryCode = trim((string) ($input['phone_country_code'] ?? '+91'));
        $phone = preg_replace('/\D/', '', (string) ($input['phone_number'] ?? ''));

        if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 100) {
            return $this->jsonError('Name must be between 2 and 100 characters.', 422);
        }

        if (!preg_match('/^\+[1-9][0-9]{0,3}$/', $countryCode)) {
            return $this->jsonError('Please enter a valid country code.', 422);
        }

        if ($phone !== '' && !preg_match('/^[0-9]{7,15}$/', $phone)) {
            return $this->jsonError('Please enter a valid phone number.', 422);
        }

        db_connect()->table('admin_users')
            ->where('id', (int) $ctx['id'])
            ->where('store_id', (int) $ctx['store_id'])
            ->update([
                'name'               => $name,
                'phone_country_code' => $countryCode,
                'phone_number'       => $phone !== '' ? $phone : null,
                'updated_at'         => date('Y-m-d H:i:s'),
            ]);

        AuditLogService::record(
            'store_admin.profile_updated',
            (int) $ctx['id'],
            (int) $ctx['store_id'],
            StoreRoleService::STORE_ADMIN_SLUG,
            'admin_user',
            (int) $ctx['id'],
            'Store Admin updated profile details.',
            [],
            $this->request
        );

        return $this->jsonSuccess([
            'message' => 'Profile updated successfully.',
        ]);
    }

    /**
     * POST /api/store-admin/change-password
     */
    public function changePassword()
    {
        $ctx = $this->storeAdminContext();
        if (!$ctx) {
            return $this->jsonError('Unauthenticated.', 401);
        }

        $input = $this->readInput();
        $currentPassword = (string) ($input['current_password'] ?? '');
        $newPassword = (string) ($input['new_password'] ?? '');
        $confirmPassword = (string) ($input['confirm_password'] ?? '');

        if ($currentPassword === '' || $newPassword === '') {
            return $this->jsonError('Current and new passwords are required.', 422);
        }

        if (strlen($newPassword) < 10 || strlen($newPassword) > 128) {
            return $this->jsonError('New password must be between 10 and 128 characters.', 422);
        }

        if (
            !preg_match('/[A-Z]/', $newPassword)
            || !preg_match('/[a-z]/', $newPassword)
            || !preg_match('/[0-9]/', $newPassword)
        ) {
            return $this->jsonError('New password must include uppercase, lowercase, and numeric characters.', 422);
        }

        if (!hash_equals($newPassword, $confirmPassword)) {
            return $this->jsonError('New password and confirmation do not match.', 422);
        }

        $db = db_connect();
        $adminRow = $db->table('admin_users')
            ->select('id, password_hash')
            ->where('id', (int) $ctx['id'])
            ->where('store_id', (int) $ctx['store_id'])
            ->get()
            ->getRowArray();

        if (!$adminRow || !password_verify($currentPassword, (string) $adminRow['password_hash'])) {
            return $this->jsonError('Current password is incorrect.', 422);
        }

        if (password_verify($newPassword, (string) $adminRow['password_hash'])) {
            return $this->jsonError('New password must differ from your current password.', 422);
        }

        $now = date('Y-m-d H:i:s');
        $db->table('admin_users')
            ->where('id', (int) $ctx['id'])
            ->where('store_id', (int) $ctx['store_id'])
            ->update([
                'password_hash'        => password_hash($newPassword, PASSWORD_DEFAULT),
                'password_changed_at'  => $now,
                'must_change_password' => 0,
                'updated_at'           => $now,
            ]);

        session()->regenerate(true);

        AuditLogService::record(
            'store_admin.password_changed',
            (int) $ctx['id'],
            (int) $ctx['store_id'],
            StoreRoleService::STORE_ADMIN_SLUG,
            'admin_user',
            (int) $ctx['id'],
            'Store Admin changed account password.',
            [],
            $this->request
        );

        return $this->jsonSuccess([
            'message' => 'Password updated successfully.',
        ]);
    }

    /**
     * GET /api/store-admin/activity
     */
    public function activity()
    {
        $ctx = $this->storeAdminContext();
        if (!$ctx) {
            return $this->jsonError('Unauthenticated.', 401);
        }

        $limit = min(100, max(10, (int) ($this->request->getGet('limit') ?? 40)));

        $logs = db_connect()->table('admin_audit_logs')
            ->select('id, action, entity_type, entity_id, description, ip_address, created_at')
            ->where('store_id', (int) $ctx['store_id'])
            ->where('admin_user_id', (int) $ctx['id'])
            ->orderBy('id', 'DESC')
            ->limit($limit)
            ->get()
            ->getResultArray();

        return $this->jsonSuccess([
            'data' => $logs,
        ]);
    }
}
