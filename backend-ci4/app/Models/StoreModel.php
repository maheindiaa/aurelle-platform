<?php

namespace App\Models;

use CodeIgniter\Model;

class StoreModel extends Model
{
    protected $table            = 'stores';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    protected $useAutoIncrement = true;

    protected $allowedFields = [
        'name',
        'slug',
        'legal_name',
        'tagline',
        'email',
        'phone',
        'whatsapp',
        'address',
        'city',
        'state',
        'postal_code',
        'country',
        'currency',
        'timezone',
        'logo',
        'favicon',
        'status',
    ];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';

    protected $useSoftDeletes = true;
    protected $deletedField   = 'deleted_at';
}
