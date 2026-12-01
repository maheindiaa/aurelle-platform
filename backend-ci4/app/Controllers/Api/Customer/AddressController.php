<?php

namespace App\Controllers\Api\Customer;

use App\Controllers\BaseController;
use App\Models\CustomerAddressModel;
use CodeIgniter\HTTP\ResponseInterface;
use Config\Database;

class AddressController extends BaseController
{
    private function respond(array $data, int $status = 200): ResponseInterface
    {
        return $this->response
            ->setStatusCode($status)
            ->setJSON($data);
    }

    private function customerAuth(): ?array
    {
        $auth = session()->get('customer_auth');

        if (
            !is_array($auth) ||
            empty($auth['id']) ||
            empty($auth['store_id'])
        ) {
            return null;
        }

        return $auth;
    }

    private function getInput(): array
    {
        $input = $this->request->getJSON(true);

        return is_array($input) ? $input : $this->request->getPost();
    }

    private function validateAddress(array $input): array
    {
        
        $fields = [
            'full_name'    => trim((string) ($input['full_name'] ?? '')),
            'phone'        => trim((string) ($input['phone'] ?? '')),
            'address_type' => trim((string) ($input['address_type'] ?? 'Home')),

            // Frontend field mapping
            'house'        => trim((string) ($input['address_line_1'] ?? '')),
            'street'       => trim((string) ($input['address_line_2'] ?? '')),
            'landmark'     => trim((string) ($input['landmark'] ?? '')),
            'city'         => trim((string) ($input['city'] ?? '')),
            'state'        => trim((string) ($input['state'] ?? '')),
            'pincode'      => trim((string) ($input['postal_code'] ?? '')),
            'country'      => trim((string) ($input['country'] ?? 'India')),
        ];


        $errors = [];

        if (mb_strlen($fields['full_name']) < 2 || mb_strlen($fields['full_name']) > 150) {
            $errors['full_name'] = 'Enter a valid full name.';
        }

        if (!preg_match('/^[0-9+\-\s()]{7,25}$/', $fields['phone'])) {
            $errors['phone'] = 'Enter a valid phone number.';
        }

        if (!in_array($fields['address_type'], ['Home', 'Work', 'Other'], true)) {
            $errors['address_type'] = 'Address type must be Home, Work or Other.';
        }

        foreach (['house', 'street'] as $field) {
            if ($fields[$field] === '' || mb_strlen($fields[$field]) > 190) {
                $errors[$field] = 'This field is required and must be under 190 characters.';
            }
        }

        foreach (['city', 'state'] as $field) {
            if ($fields[$field] === '' || mb_strlen($fields[$field]) > 100) {
                $errors[$field] = 'Enter a valid ' . $field . '.';
            }
        }

        if (!preg_match('/^[A-Za-z0-9 -]{3,12}$/', $fields['pincode'])) {
            $errors['pincode'] = 'Enter a valid PIN or postal code.';
        }

        if ($fields['country'] === '' || mb_strlen($fields['country']) > 100) {
            $errors['country'] = 'Enter a valid country.';
        }

        if (mb_strlen($fields['landmark']) > 190) {
            $errors['landmark'] = 'Landmark must be under 190 characters.';
        }

        return [$fields, $errors];
    }

    private function ownedAddress(
        CustomerAddressModel $model,
        int $id,
        array $auth
    ): ?array {
        return $model
            ->where('id', $id)
            ->where('customer_id', (int) $auth['id'])
            ->where('store_id', (int) $auth['store_id'])
            ->first();
    }

    // GET /api/customer/addresses
    public function index()
    {
        $auth = $this->customerAuth();

        if (!$auth) {
            return $this->respond([
                'success' => false,
                'message' => 'Please login to continue.',
            ], 401);
        }

        $model = new CustomerAddressModel();

        $addresses = $model
            ->where('customer_id', (int) $auth['id'])
            ->where('store_id', (int) $auth['store_id'])
            ->orderBy('is_default', 'DESC')
            ->orderBy('id', 'DESC')
            ->findAll();

        return $this->respond([
            'success' => true,
            'addresses' => $addresses,
            'count' => count($addresses),
        ]);
    }

