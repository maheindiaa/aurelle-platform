<?php

namespace App\Models\Admin;

use CodeIgniter\Model;

class AdminAuthOtpModel extends Model
{
    protected $table            = 'admin_auth_otps';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    protected $useAutoIncrement = true;

    protected $protectFields = true;

    protected $allowedFields = [
        'admin_id',
        'email',
        'purpose',
        'otp_hash',
        'expires_at',
        'attempts',
        'consumed_at',
        'created_at',
    ];

    protected $useTimestamps = false;
}
