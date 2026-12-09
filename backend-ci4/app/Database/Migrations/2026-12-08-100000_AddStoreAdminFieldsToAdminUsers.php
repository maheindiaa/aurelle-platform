<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddStoreAdminFieldsToAdminUsers extends Migration
{
    public function up()
    {
        $this->forge->addColumn('admin_users', [
            'user_id' => [
                'type'       => 'VARCHAR',
                'constraint' => 64,
                'null'       => true,
                'after'      => 'role_id',
            ],
            'must_change_password' => [
                'type'       => 'TINYINT',
                'constraint' => 1,
                'default'    => 0,
                'after'      => 'password_changed_at',
            ],
            'created_by' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
                'after'    => 'avatar',
            ],
        ]);

        $this->db->query('ALTER TABLE admin_users ADD UNIQUE KEY uniq_admin_users_user_id (user_id)');
    }

    public function down()
    {
        $this->db->query('ALTER TABLE admin_users DROP INDEX uniq_admin_users_user_id');

        $this->forge->dropColumn('admin_users', [
            'user_id',
            'must_change_password',
            'created_by',
        ]);
    }
}
