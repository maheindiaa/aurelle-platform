<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\BaseController;

class ProfileController extends BaseController
{
    public function update()
    {
        $session = session();
        $auth = $session->get('admin_auth');

        if (!$auth || empty($auth['id'])) {
            return $this->response->setStatusCode(401)->setJSON([
                'success' => false,
                'message' => 'Unauthenticated. Please login again.',
            ]);
        }

        $data = $this->request->getJSON(true) ?? $this->request->getPost();

        $name = trim($data['name'] ?? '');
        $countryCode = trim($data['phone_country_code'] ?? '');
        $phone = preg_replace('/\D/', '', $data['phone_number'] ?? '');

        if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 100) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Name must be between 2 and 100 characters.',
            ]);
        }

        if (!preg_match('/^\+[1-9][0-9]{0,3}$/', $countryCode)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Please select a valid country code.',
            ]);
        }

        if (!preg_match('/^[0-9]{10}$/', $phone)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Enter a valid 10-digit mobile number.',
            ]);
        }

        $db = \Config\Database::connect();
        $adminId = (int) $auth['id'];

        $duplicate = $db->table('admin_users')
            ->where('phone_country_code', $countryCode)
            ->where('phone_number', $phone)
            ->where('id !=', $adminId)
            ->where('deleted_at', null)
            ->countAllResults();

        if ($duplicate > 0) {
            return $this->response->setStatusCode(409)->setJSON([
                'success' => false,
                'message' => 'This mobile number is already registered.',
            ]);
        }

        $updated = $db->table('admin_users')
            ->where('id', $adminId)
            ->where('deleted_at', null)
            ->update([
                'name'               => $name,
                'phone_country_code' => $countryCode,
                'phone_number'       => $phone,
                'updated_at'         => date('Y-m-d H:i:s'),
            ]);

        if (!$updated && $db->error()['code'] !== 0) {
            return $this->response->setStatusCode(500)->setJSON([
                'success' => false,
                'message' => 'Unable to update profile.',
            ]);
        }

        $admin = $db->table('admin_users')
            ->select('id, name, email, phone_country_code, phone_number, avatar, status, store_id, role_id')
            ->where('id', $adminId)
            ->get()
            ->getRowArray();

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'admin' => $admin,
        ]);
    }
}
