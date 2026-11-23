<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateCustomerOtpsTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'BIGINT',
                'unsigned'       => true,
                'auto_increment' => true,
            ],
            'customer_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
            ],
            'store_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
            ],
            'channel' => [
                'type'       => 'VARCHAR',
                'constraint' => 10,
            ],
            'purpose' => [
                'type'       => 'VARCHAR',
                'constraint' => 30,
            ],
            'destination' => [
                'type'       => 'VARCHAR',
                'constraint' => 190,
            ],
            'otp_hash' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
            ],
            'expires_at' => [
                'type' => 'DATETIME',
            ],
            'attempts' => [
                'type'    => 'TINYINT',
                'default' => 0,
            ],
            'max_attempts' => [
                'type'    => 'TINYINT',
                'default' => 5,
            ],
            'last_sent_at' => [
                'type' => 'DATETIME',
            ],
            'verified_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->addKey(['store_id', 'customer_id']);
        $this->forge->addKey(['destination', 'purpose']);
        $this->forge->addKey('expires_at');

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
            'SET NULL',
            'CASCADE'
        );

        $this->forge->createTable('customer_otps', true);
    }

    public function down()
    {
        $this->forge->dropTable('customer_otps', true);
    }
}
