<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class AdminAuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $session = session();
        $auth = $session->get('admin_auth');

        if (!is_array($auth) || empty($auth['id'])) {
            return service('response')
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Unauthenticated. Please login.',
                ]);
        }

        // Verify the admin is still active and has a valid role.
        $admin = db_connect()->table('admin_users au')
            ->select('au.id, au.store_id, au.role_id, au.name, au.email, r.slug AS role_slug')
            ->join('roles r', 'r.id = au.role_id AND r.store_id = au.store_id')
            ->where('au.id', (int) $auth['id'])
            ->where('au.store_id', (int) $auth['store_id'])
            ->where('au.status', 'active')
            ->where('au.deleted_at', null)
            ->get()
            ->getRowArray();

        if (!$admin) {
            $session->remove('admin_auth');

            return service('response')
                ->setStatusCode(401)
                ->setJSON([
                    'status'  => 'error',
                    'message' => 'Your admin session is no longer valid.',
                ]);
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
