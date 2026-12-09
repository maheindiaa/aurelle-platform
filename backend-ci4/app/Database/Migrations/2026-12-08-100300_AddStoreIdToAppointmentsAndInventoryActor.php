<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddStoreIdToAppointmentsAndInventoryActor extends Migration
{
    public function up()
    {
        $this->forge->addColumn('boutique_locations', [
            'store_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
                'after'    => 'id',
            ],
        ]);

        $this->db->query('ALTER TABLE boutique_locations ADD KEY idx_boutiques_store_id (store_id)');
        $this->db->query('ALTER TABLE boutique_locations ADD CONSTRAINT fk_boutiques_store FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE SET NULL ON UPDATE CASCADE');

        $this->forge->addColumn('appointments', [
            'store_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
                'after'    => 'id',
            ],
        ]);

        $this->db->query('ALTER TABLE appointments ADD KEY idx_appointments_store_id (store_id)');
        $this->db->query('ALTER TABLE appointments ADD CONSTRAINT fk_appointments_store FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE SET NULL ON UPDATE CASCADE');

        $this->forge->addColumn('inventory_movements', [
            'admin_user_id' => [
                'type'     => 'BIGINT',
                'unsigned' => true,
                'null'     => true,
                'after'    => 'store_id',
            ],
        ]);

        $this->db->query('ALTER TABLE inventory_movements ADD KEY idx_inv_movements_admin (admin_user_id)');
        $this->db->query('ALTER TABLE inventory_movements ADD CONSTRAINT fk_inv_movements_admin FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE SET NULL ON UPDATE CASCADE');
    }

    public function down()
    {
        $this->db->query('ALTER TABLE inventory_movements DROP FOREIGN KEY fk_inv_movements_admin');
        $this->db->query('ALTER TABLE inventory_movements DROP INDEX idx_inv_movements_admin');
        $this->forge->dropColumn('inventory_movements', 'admin_user_id');

        $this->db->query('ALTER TABLE appointments DROP FOREIGN KEY fk_appointments_store');
        $this->db->query('ALTER TABLE appointments DROP INDEX idx_appointments_store_id');
        $this->forge->dropColumn('appointments', 'store_id');

        $this->db->query('ALTER TABLE boutique_locations DROP FOREIGN KEY fk_boutiques_store');
        $this->db->query('ALTER TABLE boutique_locations DROP INDEX idx_boutiques_store_id');
        $this->forge->dropColumn('boutique_locations', 'store_id');
    }
}
