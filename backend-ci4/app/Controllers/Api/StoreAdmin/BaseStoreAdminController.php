<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Controllers\BaseController;
use App\Services\Admin\StoreRoleService;
use CodeIgniter\HTTP\Exceptions\HTTPException;

abstract class BaseStoreAdminController extends BaseController
{
    private ?array $cachedContext = null;

    /**
     * Resolve the verified Store Admin & Store context from session + DB.
     * Never trusts frontend store_id, URL store_id, or role values.
     */
    protected function storeAdminContext(): ?array
    {
        if ($this->cachedContext !== null) {
            return $this->cachedContext;
        }

        $auth = session()->get('store_admin_auth');

        if (
            !is_array($auth)
            || empty($auth['id'])
            || empty($auth['store_id'])
            || ($auth['role_slug'] ?? '') !== StoreRoleService::STORE_ADMIN_SLUG
        ) {
            return null;
        }

        $row = db_connect()->table('admin_users au')
            ->select(
                'au.id, au.store_id, au.role_id, au.user_id, au.name, au.email, ' .
                'au.phone_country_code, au.phone_number, au.avatar, au.status, ' .
                'au.must_change_password, au.last_login_at, au.password_changed_at, ' .
                'r.name AS role_name, r.slug AS role_slug, r.permissions, ' .
                's.name AS store_name, s.slug AS store_slug, s.city AS store_city, ' .
                's.state AS store_state, s.country AS store_country, s.currency AS store_currency, ' .
                's.email AS store_email, s.phone AS store_phone, s.status AS store_status'
            )
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->join('stores s', 's.id = au.store_id')
            ->where('au.id', (int) $auth['id'])
            ->where('au.store_id', (int) $auth['store_id'])
            ->where('au.user_id !=', null)
            ->where('au.status', 'active')
            ->where('au.deleted_at', null)
            ->where('r.slug', StoreRoleService::STORE_ADMIN_SLUG)
            ->where('s.status', 'active')
            ->where('s.deleted_at', null)
            ->get()
            ->getRowArray();

        if (!$row) {
            return null;
        }

        $row['permissions_list'] = json_decode((string) ($row['permissions'] ?? '[]'), true) ?: [];
        $this->cachedContext = $row;

        return $this->cachedContext;
    }

    protected function storeId(): int
    {
        $ctx = $this->storeAdminContext();
        return $ctx ? (int) $ctx['store_id'] : 0;
    }

    protected function adminId(): int
    {
        $ctx = $this->storeAdminContext();
        return $ctx ? (int) $ctx['id'] : 0;
    }

    protected function hasPermission(string $permission): bool
    {
        $ctx = $this->storeAdminContext();
        if (!$ctx) {
            return false;
        }

        return StoreRoleService::hasPermission($ctx['permissions_list'] ?? [], $permission);
    }

    protected function requireContext(?string $permission = null): ?array
    {
        $ctx = $this->storeAdminContext();

        if (!$ctx) {
            return null;
        }

        if ($permission !== null && !$this->hasPermission($permission)) {
            return null;
        }

        return $ctx;
    }

    protected function jsonError(string $message, int $code = 400, array $extra = [])
    {
        return $this->response
            ->setStatusCode($code)
            ->setJSON(array_merge([
                'status'  => 'error',
                'message' => $message,
            ], $extra));
    }

    protected function jsonSuccess(array $payload = [], int $code = 200)
    {
        return $this->response
            ->setStatusCode($code)
            ->setJSON(array_merge([
                'status' => 'success',
            ], $payload));
    }

    protected function readInput(): array
    {
        $contentType = strtolower($this->request->getHeaderLine('Content-Type'));

        if (str_contains($contentType, 'application/json')) {
            try {
                $json = $this->request->getJSON(true);
                return is_array($json) ? $json : [];
            } catch (HTTPException $e) {
                return [];
            }
        }

        $post = $this->request->getPost();
        if (is_array($post) && !empty($post)) {
            return $post;
        }

        try {
            $raw = $this->request->getJSON(true);
            return is_array($raw) ? $raw : [];
        } catch (HTTPException $e) {
            return [];
        }
    }

    /**
     * Enforce IP-based rate limiting via CI4 Throttler.
     */
    protected function enforceRateLimit(string $bucket, int $capacity, int $seconds): bool
    {
        $throttler = service('throttler');
        $ipKey = preg_replace('/[^A-Za-z0-9_.-]/', '_', (string) $this->request->getIPAddress());

        return $throttler->check($bucket . '_' . $ipKey, $capacity, $seconds);
    }
}
