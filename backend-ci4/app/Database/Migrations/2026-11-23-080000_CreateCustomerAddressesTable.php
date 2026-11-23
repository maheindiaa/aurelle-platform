<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateCustomerAddressesTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'BIGINT',
                'unsigned'       => true,
                'auto_increment' => true,
            ],
            'store_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
            ],
            'customer_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
            ],
            'full_name' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
            ],
            'phone' => [
                'type'       => 'VARCHAR',
                'constraint' => 25,
            ],
            'address_type' => [
                'type'       => 'VARCHAR',
                'constraint' => 20,
                'default'    => 'Home',
            ],
            'house' => [
                'type'       => 'VARCHAR',
                'constraint' => 190,
            ],
            'street' => [
                'type'       => 'VARCHAR',
                'constraint' => 190,
            ],
            'landmark' => [
                'type'       => 'VARCHAR',
                'constraint' => 190,
                'null'       => true,
            ],
            'city' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'state' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
            ],
            'pincode' => [
                'type'       => 'VARCHAR',
                'constraint' => 12,
            ],
            'country' => [
                'type'       => 'VARCHAR',
                'constraint' => 100,
                'default'    => 'India',
            ],
            'is_default' => [
                'type'       => 'TINYINT',
                'constraint' => 1,
                'default'    => 0,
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
        $this->forge->addKey(['store_id', 'customer_id']);
        $this->forge->addKey(['customer_id', 'is_default']);

        $this->forge->addForeignKey(
            'store_id',
            'stores',
            'id',
            'CASCADE',
            'CASCADE'
        );

        $this->forge->addForeignKey(
            'customer_id',
            'customers',
            'id',
            'CASCADE',
            'CASCADE'
        );

        $this->forge->createTable('customer_addresses', true);
    }

    public function down()
    {
        $this->forge->dropTable('customer_addresses', true);
    }
}
