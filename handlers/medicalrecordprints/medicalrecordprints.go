package medicalrecordprints

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

func Show(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := model.Load(r, &record,
		"clinic",
		"patient",
		"doctor",
		"diagnoses",
		"procedures.procedure",
		"medications.medication",
		"compounds.items.medication",
		"child_medications.medication",
	); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Print", inertia.Props{
		"record": record,
	})
}

func Prescription(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := model.Load(r, &record,
		"clinic",
		"patient",
		"doctor",
		"medications.medication",
		"compounds.items.medication",
	); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Prescription", inertia.Props{
		"record": record,
	})
}
