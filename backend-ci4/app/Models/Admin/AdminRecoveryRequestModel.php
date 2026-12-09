<?php

namespace App\Models\Admin;

use CodeIgniter\Model;

class AdminRecoveryRequestModel extends Model
{
    protected $table            = 'admin_recovery_requests';
    protected $primaryKey       = 'id';
    protected $returnType       = 'array';
    protected $useAutoIncrement = true;

    protected $allowedFields = [
        'request_reference',
        'request_type',
        'admin_user_id',
        'store_id',
        'submitted_user_id',
        'submitted_name',
        'submitted_contact',
        'submitted_store_name',
        'verification_note',
        'status',
        'reviewed_by',
        'reviewed_at',
        'review_notes',
        'reset_token_hash',
        'reset_token_expires_at',
        'reset_token_used_at',
        'ip_address',
        'user_agent',
    ];

    protected $useTimestamps = true;
    protected $createdField  = 'created_at';
    protected $updatedField  = 'updated_at';
}
