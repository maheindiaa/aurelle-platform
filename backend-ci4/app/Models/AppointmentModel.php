<?php

namespace App\Models;

use CodeIgniter\Model;

class AppointmentModel extends Model
{
    protected $table            = 'appointments';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $protectFields    = true;

    protected $allowedFields = [
        'store_id',
        'appointment_number',
        'customer_id',
        'boutique_location_id',
        'customer_name',
        'customer_email',
        'customer_phone',
        'experience_type',
        'consultation_type',
        'appointment_date',
        'appointment_time',
        'customer_message',
        'status',
    ];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
}
