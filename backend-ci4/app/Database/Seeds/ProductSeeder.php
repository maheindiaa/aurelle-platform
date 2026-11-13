<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run()
    {
        $this->db->table('products')->insertBatch([
            [
                'store_id' => 1,
                'name' => 'Eternal Gold Ring',
                'slug' => 'eternal-gold-ring',
                'sku' => 'ELA-RING-001',
                'description' => 'Elegant 18K gold ring with timeless design.',
                'category' => 'Rings',
                'material' => '18K Gold',
                'price' => 24999.00,
                'compare_at_price' => 27999.00,
                'stock' => 10,
                'status' => 'active',
                'is_featured' => 1,
            ],
            [
                'store_id' => 1,
                'name' => 'Classic Diamond Necklace',
                'slug' => 'classic-diamond-necklace',
                'sku' => 'ELA-NECK-001',
                'description' => 'Classic diamond necklace crafted in 18K gold.',
                'category' => 'Necklaces',
                'material' => '18K Gold with Diamonds',
                'price' => 54999.00,
                'compare_at_price' => 59999.00,
                'stock' => 5,
                'status' => 'active',
                'is_featured' => 1,
            ],
            [
                'store_id' => 1,
                'name' => 'Elegant Pearl Earrings',
                'slug' => 'elegant-pearl-earrings',
                'sku' => 'ELA-EAR-001',
                'description' => 'Elegant freshwater pearl earrings.',
                'category' => 'Earrings',
                'material' => 'Freshwater Pearl',
                'price' => 12999.00,
                'compare_at_price' => null,
                'stock' => 15,
                'status' => 'active',
                'is_featured' => 0,
            ],
        ]);
    }
}
