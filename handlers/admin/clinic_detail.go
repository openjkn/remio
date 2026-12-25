package admin

import (
	"fmt"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

type clinicDoctor struct {
	UserID         int64   `json:"user_id"`
	ProfileID      int64   `json:"profile_id"`
	Name           string  `json:"name"`
	SpecialistName *string `json:"specialist_name"`
	RecordsCount   int     `json:"records_count"`
}

func ShowClinic(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Load(r, &clinic, "owner"); err != nil {
		return web.Fail(err)
	}
	quota, err := actions.ClinicRMQuota(r, clinic.ID)
	if err != nil {
		return web.Fail(err)
	}
	doctors, err := db.Select[clinicDoctor](r, `
		SELECT u.id AS user_id, dp.id AS profile_id, u.name, s.name AS specialist_name,
		       (SELECT COUNT(*) FROM medical_records mr WHERE mr.doctor_id = u.id) AS records_count
		FROM clinic_members cm
		INNER JOIN users u ON u.id = cm.user_id
		INNER JOIN doctor_profiles dp ON dp.user_id = u.id
		LEFT JOIN specialists s ON s.id = dp.specialist_id
		WHERE cm.clinic_id = ?
		ORDER BY u.name`, clinic.ID)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/ClinicShow", inertia.Props{
		"clinic":       clinic,
		"recordsCount": quota.RecordsCount,
		"doctors":      doctors,
	})
}

func ResetClinicRecords(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}
	if err := actions.ResetClinicRecords(r, clinic.ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", fmt.Sprintf("Berhasil mereset Data RM klinik %s", clinic.Name))

	return web.Back()
}
