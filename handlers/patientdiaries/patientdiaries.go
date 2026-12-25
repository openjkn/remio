package patientdiaries

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

func Index(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}

	diaries, err := model.Query[models.PatientDiary]().
		Where("patient_id", "=", patient.ID).
		OrderByDesc("created_at").
		Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("patients/Diary", inertia.Props{
		"patient": patient,
		"diaries": diaries,
	})
}
