package patientresumes

import (
	"strconv"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

func Show(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", patient.ClinicID).
		Where("patient_id", "=", patient.ID)

	if user := models.CurrentUser(r); !user.IsAdmin() {
		query = query.WhereRaw("(doctor_id = ? OR doctor_id IS NULL)", user.ID)
	}
	if raw := strings.TrimSpace(r.URL.Query().Get("record_id")); raw != "" {
		if id, err := strconv.ParseInt(raw, 10, 64); err == nil {
			query = query.Where("id", "=", id)
		}
	}

	records, err := query.
		With("doctor", "diagnoses", "procedures", "medications.medication", "compounds.items.medication").
		OrderBy("id").
		Limit(200).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	clinic, err := model.Find[models.Clinic](r, patient.ClinicID)
	if err != nil {
		return web.Fail(err)
	}

	schedules, err := model.Query[models.PatientSchedule]().
		Where("clinic_id", "=", patient.ClinicID).
		Where("patient_id", "=", patient.ID).
		Where("status", "=", models.ScheduleStatusScheduled).
		OrderBy("next_visit").
		Limit(1).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}
	var nextSchedule *models.PatientSchedule
	if len(schedules) > 0 {
		nextSchedule = &schedules[0]
	}

	return inertia.Render("patients/Resume", inertia.Props{
		"patient":      patient,
		"clinic":       clinic,
		"records":      records,
		"nextSchedule": nextSchedule,
	})
}
