<?php

namespace App\Controllers\Api\StoreAdmin;

use App\Services\Admin\AuditLogService;
use App\Services\Admin\StoreRoleService;

class AppointmentController extends BaseStoreAdminController
{
    /**
     * GET /api/store-admin/appointments
     * Strictly scoped to appointments belonging to the Store Admin's assigned store.
     */
    public function index()
    {
        $ctx = $this->requireContext('store.appointments.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $status = trim((string) $this->request->getGet('status'));
        $consultation = trim((string) $this->request->getGet('consultation_type'));
        $search = trim((string) $this->request->getGet('search'));
        $from = trim((string) $this->request->getGet('from'));
        $to = trim((string) $this->request->getGet('to'));

        $builder = db_connect()->table('appointments a')
            ->select(
                'a.id, a.store_id, a.appointment_number, a.boutique_location_id, ' .
                'a.customer_name, a.customer_email, a.customer_phone, a.experience_type, ' .
                'a.consultation_type, a.appointment_date, a.appointment_time, a.customer_message, ' .
                'a.status, a.created_at, a.updated_at, bl.name AS boutique_name, bl.city AS boutique_city'
            )
            ->join('boutique_locations bl', 'bl.id = a.boutique_location_id', 'left')
            ->groupStart()
                ->where('a.store_id', $storeId)
                ->orWhere('bl.store_id', $storeId)
            ->groupEnd();

        if (in_array($status, ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'], true)) {
            $builder->where('a.status', $status);
        }

        if (in_array($consultation, ['in_store', 'virtual'], true)) {
            $builder->where('a.consultation_type', $consultation);
        }

        if ($search !== '') {
            $builder->groupStart()
                ->like('a.appointment_number', $search)
                ->orLike('a.customer_name', $search)
                ->orLike('a.customer_email', $search)
                ->orLike('a.customer_phone', $search)
                ->groupEnd();
        }

        if ($from !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
            $builder->where('a.appointment_date >=', $from);
        }
        if ($to !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
            $builder->where('a.appointment_date <=', $to);
        }

        $appointments = $builder
            ->orderBy('a.appointment_date', 'DESC')
            ->orderBy('a.appointment_time', 'DESC')
            ->get()
            ->getResultArray();

        return $this->jsonSuccess([
            'total' => count($appointments),
            'data'  => $appointments,
        ]);
    }

    /**
     * GET /api/store-admin/appointments/{id}
     */
    public function show($id)
    {
        $ctx = $this->requireContext('store.appointments.view');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $appointment = $this->findStoreAppointment((int) $id, $storeId);

        if (!$appointment) {
            return $this->jsonError('Appointment not found in your store.', 404);
        }

        return $this->jsonSuccess([
            'data' => $appointment,
        ]);
    }

    /**
     * PATCH /api/store-admin/appointments/{id}/status
     */
    public function updateStatus($id)
    {
        $ctx = $this->requireContext('store.appointments.update_status');
        if (!$ctx) {
            return $this->jsonError('Unauthorized.', 403);
        }

        $storeId = (int) $ctx['store_id'];
        $appointmentId = (int) $id;
        $appointment = $this->findStoreAppointment($appointmentId, $storeId);

        if (!$appointment) {
            return $this->jsonError('Appointment not found in your store.', 404);
        }

        $data = $this->readInput();
        $validation = service('validation');
        $validation->setRules([
            'status' => 'required|in_list[pending,confirmed,completed,cancelled,no_show]',
        ]);

        if (!$validation->run($data)) {
            return $this->jsonError('Invalid appointment status.', 422, ['errors' => $validation->getErrors()]);
        }

        $oldStatus = (string) $appointment['status'];
        $newStatus = (string) $data['status'];

        db_connect()->table('appointments')
            ->where('id', $appointmentId)
            ->update([
                'status'     => $newStatus,
                'updated_at' => date('Y-m-d H:i:s'),
            ]);

        AuditLogService::record(
            'appointment.status_updated',
            (int) $ctx['id'],
            $storeId,
            StoreRoleService::STORE_ADMIN_SLUG,
            'appointment',
            $appointmentId,
            "Appointment {$appointment['appointment_number']} status updated ({$oldStatus} -> {$newStatus}).",
            [
                'appointment_number' => $appointment['appointment_number'],
                'old_status'         => $oldStatus,
                'new_status'         => $newStatus,
            ],
            $this->request
        );

        return $this->jsonSuccess([
            'message'      => 'Appointment status updated successfully.',
            'status_value' => $newStatus,
        ]);
    }

    private function findStoreAppointment(int $id, int $storeId): ?array
    {
        return db_connect()->table('appointments a')
            ->select(
                'a.*, bl.name AS boutique_name, bl.city AS boutique_city, bl.address AS boutique_address'
            )
            ->join('boutique_locations bl', 'bl.id = a.boutique_location_id', 'left')
            ->where('a.id', $id)
            ->groupStart()
                ->where('a.store_id', $storeId)
                ->orWhere('bl.store_id', $storeId)
            ->groupEnd()
            ->get()
            ->getRowArray() ?: null;
    }
}
