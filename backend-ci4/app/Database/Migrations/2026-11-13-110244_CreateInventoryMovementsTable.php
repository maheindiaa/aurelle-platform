<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateInventoryMovementsTable extends Migration
{
    public function up()
    {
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
            'movement_type' => [
                'type' => 'VARCHAR',
                'constraint' => 20,
            ],
            'quantity' => [
                'type' => 'INT',
                'unsigned' => true,
            ],
            'previous_stock' => [
                'type' => 'INT',
                'unsigned' => true,
            ],
            'new_stock' => [
                'type' => 'INT',
                'unsigned' => true,
            ],
            'reason' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => true,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->addKey(['store_id', 'product_id']);
        $this->forge->addKey('created_at');

        $this->forge->addForeignKey(
            'store_id', 'stores', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->addForeignKey(
            'product_id', 'products', 'id', 'CASCADE', 'CASCADE'
        );

        $this->forge->createTable('inventory_movements', true);
    }

    public function down()
    {
        $this->forge->dropTable('inventory_movements', true);
    }
}
