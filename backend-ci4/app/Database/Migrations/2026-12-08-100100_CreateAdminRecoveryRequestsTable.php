<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateAdminRecoveryRequestsTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'BIGINT',
                'unsigned'       => true,
                'auto_increment' => true,
            ],
            'request_reference' => [
                'type'       => 'VARCHAR',
                'constraint' => 40,
            ],
            'request_type' => [
                'type'       => 'VARCHAR',
                'constraint' => 24,
            ],
            'admin_user_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
            ],
            'store_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
            ],
            'submitted_user_id' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
                'null'       => true,
            ],
            'submitted_name' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
            ],
            'submitted_contact' => [
                'type'       => 'VARCHAR',
                'constraint' => 190,
            ],
            'submitted_store_name' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
                'null'       => true,
            ],
            'verification_note' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'status' => [
                'type'       => 'VARCHAR',
                'constraint' => 24,
                'default'    => 'pending',
            ],
            'reviewed_by' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
            ],
            'reviewed_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'review_notes' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'reset_token_hash' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
            ],
            'reset_token_expires_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'reset_token_used_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'ip_address' => [
                'type'       => 'VARCHAR',
                'constraint' => 45,
                'null'       => true,
            ],
            'user_agent' => [
                'type'       => 'VARCHAR',
                'constraint' => 255,
                'null'       => true,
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
        $this->forge->addUniqueKey('request_reference');
        $this->forge->addKey('status');
        $this->forge->addKey('request_type');
        $this->forge->addKey('admin_user_id');
        $this->forge->addKey('store_id');
        $this->forge->addKey('created_at');

        $this->forge->addForeignKey('admin_user_id', 'admin_users', 'id', 'SET NULL', 'CASCADE');
        $this->forge->addForeignKey('store_id', 'stores', 'id', 'SET NULL', 'CASCADE');
        $this->forge->addForeignKey('reviewed_by', 'admin_users', 'id', 'SET NULL', 'CASCADE');

        $this->forge->createTable('admin_recovery_requests', true);
    }

    public function down()
    {
        $this->forge->dropTable('admin_recovery_requests', true);
    }
}
