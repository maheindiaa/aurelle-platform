<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Models\Admin\AdminRecoveryRequestModel;
use App\Services\Admin\AuditLogService;
use App\Services\Admin\StoreRoleService;

class RecoveryController extends BaseStoreAdminController
{
    /**
     * POST /api/store-admin/forgot-user-id
     * Creates a Master-Admin-reviewed User ID recovery request without disclosing account existence.
     */
    public function forgotUserId()
    {
        if (!$this->enforceRateLimit('store_admin_forgot_uid', 6, 900)) {
            return $this->jsonError('Too many recovery requests. Please try again later.', 429);
        }

        $input = $this->readInput();
        $name = trim((string) ($input['name'] ?? ''));
        $contact = trim((string) ($input['contact'] ?? ''));
        $storeName = trim((string) ($input['store_name'] ?? ''));
        $note = trim((string) ($input['verification_note'] ?? ''));

        if (mb_strlen($name) < 2 || mb_strlen($name) > 150) {
            return $this->jsonError('Please provide your registered full name.', 422);
        }

        if (mb_strlen($contact) < 5 || mb_strlen($contact) > 190) {
            return $this->jsonError('Please provide your registered email or phone number.', 422);
        }

        if (mb_strlen($storeName) < 2 || mb_strlen($storeName) > 150) {
            return $this->jsonError('Please enter your assigned store or boutique name.', 422);
        }

        if (mb_strlen($note) > 1000) {
            return $this->jsonError('Verification note cannot exceed 1000 characters.', 422);
        }

        // Best-effort silent internal match for Master Admin queue (never leaked in response).
        $matched = $this->findPotentialStoreAdmin(null, $contact, $storeName);
        $reference = 'REC-UID-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));

        $id = (new AdminRecoveryRequestModel())->insert([
            'request_reference'    => $reference,
            'request_type'         => 'forgot_user_id',
            'admin_user_id'        => $matched ? (int) $matched['id'] : null,
            'store_id'             => $matched ? (int) $matched['store_id'] : null,
            'submitted_user_id'    => null,
            'submitted_name'       => $name,
            'submitted_contact'    => $contact,
            'submitted_store_name' => $storeName,
            'verification_note'    => $note !== '' ? $note : null,
            'status'               => 'pending',
            'ip_address'           => $this->request->getIPAddress(),
            'user_agent'           => substr((string) $this->request->getUserAgent()->getAgentString(), 0, 255),
        ], true);

        AuditLogService::record(
            'recovery.forgot_user_id_requested',
            $matched ? (int) $matched['id'] : null,
            $matched ? (int) $matched['store_id'] : null,
            'anonymous',
            'admin_recovery_request',
            $id ? (int) $id : null,
            'Store Admin User ID recovery request submitted.',
            ['reference' => $reference],
            $this->request
        );

        return $this->jsonSuccess([
            'message'           => 'Your User ID recovery request has been submitted for Master Admin review.',
            'request_reference' => $reference,
        ], 201);
    }

    /**
     * POST /api/store-admin/forgot-password
     * Creates a Master-Admin-reviewed password recovery request without disclosing account existence.
     */
    public function forgotPassword()
    {
        if (!$this->enforceRateLimit('store_admin_forgot_pwd', 6, 900)) {
            return $this->jsonError('Too many recovery requests. Please try again later.', 429);
        }

        $input = $this->readInput();
        $userId = strtoupper(trim((string) ($input['user_id'] ?? '')));
        $name = trim((string) ($input['name'] ?? ''));
        $contact = trim((string) ($input['contact'] ?? ''));
        $storeName = trim((string) ($input['store_name'] ?? ''));
        $note = trim((string) ($input['verification_note'] ?? ''));

        if (!preg_match('/^[A-Z0-9._-]{3,64}$/', $userId)) {
            return $this->jsonError('Please enter a valid User ID.', 422);
        }

        if (mb_strlen($name) < 2 || mb_strlen($name) > 150) {
            return $this->jsonError('Please provide your registered full name.', 422);
        }

        if (mb_strlen($contact) < 5 || mb_strlen($contact) > 190) {
            return $this->jsonError('Please provide your registered email or phone number.', 422);
        }

        if (mb_strlen($note) > 1000) {
            return $this->jsonError('Verification note cannot exceed 1000 characters.', 422);
        }

        $matched = $this->findPotentialStoreAdmin($userId, $contact, $storeName);
        $reference = 'REC-PWD-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));

        $id = (new AdminRecoveryRequestModel())->insert([
            'request_reference'    => $reference,
            'request_type'         => 'forgot_password',
            'admin_user_id'        => $matched ? (int) $matched['id'] : null,
            'store_id'             => $matched ? (int) $matched['store_id'] : null,
            'submitted_user_id'    => $userId,
            'submitted_name'       => $name,
            'submitted_contact'    => $contact,
            'submitted_store_name' => $storeName !== '' ? $storeName : null,
            'verification_note'    => $note !== '' ? $note : null,
            'status'               => 'pending',
            'ip_address'           => $this->request->getIPAddress(),
            'user_agent'           => substr((string) $this->request->getUserAgent()->getAgentString(), 0, 255),
        ], true);

        AuditLogService::record(
            'recovery.forgot_password_requested',
            $matched ? (int) $matched['id'] : null,
            $matched ? (int) $matched['store_id'] : null,
            'anonymous',
            'admin_recovery_request',
            $id ? (int) $id : null,
            'Store Admin password reset request submitted.',
            ['reference' => $reference],
            $this->request
        );

        return $this->jsonSuccess([
            'message'           => 'Your password recovery request has been forwarded to the Master Admin for identity verification.',
            'request_reference' => $reference,
        ], 201);
    }

