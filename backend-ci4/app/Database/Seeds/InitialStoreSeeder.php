<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class InitialStoreSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        // 1. Create or find ELARVYN store
        $store = $this->db->table('stores')
            ->where('slug', 'elarvyn')
            ->get()
            ->getRowArray();

        if (!$store) {
            $this->db->table('stores')->insert([
                'name'       => 'ELARVYN',
                'slug'       => 'elarvyn',
                'tagline'    => 'TIMELESS BY DESIGN. ETERNAL BY NATURE.',
                'country'    => 'India',
                'currency'   => 'INR',
                'timezone'   => 'Asia/Kolkata',
                'status'     => 'active',
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            $storeId = $this->db->insertID();
        } else {
            $storeId = $store['id'];
        }

        // 2. Default roles
        $roles = [
            [
                'name' => 'Super Admin',
                'slug' => 'super-admin',
                'description' => 'Full store administration',
                'permissions' => ['*'],
            ],
            [
                'name' => 'Admin',
                'slug' => 'admin',
                'description' => 'Store operations management',
                'permissions' => [
                    'dashboard.view',
                    'products.*',
                    'orders.*',
                    'customers.*',
                    'homepage.*',
                    'campaigns.*',
                ],
            ],
            [
                'name' => 'Content Manager',
                'slug' => 'content-manager',
                'description' => 'Homepage and campaign management',
                'permissions' => [
                    'dashboard.view',
                    'homepage.*',
                    'campaigns.*',
                    'media.*',
                ],
            ],
        ];

        foreach ($roles as $role) {
            $exists = $this->db->table('roles')
                ->where('store_id', $storeId)
                ->where('slug', $role['slug'])
                ->countAllResults();

            if (!$exists) {
                $this->db->table('roles')->insert([
                    'store_id'    => $storeId,
                    'name'        => $role['name'],
                    'slug'        => $role['slug'],
                    'description' => $role['description'],
                    'permissions' => json_encode($role['permissions']),
                    'is_system'   => 1,
                    'created_at'  => $now,
                    'updated_at'  => $now,
                ]);
            }
        }

        // 3. Initial brand settings
        $settings = [
            [
                'setting_key' => 'store_name',
                'setting_value' => 'ELARVYN',
                'setting_group' => 'branding',
                'setting_type' => 'text',
            ],
            [
                'setting_key' => 'store_tagline',
                'setting_value' => 'TIMELESS BY DESIGN. ETERNAL BY NATURE.',
                'setting_group' => 'branding',
                'setting_type' => 'text',
            ],
            [
                'setting_key' => 'primary_color',
                'setting_value' => '#C6A46A',
                'setting_group' => 'appearance',
                'setting_type' => 'color',
            ],
            [
                'setting_key' => 'background_color',
                'setting_value' => '#F5F0E6',
                'setting_group' => 'appearance',
                'setting_type' => 'color',
            ],
            [
                'setting_key' => 'dark_color',
                'setting_value' => '#211B18',
                'setting_group' => 'appearance',
                'setting_type' => 'color',
            ],
            [
                'setting_key' => 'heading_font',
                'setting_value' => 'Cormorant Garamond',
                'setting_group' => 'appearance',
                'setting_type' => 'text',
            ],
            [
                'setting_key' => 'body_font',
                'setting_value' => 'Inter',
                'setting_group' => 'appearance',
                'setting_type' => 'text',
            ],
        ];

        foreach ($settings as $setting) {
            $exists = $this->db->table('store_settings')
                ->where('store_id', $storeId)
                ->where('setting_key', $setting['setting_key'])
                ->countAllResults();

            if (!$exists) {
                $this->db->table('store_settings')->insert([
                    'store_id'      => $storeId,
                    'setting_key'   => $setting['setting_key'],
                    'setting_value' => $setting['setting_value'],
                    'setting_group' => $setting['setting_group'],
                    'setting_type'  => $setting['setting_type'],
                    'is_public'     => 1,
                    'created_at'    => $now,
                    'updated_at'    => $now,
                ]);
            }
        }

        echo "ELARVYN initial store setup completed.\n";
    }
}
