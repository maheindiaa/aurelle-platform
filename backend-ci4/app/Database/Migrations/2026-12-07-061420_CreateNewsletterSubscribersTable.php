<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateNewsletterSubscribersTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'BIGINT',
                'unsigned'       => true,
                'auto_increment' => true,
            ],
            'email' => [
                'type'       => 'VARCHAR',
                'constraint' => 191,
            ],
            'status' => [
                'type'       => 'ENUM',
                'constraint' => ['active', 'unsubscribed'],
                'default'    => 'active',
            ],
            'subscribed_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'unsubscribed_at' => [
                'type' => 'DATETIME',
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
        $this->forge->addUniqueKey('email');
        $this->forge->createTable('newsletter_subscribers', true);
    }

    public function down()
    {
        $this->forge->dropTable('newsletter_subscribers', true);
    }
}
