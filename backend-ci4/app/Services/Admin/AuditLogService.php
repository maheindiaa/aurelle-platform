<?php

namespace App\Services\Admin;

use App\Models\Admin\AdminAuditLogModel;
use CodeIgniter\HTTP\RequestInterface;

class AuditLogService
{
    /**
     * Record an administrative or security audit event.
     * Sensitive fields (passwords, tokens, hashes) must never be passed in metadata.
     */
    public static function record(
        string $action,
        ?int $adminUserId = null,
        ?int $storeId = null,
        ?string $actorRole = null,
        ?string $entityType = null,
        ?int $entityId = null,
        ?string $description = null,
        array $metadata = [],
        ?RequestInterface $request = null
    ): void {
        try {
            $req = $request ?? service('request');
            $ip = method_exists($req, 'getIPAddress') ? $req->getIPAddress() : null;
            $ua = method_exists($req, 'getUserAgent')
                ? substr((string) $req->getUserAgent()->getAgentString(), 0, 255)
                : null;

            (new AdminAuditLogModel())->insert([
                'admin_user_id' => $adminUserId,
                'store_id'      => $storeId,
                'actor_role'    => $actorRole,
                'action'        => substr($action, 0, 100),
                'entity_type'   => $entityType ? substr($entityType, 0, 64) : null,
                'entity_id'     => $entityId,
                'description'   => $description ? substr($description, 0, 255) : null,
                'metadata'      => !empty($metadata) ? json_encode($metadata) : null,
                'ip_address'    => $ip ? substr($ip, 0, 45) : null,
                'user_agent'    => $ua ?: null,
                'created_at'    => date('Y-m-d H:i:s'),
            ]);
        } catch (\Throwable $e) {
            log_message('error', 'AuditLogService failed: ' . $e->getMessage());
        }
    }
}
