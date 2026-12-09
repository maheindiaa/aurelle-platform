<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;
use App\Services\Admin\AuditLogService;
use App\Services\Admin\StoreRoleService;

class StoreAdminManagementController extends BaseController
{
    private function masterAdminContext(): ?array
    {
        $auth = session()->get('admin_auth');
        if (!is_array($auth) || empty($auth['id']) || empty($auth['store_id'])) {
            return null;
        }

        $admin = db_connect()->table('admin_users au')
            ->select('au.id, au.store_id, au.name, au.email, r.slug AS role_slug')
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->where('au.id', (int) $auth['id'])
            ->where('au.store_id', (int) $auth['store_id'])
            ->where('au.status', 'active')
            ->where('au.deleted_at', null)
            ->whereIn('r.slug', ['super-admin', 'admin'])
            ->get()
            ->getRowArray();

        return $admin ?: null;
    }

    private function jsonError(string $message, int $code = 400, array $extra = [])
    {
        return $this->response->setStatusCode($code)->setJSON(array_merge([
            'status'  => 'error',
            'message' => $message,
        ], $extra));
    }

    private function jsonSuccess(array $data = [], int $code = 200)
    {
        return $this->response->setStatusCode($code)->setJSON(array_merge([
            'status' => 'success',
        ], $data));
    }

    private function readInput(): array
    {
        $json = $this->request->getJSON(true);
        if (is_array($json)) {
            return $json;
        }
        $post = $this->request->getPost();
        return is_array($post) ? $post : [];
    }

    // ==========================================
    // STORES LIST & CREATION
    // ==========================================

    public function listStores()
    {
        if (!$this->masterAdminContext()) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $stores = db_connect()->table('stores')
            ->select('id, name, slug, tagline, email, phone, city, state, country, currency, status, created_at')
            ->where('deleted_at', null)
            ->orderBy('id', 'ASC')
            ->get()
            ->getResultArray();

        return $this->jsonSuccess([
            'total' => count($stores),
            'data'  => $stores,
        ]);
    }

    public function createStore()
    {
        $master = $this->masterAdminContext();
        if (!$master) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $data = $this->readInput();
        $name = trim((string) ($data['name'] ?? ''));
        $slug = strtolower(trim((string) ($data['slug'] ?? '')));
        $slug = trim((string) preg_replace('/[^a-z0-9-]+/', '-', $slug), '-');

        if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 150) {
            return $this->jsonError('Store name must be between 2 and 150 characters.', 422);
        }

        if ($slug === '' || mb_strlen($slug) < 2 || mb_strlen($slug) > 180) {
            return $this->jsonError('Store slug is required.', 422);
        }

        $db = db_connect();
        if ($db->table('stores')->where('slug', $slug)->countAllResults() > 0) {
            return $this->jsonError('A store with this slug already exists.', 409);
        }

        $now = date('Y-m-d H:i:s');
        $db->transBegin();

