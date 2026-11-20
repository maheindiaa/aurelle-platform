<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class UpgradePaymentManagement extends Migration
{
    public function up()
    {
        // Extend existing QR table.
        $this->forge->addColumn('payment_qr_codes', [
            'provider' => [
                'type' => 'VARCHAR',
                'constraint' => 30,
                'default' => 'other',
            ],
            'merchant_name' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'upi_id' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'store_name' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'bank_name' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'slot_number' => [
                'type' => 'TINYINT',
                'constraint' => 1,
                'null' => true,
            ],
            'is_primary' => [
                'type' => 'TINYINT',
                'constraint' => 1,
                'default' => 0,
            ],
        ]);

        // Extend existing payment settings.
        $this->forge->addColumn('payment_settings', [
            'payment_mode' => [
                'type' => 'VARCHAR',
                'constraint' => 20,
                'default' => 'demo',
            ],
            'default_qr_id' => [
                'type' => 'BIGINT',
                'unsigned' => true,
                'null' => true,
            ],
            'bank_transfer_enabled' => [
                'type' => 'TINYINT',
                'constraint' => 1,
                'default' => 0,
            ],
            'qr_payment_enabled' => [
                'type' => 'TINYINT',
                'constraint' => 1,
                'default' => 1,
            ],
        ]);

        // Bank transfer details are stored separately.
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
            'account_holder' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
            ],
            'bank_name' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
            ],
            'account_number' => [
                'type' => 'VARCHAR',
                'constraint' => 50,
            ],
            'ifsc_code' => [
                'type' => 'VARCHAR',
                'constraint' => 20,
            ],
            'branch_name' => [
                'type' => 'VARCHAR',
                'constraint' => 150,
                'null' => true,
            ],
            'account_type' => [
                'type' => 'VARCHAR',
                'constraint' => 30,
                'default' => 'current',
            ],
            'is_active' => [
                'type' => 'TINYINT',
                'constraint' => 1,
                'default' => 1,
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
        $this->forge->addKey('store_id');
        $this->forge->createTable('payment_bank_accounts', true);
    }

    public function down()
    {
        $this->forge->dropTable('payment_bank_accounts', true);

        $this->forge->dropColumn('payment_qr_codes', [
            'provider',
            'merchant_name',
            'upi_id',
            'store_name',
            'bank_name',
            'slot_number',
            'is_primary',
        ]);

        $this->forge->dropColumn('payment_settings', [
            'payment_mode',
            'default_qr_id',
            'bank_transfer_enabled',
            'qr_payment_enabled',
        ]);
    }
}
