<?php

namespace App\Models;

use CodeIgniter\Model;

class CustomerAddressModel extends Model
{
    protected $table            = 'customer_addresses';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    protected $useAutoIncrement = true;

    protected $allowedFields = [
        'store_id',
        'customer_id',
        'full_name',
        'phone',
        'address_type',
        'house',
        'street',
        'landmark',
        'city',
        'state',
        'pincode',
        'country',
        'is_default',
    ];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
}
