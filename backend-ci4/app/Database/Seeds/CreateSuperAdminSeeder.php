<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;
use RuntimeException;

class CreateSuperAdminSeeder extends Seeder
{
    public function run()
    {
        $email = strtolower(trim((string) env('ADMIN_SETUP_EMAIL')));
        $password = (string) env('ADMIN_SETUP_PASSWORD');
        $name = trim((string) env('ADMIN_SETUP_NAME'));

        if ($email === '' || $password === '' || $name === '') {
            throw new RuntimeException(
                'Admin setup credentials are missing from .env'
            );
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Invalid admin email.');
        }

        if (strlen($password) < 12) {
            throw new RuntimeException(
                'Admin password must be at least 12 characters.'
            );
        }

        $store = $this->db->table('stores')
            ->where('slug', 'elarvyn')
            ->where('status', 'active')
            ->get()
            ->getRowArray();

        if (!$store) {
            throw new RuntimeException('ELARVYN store not found.');
        }

        $role = $this->db->table('roles')
            ->where('store_id', $store['id'])
            ->where('slug', 'super-admin')
            ->get()
            ->getRowArray();

        if (!$role) {
            throw new RuntimeException('Super Admin role not found.');
        }

        $existing = $this->db->table('admin_users')
            ->where('store_id', $store['id'])
            ->where('email', $email)
            ->get()
            ->getRowArray();

        if ($existing) {
            echo "Admin account already exists. No changes made.\n";
            return;
        }

        $this->db->table('admin_users')->insert([
            'store_id'      => $store['id'],
            'role_id'       => $role['id'],
            'name'          => $name,
            'email'         => $email,
            'password_hash' => password_hash(
                $password,
                PASSWORD_DEFAULT
            ),
            'status'        => 'active',
            'failed_login_attempts' => 0,
            'created_at'    => date('Y-m-d H:i:s'),
            'updated_at'    => date('Y-m-d H:i:s'),
        ]);

        echo "ELARVYN Super Admin created successfully.\n";
    }
}
