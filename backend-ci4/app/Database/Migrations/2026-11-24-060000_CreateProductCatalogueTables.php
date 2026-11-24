<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateProductCatalogueTables extends Migration
{
    public function up()
    {
        // ==========================================
        // 1. PRODUCT VARIANTS
        // ==========================================

        $this->forge->addField([
            'id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
                'auto_increment' => true,
            ],
            'store_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'product_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'sku' => [
                'type' => 'VARCHAR',
                'constraint' => 100,
            ],
            'variant_name' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'purity' => [
                'type' => 'VARCHAR',
                'constraint' => 20,
                'null' => true,
            ],
            'metal_color' => [
                'type' => 'VARCHAR',
                'constraint' => 30,
                'null' => true,
            ],
            'size' => [
                'type' => 'VARCHAR',
                'constraint' => 30,
                'null' => true,
            ],
            'attributes' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'price' => [
                'type' => 'DECIMAL',
                'constraint' => '12,2',
            ],
            'compare_at_price' => [
                'type' => 'DECIMAL',
                'constraint' => '12,2',
                'null' => true,
            ],
            'stock' => [
                'type' => 'INT',
                'unsigned' => true,
                'default' => 0,
            ],
            'status' => [
                'type' => 'VARCHAR',
                'constraint' => 20,
                'default' => 'active',
            ],
            'is_default' => [
                'type' => 'BOOLEAN',
                'default' => false,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'deleted_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey(['store_id', 'sku']);
        $this->forge->addKey(['store_id', 'product_id']);
        $this->forge->addKey(['product_id', 'status']);

        $this->forge->addForeignKey(
            'store_id', 'stores', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->addForeignKey(
            'product_id', 'products', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->createTable('product_variants', true);


        // ==========================================
        // 2. PRODUCT SPECIFICATIONS
        // ==========================================

        $this->forge->addField([
            'id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
                'auto_increment' => true,
            ],
            'store_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'product_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'metal_type' => [
                'type' => 'VARCHAR',
                'constraint' => 100,
                'null' => true,
            ],
            'gross_weight' => [
                'type' => 'DECIMAL',
                'constraint' => '10,3',
                'null' => true,
            ],
            'net_weight' => [
                'type' => 'DECIMAL',
                'constraint' => '10,3',
                'null' => true,
            ],
            'stone_type' => [
                'type' => 'VARCHAR',
                'constraint' => 100,
                'null' => true,
            ],
            'stone_weight_carat' => [
                'type' => 'DECIMAL',
                'constraint' => '10,3',
                'null' => true,
            ],
            'diamond_cut' => [
                'type' => 'VARCHAR',
                'constraint' => 50,
                'null' => true,
            ],
            'diamond_clarity' => [
                'type' => 'VARCHAR',
                'constraint' => 50,
                'null' => true,
            ],
            'diamond_color' => [
                'type' => 'VARCHAR',
                'constraint' => 50,
                'null' => true,
            ],
            'dimensions' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'certification' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'care_instructions' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'additional_specs' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey('product_id');
        $this->forge->addKey(['store_id', 'product_id']);

        $this->forge->addForeignKey(
            'store_id', 'stores', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->addForeignKey(
            'product_id', 'products', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->createTable('product_specifications', true);


        // ==========================================
        // 3. PRODUCT IMAGES
        // ==========================================

        $this->forge->addField([
            'id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
                'auto_increment' => true,
            ],
            'store_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'product_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'image_path' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
            ],
            'alt_text' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => true,
            ],
            'is_primary' => [
                'type' => 'BOOLEAN',
                'default' => false,
            ],
            'sort_order' => [
                'type' => 'SMALLINT',
                'unsigned' => true,
                'default' => 0,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->addKey(['store_id', 'product_id']);
        $this->forge->addKey(['product_id', 'sort_order']);

        $this->forge->addForeignKey(
            'store_id', 'stores', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->addForeignKey(
            'product_id', 'products', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->createTable('product_images', true);


        // ==========================================
        // 4. PRODUCT VIDEOS
        // ==========================================

        $this->forge->addField([
            'id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
                'auto_increment' => true,
            ],
            'store_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'product_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'title' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'video_path' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => true,
            ],
            'video_url' => [
                'type' => 'VARCHAR',
                'constraint' => 500,
                'null' => true,
            ],
            'thumbnail_path' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => true,
            ],
            'sort_order' => [
                'type' => 'SMALLINT',
                'unsigned' => true,
                'default' => 0,
            ],
            'status' => [
                'type' => 'VARCHAR',
                'constraint' => 20,
                'default' => 'active',
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->addKey(['store_id', 'product_id']);
        $this->forge->addKey(['product_id', 'sort_order']);

        $this->forge->addForeignKey(
            'store_id', 'stores', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->addForeignKey(
            'product_id', 'products', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->createTable('product_videos', true);
    }


    public function down()
    {
        $this->forge->dropTable('product_videos', true);
        $this->forge->dropTable('product_images', true);
        $this->forge->dropTable('product_specifications', true);
        $this->forge->dropTable('product_variants', true);
    }
}