    // POST /api/customer/addresses
    public function create()
    {
        $auth = $this->customerAuth();

        if (!$auth) {
            return $this->respond([
                'success' => false,
                'message' => 'Please login to continue.',
            ], 401);
        }

        [$fields, $errors] = $this->validateAddress($this->getInput());

        if (!empty($errors)) {
            return $this->respond([
                'success' => false,
                'message' => 'Please correct the address details.',
                'errors' => $errors,
            ], 422);
        }

        $model = new CustomerAddressModel();

        $count = $model
            ->where('customer_id', (int) $auth['id'])
            ->where('store_id', (int) $auth['store_id'])
            ->countAllResults();

        if ($count >= 8) {
            return $this->respond([
                'success' => false,
                'message' => 'You can save a maximum of 8 addresses.',
            ], 422);
        }

        $db = Database::connect();
        $db->transBegin();

        try {
            $makeDefault = !empty($this->getInput()['is_default']) || $count === 0;

            if ($makeDefault) {
                $db->table('customer_addresses')
                    ->where('customer_id', (int) $auth['id'])
                    ->where('store_id', (int) $auth['store_id'])
                    ->update(['is_default' => 0]);
            }

            $fields['store_id'] = (int) $auth['store_id'];
            $fields['customer_id'] = (int) $auth['id'];
            $fields['is_default'] = $makeDefault ? 1 : 0;

            $model->insert($fields);
            $id = $model->getInsertID();

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Address could not be saved.');
            }

            $db->transCommit();

            return $this->respond([
                'success' => true,
                'message' => 'Address added successfully.',
                'address' => $model->find($id),
            ], 201);
        } catch (\Throwable $e) {
            $db->transRollback();

            log_message('error', 'Customer address create failed: {message}', [
                'message' => $e->getMessage(),
            ]);

            return $this->respond([
                'success' => false,
                'message' => 'Unable to save address. Please try again.',
            ], 500);
        }
    }

    // PUT /api/customer/addresses/{id}
    public function update($id = null)
    {
        $auth = $this->customerAuth();

        if (!$auth) {
            return $this->respond([
                'success' => false,
                'message' => 'Please login to continue.',
            ], 401);
        }

        $model = new CustomerAddressModel();
        $address = $this->ownedAddress($model, (int) $id, $auth);

        if (!$address) {
            return $this->respond([
                'success' => false,
                'message' => 'Address not found.',
            ], 404);
        }

        [$fields, $errors] = $this->validateAddress($this->getInput());

        if (!empty($errors)) {
            return $this->respond([
                'success' => false,
                'message' => 'Please correct the address details.',
                'errors' => $errors,
            ], 422);
        }

        $input = $this->getInput();
        $makeDefault = !empty($input['is_default']) || (int) $address['is_default'] === 1;

        $db = Database::connect();
        $db->transBegin();

        try {
            if ($makeDefault) {
                $db->table('customer_addresses')
                    ->where('customer_id', (int) $auth['id'])
                    ->where('store_id', (int) $auth['store_id'])
                    ->update(['is_default' => 0]);
            }

            $fields['is_default'] = $makeDefault ? 1 : 0;

            $model->update((int) $id, $fields);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Address could not be updated.');
            }

            $db->transCommit();

            return $this->respond([
                'success' => true,
                'message' => 'Address updated successfully.',
                'address' => $model->find((int) $id),
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();

            log_message('error', 'Customer address update failed: {message}', [
                'message' => $e->getMessage(),
            ]);

            return $this->respond([
                'success' => false,
                'message' => 'Unable to update address.',
            ], 500);
        }
    }

    // DELETE /api/customer/addresses/{id}
    public function delete($id = null)
    {
        $auth = $this->customerAuth();

        if (!$auth) {
            return $this->respond([
                'success' => false,
                'message' => 'Please login to continue.',
            ], 401);
        }

        $model = new CustomerAddressModel();
        $address = $this->ownedAddress($model, (int) $id, $auth);

        if (!$address) {
            return $this->respond([
                'success' => false,
                'message' => 'Address not found.',
            ], 404);
        }

        $db = Database::connect();
        $db->transBegin();

        try {
            $model->delete((int) $id);

            if ((int) $address['is_default'] === 1) {
                $next = $model
                    ->where('customer_id', (int) $auth['id'])
                    ->where('store_id', (int) $auth['store_id'])
                    ->orderBy('id', 'DESC')
                    ->first();

                if ($next) {
                    $model->update($next['id'], ['is_default' => 1]);
                }
            }

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Address could not be deleted.');
            }

            $db->transCommit();

            return $this->respond([
                'success' => true,
                'message' => 'Address deleted successfully.',
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();

            log_message('error', 'Customer address delete failed: {message}', [
                'message' => $e->getMessage(),
            ]);

            return $this->respond([
                'success' => false,
                'message' => 'Unable to delete address.',
            ], 500);
        }
    }

    // PATCH /api/customer/addresses/{id}/default
    public function setDefault($id = null)
    {
        $auth = $this->customerAuth();

        if (!$auth) {
            return $this->respond([
                'success' => false,
                'message' => 'Please login to continue.',
            ], 401);
        }

        $model = new CustomerAddressModel();
        $address = $this->ownedAddress($model, (int) $id, $auth);

        if (!$address) {
            return $this->respond([
                'success' => false,
                'message' => 'Address not found.',
            ], 404);
        }

        $db = Database::connect();
        $db->transBegin();

        try {
            $db->table('customer_addresses')
                ->where('customer_id', (int) $auth['id'])
                ->where('store_id', (int) $auth['store_id'])
                ->update(['is_default' => 0]);

            $model->update((int) $id, ['is_default' => 1]);

            if ($db->transStatus() === false) {
                throw new \RuntimeException('Default address could not be changed.');
            }

            $db->transCommit();

            return $this->respond([
                'success' => true,
                'message' => 'Default address updated successfully.',
                'address' => $model->find((int) $id),
            ]);
        } catch (\Throwable $e) {
            $db->transRollback();

            log_message('error', 'Customer default address update failed: {message}', [
                'message' => $e->getMessage(),
            ]);

            return $this->respond([
                'success' => false,
                'message' => 'Unable to set default address.',
            ], 500);
        }
    }
}