    /**
     * POST /api/store-admin/claim-user-id
     * Discloses User ID ONLY with a Master-Admin-approved one-time verification token.
     */
    public function claimUserId()
    {
        if (!$this->enforceRateLimit('store_admin_claim_uid', 10, 900)) {
            return $this->jsonError('Too many attempts. Please wait before trying again.', 429);
        }

        $input = $this->readInput();
        $reference = strtoupper(trim((string) ($input['request_reference'] ?? '')));
        $claimToken = trim((string) ($input['claim_token'] ?? ''));

        if ($reference === '' || $claimToken === '') {
            return $this->jsonError('Request reference and verification token are required.', 422);
        }

        $db = db_connect();
        $db->transBegin();

        try {
            $req = $db->query(
                'SELECT * FROM admin_recovery_requests WHERE request_reference = ? LIMIT 1 FOR UPDATE',
                [$reference]
            )->getRowArray();

            if (
                !$req
                || $req['request_type'] !== 'forgot_user_id'
                || $req['status'] !== 'approved'
                || !empty($req['reset_token_used_at'])
                || empty($req['reset_token_hash'])
                || empty($req['admin_user_id'])
            ) {
                $db->transRollback();
                return $this->jsonError('Invalid or unapproved recovery request.', 400);
            }

            $expiresAt = strtotime((string) $req['reset_token_expires_at']);
            if ($expiresAt === false || $expiresAt <= time()) {
                $db->table('admin_recovery_requests')
                    ->where('id', $req['id'])
                    ->update(['status' => 'expired', 'updated_at' => date('Y-m-d H:i:s')]);
                $db->transCommit();
                return $this->jsonError('This verification token has expired. Please submit a new request.', 400);
            }

            if (!password_verify($claimToken, (string) $req['reset_token_hash'])) {
                $db->transRollback();
                return $this->jsonError('Invalid verification token.', 400);
            }

            $admin = $db->table('admin_users au')
                ->select('au.id, au.store_id, au.user_id, au.status, r.slug AS role_slug, s.name AS store_name')
                ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
                ->join('stores s', 's.id = au.store_id')
                ->where('au.id', (int) $req['admin_user_id'])
                ->where('au.deleted_at', null)
                ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
                ->get()
                ->getRowArray();

            if (!$admin || empty($admin['user_id'])) {
                $db->transRollback();
                return $this->jsonError('Associated Store Admin account is unavailable.', 404);
            }

            $now = date('Y-m-d H:i:s');
            $db->table('admin_recovery_requests')
                ->where('id', $req['id'])
                ->update([
                    'status'              => 'completed',
                    'reset_token_used_at' => $now,
                    'updated_at'          => $now,
                ]);

            $db->transCommit();

            AuditLogService::record(
                'recovery.user_id_claimed',
                (int) $admin['id'],
                (int) $admin['store_id'],
                StoreRoleService::STORE_ADMIN_SLUG,
                'admin_recovery_request',
                (int) $req['id'],
                'Store Admin retrieved User ID using one-time verification token.',
                ['reference' => $reference],
                $this->request
            );

            return $this->jsonSuccess([
                'message'    => 'Your User ID has been verified.',
                'user_id'    => $admin['user_id'],
                'store_name' => $admin['store_name'],
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'Claim User ID failed: ' . $e->getMessage());
            return $this->jsonError('Unable to process User ID retrieval.', 500);
        }
    }

    /**
     * POST /api/store-admin/reset-password
     * Resets password using a Master-Admin-approved one-time time-limited token.
     */
    public function resetPassword()
    {
        if (!$this->enforceRateLimit('store_admin_reset_pwd', 10, 900)) {
            return $this->jsonError('Too many reset attempts. Please try again later.', 429);
        }

        $input = $this->readInput();
        $reference = strtoupper(trim((string) ($input['request_reference'] ?? '')));
        $resetToken = trim((string) ($input['reset_token'] ?? ''));
        $newPassword = (string) ($input['new_password'] ?? '');
        $confirmPassword = (string) ($input['confirm_password'] ?? '');

        if ($reference === '' || $resetToken === '') {
            return $this->jsonError('Request reference and reset token are required.', 422);
        }

        if (strlen($newPassword) < 10 || strlen($newPassword) > 128) {
            return $this->jsonError('Password must be between 10 and 128 characters.', 422);
        }

        if (
            !preg_match('/[A-Z]/', $newPassword)
            || !preg_match('/[a-z]/', $newPassword)
            || !preg_match('/[0-9]/', $newPassword)
        ) {
            return $this->jsonError('Password must include uppercase, lowercase, and numeric characters.', 422);
        }

        if (!hash_equals($newPassword, $confirmPassword)) {
            return $this->jsonError('Passwords do not match.', 422);
        }

        $db = db_connect();
        $db->transBegin();

        try {
            $req = $db->query(
                'SELECT * FROM admin_recovery_requests WHERE request_reference = ? LIMIT 1 FOR UPDATE',
                [$reference]
            )->getRowArray();

            if (
                !$req
                || $req['request_type'] !== 'forgot_password'
                || $req['status'] !== 'approved'
                || !empty($req['reset_token_used_at'])
                || empty($req['reset_token_hash'])
                || empty($req['admin_user_id'])
            ) {
                $db->transRollback();
                return $this->jsonError('Invalid, unapproved, or already used reset token.', 400);
            }

            $expiresAt = strtotime((string) $req['reset_token_expires_at']);
            if ($expiresAt === false || $expiresAt <= time()) {
                $db->table('admin_recovery_requests')
                    ->where('id', $req['id'])
                    ->update(['status' => 'expired', 'updated_at' => date('Y-m-d H:i:s')]);
                $db->transCommit();
                return $this->jsonError('This reset token has expired. Please request a new reset.', 400);
            }

            if (!password_verify($resetToken, (string) $req['reset_token_hash'])) {
                $db->transRollback();
                return $this->jsonError('Invalid reset token.', 400);
            }

            $admin = $db->table('admin_users au')
                ->select('au.id, au.store_id, au.status, r.slug AS role_slug')
                ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
                ->where('au.id', (int) $req['admin_user_id'])
                ->where('au.deleted_at', null)
                ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
                ->get()
                ->getRowArray();

            if (!$admin || $admin['status'] !== 'active') {
                $db->transRollback();
                return $this->jsonError('Associated Store Admin account is unavailable.', 403);
            }

            $now = date('Y-m-d H:i:s');

            $db->table('admin_users')
                ->where('id', (int) $admin['id'])
                ->update([
                    'password_hash'         => password_hash($newPassword, PASSWORD_DEFAULT),
                    'password_changed_at'   => $now,
                    'must_change_password'  => 0,
                    'failed_login_attempts' => 0,
                    'locked_until'          => null,
                    'updated_at'            => $now,
                ]);

            $db->table('admin_recovery_requests')
                ->where('id', $req['id'])
                ->update([
                    'status'              => 'completed',
                    'reset_token_used_at' => $now,
                    'updated_at'          => $now,
                ]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Failed to reset password.');
            }

            $db->transCommit();

            AuditLogService::record(
                'recovery.password_reset_completed',
                (int) $admin['id'],
                (int) $admin['store_id'],
                StoreRoleService::STORE_ADMIN_SLUG,
                'admin_recovery_request',
                (int) $req['id'],
                'Store Admin completed password reset via Master-Admin-approved token.',
                ['reference' => $reference],
                $this->request
            );

            return $this->jsonSuccess([
                'message' => 'Your password has been reset successfully. You may now sign in.',
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();
            log_message('error', 'Store Admin reset password failed: ' . $e->getMessage());
            return $this->jsonError('Unable to reset password.', 500);
        }
    }

    private function findPotentialStoreAdmin(?string $userId, string $contact, string $storeName): ?array
    {
        $db = db_connect();
        $builder = $db->table('admin_users au')
            ->select('au.id, au.store_id, au.user_id, au.email, au.phone_number, s.name AS store_name')
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->join('stores s', 's.id = au.store_id')
            ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
            ->where('au.deleted_at', null);

        if ($userId !== null && $userId !== '') {
            $builder->where('au.user_id', $userId);
            return $builder->get()->getRowArray() ?: null;
        }

        $cleanEmail = strtolower(trim($contact));
        $cleanPhone = preg_replace('/\D/', '', $contact);

        $builder->groupStart()
            ->where('au.email', $cleanEmail);
        if ($cleanPhone !== '') {
            $builder->orWhere('au.phone_number', $cleanPhone);
        }
        $builder->groupEnd();

        if ($storeName !== '') {
            $builder->like('s.name', $storeName);
        }

        return $builder->get()->getRowArray() ?: null;
    }
}
