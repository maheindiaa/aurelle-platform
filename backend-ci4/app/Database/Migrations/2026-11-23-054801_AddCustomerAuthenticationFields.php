<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCustomerAuthenticationFields extends Migration
{
    public function up()
    {
        $this->forge->addColumn('customers', [
            'country_code' => [
                'type'       => 'VARCHAR',
                'constraint' => 8,
                'null'       => true,
                'after'      => 'phone',
            ],
            'password_hash' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
                'after'      => 'country_code',
            ],
            'email_verified_at' => [
                'type' => 'DATETIME',
                'null' => true,
                'after' => 'password_hash',
            ],
            'phone_verified_at' => [
                'type' => 'DATETIME',
                'null' => true,
                'after' => 'email_verified_at',
            ],
            'account_status' => [
                'type'       => 'VARCHAR',
                'constraint' => 20,
                'default'    => 'active',
                'after'      => 'phone_verified_at',
            ],
        ]);
    }

    public function down()
    {
        $this->forge->dropColumn('customers', [
            'country_code',
            'password_hash',
            'email_verified_at',
            'phone_verified_at',
            'account_status',
        ]);
    }
}
