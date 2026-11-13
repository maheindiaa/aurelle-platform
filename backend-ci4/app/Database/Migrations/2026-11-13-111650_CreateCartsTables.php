<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateCartsTables extends Migration
{
    public function up()
    {
        // CARTS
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
            'customer_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
                'null' => true,
            ],
            'cart_token' => [
                'type' => 'VARCHAR',
                'constraint' => 64,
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
        $this->forge->addUniqueKey('cart_token');
        $this->forge->addKey(['store_id', 'status']);
        $this->forge->addKey('customer_id');

        $this->forge->addForeignKey(
            'store_id', 'stores', 'id', 'CASCADE', 'CASCADE'
        );
        $this->forge->addForeignKey(
            'customer_id', 'customers', 'id', 'SET NULL', 'CASCADE'
        );

        $this->forge->createTable('carts', true);

        // CART ITEMS
        $this->forge->addField([
            'id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
                'auto_increment' => true,
            ],
            'cart_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'product_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
            ],
            'quantity' => [
                'type' => 'INT',
                'unsigned' => true,
                'default' => 1,
            ],
            'unit_price' => [
                'type' => 'DECIMAL',
                'constraint' => '12,2',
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
        $this->forge->addUniqueKey(['cart_id', 'product_id']);
        $this->forge->addForeignKey(
            'cart_id', 'carts', 'id', 'CASCADE', 'CASCADE'
        );
        $this->forge->addForeignKey(
            'product_id', 'products', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->createTable('cart_items', true);
    }

    public function down()
    {
        $this->forge->dropTable('cart_items', true);
        $this->forge->dropTable('carts', true);
    }
}
