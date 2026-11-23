<?php

namespace App\Controllers\Api\Customer;

use App\Controllers\BaseController;
use App\Models\CustomerModel;
use CodeIgniter\HTTP\ResponseInterface;

class ProfileController extends BaseController
{
    private function respond(array $data, int $status = 200): ResponseInterface
    {
        return $this->response
            ->setStatusCode($status)
            ->setJSON($data);
    }

    public function update()
    {
        $session = session();
        $auth = $session->get('customer_auth');

        if (
            !is_array($auth) ||
            empty($auth['id']) ||
            empty($auth['store_id'])
        ) {
            return $this->respond([
                'success' => false,
                'message' => 'Please login to continue.',
            ], 401);
        }

        $input = $this->request->getJSON(true);

        if (!is_array($input)) {
            $input = $this->request->getPost();
        }

        $name = trim((string) ($input['name'] ?? ''));

        if ($name === '' || mb_strlen($name) < 2 || mb_strlen($name) > 150) {
            return $this->respond([
                'success' => false,
                'message' => 'Name must contain 2 to 150 characters.',
            ], 422);
        }

        $customerModel = new CustomerModel();

        $customer = $customerModel
            ->where('id', (int) $auth['id'])
            ->where('store_id', (int) $auth['store_id'])
            ->where('account_status', 'active')
            ->first();

        if (!$customer) {
            $session->remove('customer_auth');

            return $this->respond([
                'success' => false,
                'message' => 'Customer account not found.',
            ], 404);
        }

        $updated = $customerModel->update($customer['id'], [
            'name' => $name,
        ]);

        if (!$updated) {
            return $this->respond([
                'success' => false,
                'message' => 'Unable to update profile.',
                'errors' => $customerModel->errors(),
            ], 500);
        }

        // Keep the current customer session in sync.
        $auth['name'] = $name;
        $session->set('customer_auth', $auth);

        return $this->respond([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'customer' => [
                'id' => $customer['id'],
                'name' => $name,
                'email' => $customer['email'],
                'phone' => $customer['phone'],
                'country_code' => $customer['country_code'],
            ],
        ]);
    }
}