        try {
            $db->table('stores')->insert([
                'name'        => $name,
                'slug'        => $slug,
                'tagline'     => trim((string) ($data['tagline'] ?? 'TIMELESS BY DESIGN. ETERNAL BY NATURE.')),
                'email'       => !empty($data['email']) ? strtolower(trim((string) $data['email'])) : null,
                'phone'       => !empty($data['phone']) ? trim((string) $data['phone']) : null,
                'address'     => !empty($data['address']) ? trim((string) $data['address']) : null,
                'city'        => !empty($data['city']) ? trim((string) $data['city']) : null,
                'state'       => !empty($data['state']) ? trim((string) $data['state']) : null,
                'postal_code' => !empty($data['postal_code']) ? trim((string) $data['postal_code']) : null,
                'country'     => trim((string) ($data['country'] ?? 'India')),
                'currency'    => strtoupper(substr(trim((string) ($data['currency'] ?? 'INR')), 0, 3)),
                'timezone'    => trim((string) ($data['timezone'] ?? 'Asia/Kolkata')),
                'status'      => in_array(($data['status'] ?? 'active'), ['active', 'inactive'], true) ? ($data['status'] ?? 'active') : 'active',
                'created_at'  => $now,
                'updated_at'  => $now,
            ]);

            $storeId = (int) $db->insertID();
            StoreRoleService::ensureStoreAdminRole($storeId);

            $db->transCommit();

            AuditLogService::record(
                'store.created',
                (int) $master['id'],
                $storeId,
                $master['role_slug'],
                'store',
                $storeId,
                "Master Admin created store: {$name}",
                ['slug' => $slug],
                $this->request
            );

            return $this->jsonSuccess([
                'message' => 'Store created successfully.',
                'id'      => $storeId,
            ], 201);
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'Store creation failed: ' . $e->getMessage());
            return $this->jsonError('Unable to create store.', 500);
        }
    }

    // ==========================================
    // STORE ADMIN ACCOUNTS
    // ==========================================

    public function listStoreAdmins()
    {
        if (!$this->masterAdminContext()) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $rows = db_connect()->table('admin_users au')
            ->select(
                'au.id, au.store_id, au.role_id, au.user_id, au.name, au.email, ' .
                'au.phone_country_code, au.phone_number, au.status, au.must_change_password, ' .
                'au.failed_login_attempts, au.locked_until, au.last_login_at, au.created_at, au.updated_at, ' .
                's.name AS store_name, s.slug AS store_slug, s.city AS store_city, s.status AS store_status, ' .
                'r.name AS role_name, r.slug AS role_slug'
            )
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->join('stores s', 's.id = au.store_id')
            ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
            ->where('au.deleted_at', null)
            ->orderBy('au.id', 'DESC')
            ->get()
            ->getResultArray();

        return $this->jsonSuccess([
            'total' => count($rows),
            'data'  => $rows,
        ]);
    }

    public function createStoreAdmin()
    {
        $master = $this->masterAdminContext();
        if (!$master) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $data = $this->readInput();
        $storeId = (int) ($data['store_id'] ?? 0);
        $name = trim((string) ($data['name'] ?? ''));
        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $userId = strtoupper(trim((string) ($data['user_id'] ?? '')));
        $password = (string) ($data['password'] ?? '');
        $countryCode = trim((string) ($data['phone_country_code'] ?? '+91'));
        $phone = preg_replace('/\D/', '', (string) ($data['phone_number'] ?? ''));
        $status = trim((string) ($data['status'] ?? 'active'));

        if ($storeId <= 0) {
            return $this->jsonError('Please select a valid store assignment.', 422);
        }

        $db = db_connect();
        $store = $db->table('stores')
            ->where('id', $storeId)
            ->where('deleted_at', null)
            ->get()
            ->getRowArray();

        if (!$store) {
            return $this->jsonError('Assigned store not found.', 404);
        }

        if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 150) {
            return $this->jsonError('Name must be between 2 and 150 characters.', 422);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->jsonError('Please enter a valid email address.', 422);
        }

        if ($userId === '') {
            $userId = $this->generateUniqueUserId($store['slug']);
        } elseif (!preg_match('/^[A-Z0-9._-]{4,64}$/', $userId)) {
            return $this->jsonError('User ID must be 4-64 characters using A-Z, 0-9, ., _, or -.', 422);
        }

        if (strlen($password) < 10 || strlen($password) > 128) {
            return $this->jsonError('Initial password must be between 10 and 128 characters.', 422);
        }

        if (
            !preg_match('/[A-Z]/', $password)
            || !preg_match('/[a-z]/', $password)
            || !preg_match('/[0-9]/', $password)
        ) {
            return $this->jsonError('Initial password must include uppercase, lowercase, and numeric characters.', 422);
        }

        if (!in_array($status, ['active', 'inactive'], true)) {
            return $this->jsonError('Invalid status.', 422);
        }

        if ($db->table('admin_users')->where('user_id', $userId)->countAllResults() > 0) {
            return $this->jsonError('This User ID is already assigned.', 409);
        }

        if ($db->table('admin_users')->where('store_id', $storeId)->where('email', $email)->countAllResults() > 0) {
            return $this->jsonError('This email is already registered for the selected store.', 409);
        }

        $role = StoreRoleService::ensureStoreAdminRole($storeId);
        if (!$role) {
            return $this->jsonError('Unable to provision Store Admin role for this store.', 500);
        }

        $now = date('Y-m-d H:i:s');
        $db->table('admin_users')->insert([
            'store_id'             => $storeId,
            'role_id'              => (int) $role['id'],
            'user_id'              => $userId,
            'name'                 => $name,
            'email'                => $email,
            'phone_country_code'   => $countryCode !== '' ? $countryCode : '+91',
            'phone_number'         => $phone !== '' ? $phone : null,
            'password_hash'        => password_hash($password, PASSWORD_DEFAULT),
            'status'               => $status,
            'failed_login_attempts'=> 0,
            'must_change_password' => 1,
            'created_by'           => (int) $master['id'],
            'created_at'           => $now,
            'updated_at'           => $now,
        ]);

        $newId = (int) $db->insertID();

        AuditLogService::record(
            'store_admin.created',
            (int) $master['id'],
            $storeId,
            $master['role_slug'],
            'admin_user',
            $newId,
            "Master Admin created Store Admin {$userId} for {$store['name']}.",
            ['user_id' => $userId, 'store_id' => $storeId],
            $this->request
        );

        return $this->jsonSuccess([
            'message' => 'Store Admin account created successfully.',
            'admin'   => [
                'id'         => $newId,
                'user_id'    => $userId,
                'name'       => $name,
                'email'      => $email,
                'store_id'   => $storeId,
                'store_name' => $store['name'],
                'status'     => $status,
            ],
        ], 201);
    }

    public function updateStoreAdmin($id)
    {
        $master = $this->masterAdminContext();
        if (!$master) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $adminId = (int) $id;
        $db = db_connect();

        $existing = $db->table('admin_users au')
            ->select('au.*, r.slug AS role_slug')
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->where('au.id', $adminId)
            ->where('au.deleted_at', null)
            ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
            ->get()
            ->getRowArray();

        if (!$existing) {
            return $this->jsonError('Store Admin account not found.', 404);
        }

        $data = $this->readInput();
        $targetStoreId = !empty($data['store_id']) ? (int) $data['store_id'] : (int) $existing['store_id'];
        $name = trim((string) ($data['name'] ?? $existing['name']));
        $email = strtolower(trim((string) ($data['email'] ?? $existing['email'])));
        $status = trim((string) ($data['status'] ?? $existing['status']));
        $countryCode = trim((string) ($data['phone_country_code'] ?? ($existing['phone_country_code'] ?? '+91')));
        $phone = isset($data['phone_number'])
            ? preg_replace('/\D/', '', (string) $data['phone_number'])
            : ($existing['phone_number'] ?? '');

        if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 150) {
            return $this->jsonError('Name must be between 2 and 150 characters.', 422);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->jsonError('Please enter a valid email address.', 422);
        }

        if (!in_array($status, ['active', 'inactive', 'suspended'], true)) {
            return $this->jsonError('Invalid status value.', 422);
        }

        $store = $db->table('stores')->where('id', $targetStoreId)->where('deleted_at', null)->get()->getRowArray();
        if (!$store) {
            return $this->jsonError('Target store not found.', 404);
        }

        $dupEmail = $db->table('admin_users')
            ->where('store_id', $targetStoreId)
            ->where('email', $email)
            ->where('id !=', $adminId)
            ->countAllResults();

        if ($dupEmail > 0) {
            return $this->jsonError('Email already belongs to another user in the target store.', 409);
        }

        $role = StoreRoleService::ensureStoreAdminRole($targetStoreId);
        if (!$role) {
            return $this->jsonError('Unable to assign Store Admin role for target store.', 500);
        }

        $update = [
            'store_id'           => $targetStoreId,
            'role_id'            => (int) $role['id'],
            'name'               => $name,
            'email'              => $email,
            'phone_country_code' => $countryCode ?: '+91',
            'phone_number'       => $phone !== '' ? $phone : null,
            'status'             => $status,
            'updated_at'         => date('Y-m-d H:i:s'),
        ];

        $db->table('admin_users')->where('id', $adminId)->update($update);

        AuditLogService::record(
            'store_admin.updated',
            (int) $master['id'],
            $targetStoreId,
            $master['role_slug'],
            'admin_user',
            $adminId,
            "Master Admin updated Store Admin {$existing['user_id']}.",
            ['store_id' => $targetStoreId, 'status' => $status],
            $this->request
        );

        return $this->jsonSuccess([
            'message' => 'Store Admin updated successfully.',
        ]);
    }

    public function updateStoreAdminStatus($id)
    {
        $master = $this->masterAdminContext();
        if (!$master) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $adminId = (int) $id;
        $data = $this->readInput();
        $status = trim((string) ($data['status'] ?? ''));

        if (!in_array($status, ['active', 'inactive', 'suspended'], true)) {
            return $this->jsonError('Status must be active, inactive, or suspended.', 422);
        }

        $db = db_connect();
        $existing = $db->table('admin_users au')
            ->select('au.id, au.store_id, au.user_id, r.slug AS role_slug')
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->where('au.id', $adminId)
            ->where('au.deleted_at', null)
            ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
            ->get()
            ->getRowArray();

        if (!$existing) {
            return $this->jsonError('Store Admin account not found.', 404);
        }

        $db->table('admin_users')->where('id', $adminId)->update([
            'status'     => $status,
            'updated_at' => date('Y-m-d H:i:s'),
        ]);

        AuditLogService::record(
            'store_admin.status_updated',
            (int) $master['id'],
            (int) $existing['store_id'],
            $master['role_slug'],
            'admin_user',
            $adminId,
            "Master Admin changed Store Admin {$existing['user_id']} status to {$status}.",
            ['status' => $status],
            $this->request
        );

        return $this->jsonSuccess([
            'message' => 'Store Admin status updated.',
            'status_value' => $status,
        ]);
    }

    // ==========================================
    // RECOVERY REQUEST REVIEW
    // ==========================================

    public function listRecoveryRequests()
    {
        if (!$this->masterAdminContext()) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $status = trim((string) $this->request->getGet('status'));
        $type = trim((string) $this->request->getGet('request_type'));

        $builder = db_connect()->table('admin_recovery_requests rr')
            ->select(
                'rr.id, rr.request_reference, rr.request_type, rr.admin_user_id, rr.store_id, ' .
                'rr.submitted_user_id, rr.submitted_name, rr.submitted_contact, rr.submitted_store_name, ' .
                'rr.verification_note, rr.status, rr.reviewed_by, rr.reviewed_at, rr.review_notes, ' .
                'rr.reset_token_expires_at, rr.reset_token_used_at, rr.ip_address, rr.created_at, ' .
                'au.user_id AS matched_user_id, au.name AS matched_name, au.email AS matched_email, au.status AS matched_status, ' .
                's.name AS matched_store_name'
            )
            ->join('admin_users au', 'au.id = rr.admin_user_id', 'left')
            ->join('stores s', 's.id = rr.store_id', 'left');

        if (in_array($status, ['pending', 'approved', 'rejected', 'completed', 'expired'], true)) {
            $builder->where('rr.status', $status);
        }

        if (in_array($type, ['forgot_user_id', 'forgot_password'], true)) {
            $builder->where('rr.request_type', $type);
        }

        $rows = $builder->orderBy('rr.id', 'DESC')->get()->getResultArray();

        return $this->jsonSuccess([
            'total' => count($rows),
            'data'  => $rows,
        ]);
    }

    public function approveRecoveryRequest($id)
    {
        $master = $this->masterAdminContext();
        if (!$master) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $requestId = (int) $id;
        $data = $this->readInput();
        $reviewNotes = trim((string) ($data['review_notes'] ?? ''));
        $overrideAdminId = !empty($data['admin_user_id']) ? (int) $data['admin_user_id'] : null;

        $db = db_connect();
        $req = $db->table('admin_recovery_requests')->where('id', $requestId)->get()->getRowArray();

        if (!$req) {
            return $this->jsonError('Recovery request not found.', 404);
        }

        if ($req['status'] !== 'pending') {
            return $this->jsonError('Only pending recovery requests can be approved.', 422);
        }

        $targetAdminId = $overrideAdminId ?: (!empty($req['admin_user_id']) ? (int) $req['admin_user_id'] : 0);
        if ($targetAdminId <= 0) {
            return $this->jsonError('Please select the verified Store Admin account to approve this request.', 422);
        }

        $targetAdmin = $db->table('admin_users au')
            ->select('au.id, au.store_id, au.user_id, au.name, au.email, au.status, r.slug AS role_slug, s.name AS store_name')
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->join('stores s', 's.id = au.store_id')
            ->where('au.id', $targetAdminId)
            ->where('au.deleted_at', null)
            ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
            ->get()
            ->getRowArray();

        if (!$targetAdmin) {
            return $this->jsonError('Target Store Admin account not found or invalid.', 404);
        }

        // Generate a secure one-time token (valid 30 minutes).
        $oneTimeToken = strtoupper(bin2hex(random_bytes(10)));
        $expiresAt = date('Y-m-d H:i:s', time() + 1800);
        $now = date('Y-m-d H:i:s');

        $db->table('admin_recovery_requests')
            ->where('id', $requestId)
            ->update([
                'admin_user_id'          => (int) $targetAdmin['id'],
                'store_id'               => (int) $targetAdmin['store_id'],
                'status'                 => 'approved',
                'reviewed_by'            => (int) $master['id'],
                'reviewed_at'            => $now,
                'review_notes'           => $reviewNotes !== '' ? $reviewNotes : null,
                'reset_token_hash'       => password_hash($oneTimeToken, PASSWORD_DEFAULT),
                'reset_token_expires_at' => $expiresAt,
                'reset_token_used_at'    => null,
                'updated_at'             => $now,
            ]);

        AuditLogService::record(
            'recovery.approved',
            (int) $master['id'],
            (int) $targetAdmin['store_id'],
            $master['role_slug'],
            'admin_recovery_request',
            $requestId,
            "Master Admin approved {$req['request_type']} request {$req['request_reference']}.",
            ['target_user_id' => $targetAdmin['user_id']],
            $this->request
        );

        return $this->jsonSuccess([
            'message'           => 'Recovery request approved. Deliver the one-time verification token securely to the verified Store Admin.',
            'request_reference' => $req['request_reference'],
            'request_type'      => $req['request_type'],
            'one_time_token'    => $oneTimeToken,
            'expires_at'        => $expiresAt,
            'verified_user_id'  => $req['request_type'] === 'forgot_user_id' ? $targetAdmin['user_id'] : null,
        ]);
    }

    public function rejectRecoveryRequest($id)
    {
        $master = $this->masterAdminContext();
        if (!$master) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $requestId = (int) $id;
        $data = $this->readInput();
        $reviewNotes = trim((string) ($data['review_notes'] ?? ''));

        $db = db_connect();
        $req = $db->table('admin_recovery_requests')->where('id', $requestId)->get()->getRowArray();

        if (!$req) {
            return $this->jsonError('Recovery request not found.', 404);
        }

        if ($req['status'] !== 'pending') {
            return $this->jsonError('Only pending recovery requests can be rejected.', 422);
        }

        $now = date('Y-m-d H:i:s');
        $db->table('admin_recovery_requests')
            ->where('id', $requestId)
            ->update([
                'status'       => 'rejected',
                'reviewed_by'  => (int) $master['id'],
                'reviewed_at'  => $now,
                'review_notes' => $reviewNotes !== '' ? $reviewNotes : null,
                'updated_at'   => $now,
            ]);

        AuditLogService::record(
            'recovery.rejected',
            (int) $master['id'],
            $req['store_id'] ? (int) $req['store_id'] : null,
            $master['role_slug'],
            'admin_recovery_request',
            $requestId,
            "Master Admin rejected {$req['request_type']} request {$req['request_reference']}.",
            [],
            $this->request
        );

        return $this->jsonSuccess([
            'message' => 'Recovery request rejected.',
        ]);
    }

    // ==========================================
    // AUDIT LOGS
    // ==========================================

    public function auditLogs()
    {
        if (!$this->masterAdminContext()) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) ($this->request->getGet('store_id') ?? 0);
        $limit = min(150, max(10, (int) ($this->request->getGet('limit') ?? 50)));

        $builder = db_connect()->table('admin_audit_logs l')
            ->select('l.id, l.admin_user_id, l.store_id, l.actor_role, l.action, l.entity_type, l.entity_id, l.description, l.ip_address, l.created_at, au.name AS actor_name, au.user_id AS actor_user_id, s.name AS store_name')
            ->join('admin_users au', 'au.id = l.admin_user_id', 'left')
            ->join('stores s', 's.id = l.store_id', 'left');

        if ($storeId > 0) {
            $builder->where('l.store_id', $storeId);
        }

        $logs = $builder->orderBy('l.id', 'DESC')->limit($limit)->get()->getResultArray();

        return $this->jsonSuccess([
            'total' => count($logs),
            'data'  => $logs,
        ]);
    }

    private function generateUniqueUserId(string $storeSlug): string
    {
        $prefix = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', substr($storeSlug, 0, 4)) ?: 'STR');
        $db = db_connect();

        for ($i = 0; $i < 10; $i++) {
            $candidate = 'ELV-' . $prefix . '-' . strtoupper(bin2hex(random_bytes(2)));
            if ($db->table('admin_users')->where('user_id', $candidate)->countAllResults() === 0) {
                return $candidate;
            }
        }

        return 'ELV-' . $prefix . '-' . time();
    }
}
