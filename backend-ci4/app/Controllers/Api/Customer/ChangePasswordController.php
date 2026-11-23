<?php

namespace App\Controllers\Api\Customer;

use App\Controllers\BaseController;
use App\Models\CustomerModel;

class ChangePasswordController extends BaseController
{
    public function update()
    {
        $session = session();
        $customerAuth = $session->get('customer_auth');

        if (
            !is_array($customerAuth) ||
            empty($customerAuth['id']) ||
            empty($customerAuth['store_id'])
        ) {
            return $this->response->setStatusCode(401)->setJSON([
                'success' => false,
                'message' => 'Please login to continue.',
            ]);
        }

        $input = $this->request->getJSON(true);

        if (!is_array($input)) {
            $input = $this->request->getPost();
        }

        $currentPassword = (string) ($input['current_password'] ?? '');
        $newPassword = (string) ($input['new_password'] ?? '');
        $confirmPassword = (string) ($input['confirm_password'] ?? '');

        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'All password fields are required.',
            ]);
        }

        if (strlen($newPassword) < 8 || strlen($newPassword) > 72) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Password must be between 8 and 72 characters.',
            ]);
        }

        if (!preg_match('/[A-Z]/', $newPassword) ||
            !preg_match('/[a-z]/', $newPassword) ||
            !preg_match('/[0-9]/', $newPassword)) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Use at least one uppercase letter, one lowercase letter and one number.',
            ]);
        }

        if ($newPassword !== $confirmPassword) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'New password and confirm password do not match.',
            ]);
        }

        $customerModel = new CustomerModel();

        $customer = $customerModel
            ->where('id', (int) $customerAuth['id'])
            ->where('store_id', (int) $customerAuth['store_id'])
            ->where('account_status', 'active')
            ->first();

        if (!$customer || empty($customer['password_hash'])) {
            return $this->response->setStatusCode(404)->setJSON([
                'success' => false,
                'message' => 'Customer account was not found.',
            ]);
        }

        if (!password_verify($currentPassword, $customer['password_hash'])) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'Current password is incorrect.',
            ]);
        }

        if (password_verify($newPassword, $customer['password_hash'])) {
            return $this->response->setStatusCode(422)->setJSON([
                'success' => false,
                'message' => 'New password must be different from your current password.',
            ]);
        }

        $updated = $customerModel->update((int) $customer['id'], [
            'password_hash' => password_hash($newPassword, PASSWORD_DEFAULT),
        ]);

        if (!$updated) {
            return $this->response->setStatusCode(500)->setJSON([
                'success' => false,
                'message' => 'Unable to update password. Please try again.',
            ]);
        }

        return $this->response->setJSON([
            'success' => true,
            'message' => 'Your password has been changed successfully.',
        ]);
    }
}
