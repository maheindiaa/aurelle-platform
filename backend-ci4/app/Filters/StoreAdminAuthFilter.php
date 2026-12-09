<?php

namespace App\Filters;

use App\Services\Admin\StoreRoleService;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class StoreAdminAuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $session = session();
        $auth = $session->get('store_admin_auth');

        if (
            !is_array($auth)
            || empty($auth['id'])
            || empty($auth['store_id'])
            || ($auth['role_slug'] ?? '') !== StoreRoleService::STORE_ADMIN_SLUG
        ) {
            return service('response')
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Unauthenticated. Please login as Store Admin.',
                ]);
        }

        $record = db_connect()->table('admin_users au')
            ->select(
                'au.id, au.store_id, au.role_id, au.user_id, au.name, au.email, au.status, ' .
                'r.name AS role_name, r.slug AS role_slug, r.permissions, ' .
                's.name AS store_name, s.slug AS store_slug, s.status AS store_status'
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

        if (!$record) {
            $session->remove('store_admin_auth');

            return service('response')
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Your Store Admin session is invalid or inactive.',
                ]);
        }

        if (!empty($arguments)) {
            foreach ($arguments as $requiredPermission) {
                if (!StoreRoleService::hasPermission($record['permissions'] ?? null, (string) $requiredPermission)) {
                    return service('response')
                        ->setStatusCode(403)
                        ->setJSON([
                            'status'  => 'error',
                            'message' => 'You do not have permission to perform this action.',
                        ]);
                }
            }
        }

        return null;
    }

    public function after(
        RequestInterface $request,
        ResponseInterface $response,
        $arguments = null
    ) {
        // No post-processing required.
    }
}
