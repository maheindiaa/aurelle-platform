<?php

namespace App\Services\Admin;

class StoreRoleService
{
    public const STORE_ADMIN_SLUG = 'store-admin';

    /**
     * Default permission set for Store Admin users.
     *
     * @return list<string>
     */
    public static function defaultPermissions(): array
    {
        return [
            'store.dashboard.view',
            'store.products.view',
            'store.products.create',
            'store.products.edit',
            'store.categories.view',
            'store.categories.manage',
            'store.collections.view',
            'store.collections.manage',
            'store.inventory.view',
            'store.inventory.adjust',
            'store.orders.view',
            'store.orders.update_status',
            'store.customers.view',
            'store.appointments.view',
            'store.appointments.update_status',
            'store.reports.view',
            'store.account.manage',
        ];
    }

    /**
     * Ensure the 'store-admin' role exists for the given store ID and return the role row.
     */
    public static function ensureStoreAdminRole(int $storeId): ?array
    {
        $db = db_connect();
        $role = $db->table('roles')
            ->where('store_id', $storeId)
            ->where('slug', self::STORE_ADMIN_SLUG)
            ->get()
            ->getRowArray();

        if ($role) {
            return $role;
        }

        $now = date('Y-m-d H:i:s');
        $db->table('roles')->insert([
            'store_id'    => $storeId,
            'name'        => 'Store Admin',
            'slug'        => self::STORE_ADMIN_SLUG,
            'description' => 'Store-scoped boutique operations manager',
            'permissions' => json_encode(self::defaultPermissions()),
            'is_system'   => 1,
            'created_at'  => $now,
            'updated_at'  => $now,
        ]);

        return $db->table('roles')
            ->where('store_id', $storeId)
            ->where('slug', self::STORE_ADMIN_SLUG)
            ->get()
            ->getRowArray() ?: null;
    }

    /**
     * Parse permissions JSON safely and verify a permission key.
     */
    public static function hasPermission($permissionsRaw, string $required): bool
    {
        $permissions = is_array($permissionsRaw)
            ? $permissionsRaw
            : (json_decode((string) $permissionsRaw, true) ?: []);

        if (in_array('*', $permissions, true) || in_array($required, $permissions, true)) {
            return true;
        }

        $parts = explode('.', $required);
        if (count($parts) >= 2 && in_array($parts[0] . '.' . $parts[1] . '.*', $permissions, true)) {
            return true;
        }

        return false;
    }
}
