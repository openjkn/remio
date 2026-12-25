package prescriptions

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

type PrescriptionForm struct {
	Medications []actions.MedicationInput `json:"medications"`
	Compounds   []actions.CompoundInput   `json:"compounds"`
	Action      string                    `json:"action"`
	Finish      bool                      `json:"finish"`
}

func (f *PrescriptionForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Action, rule.Max(20)),
	)
}

func Show(r *web.Request) *web.Response {
	visit, err := model.FromRoute[models.Visit](r, "visit")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewVisit(&visit)); err != nil {
		return web.Fail(err)
	}

	if err := model.Load(r, &visit, "patient"); err != nil {
		return web.Fail(err)
	}

	record, err := findVisitRecord(r, visit)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return web.Abort(http.StatusNotFound)
		}
		return web.Fail(err)
	}
	if err := model.Load(r, &record,
		"patient",
		"doctor",
		"diagnoses",
		"medications.medication",
		"compounds.items.medication",
	); err != nil {
		return web.Fail(err)
	}

	medications, err := model.Query[models.Medication]().
		Where("clinic_id", "=", visit.ClinicID).
		OrderBy("brand_name").
		Limit(5000).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("prescriptions/Show", inertia.Props{
		"visit":       visit,
		"record":      record,
		"medications": medications,
	})
}

func Update(r *web.Request) *web.Response {
	visit, err := model.FromRoute[models.Visit](r, "visit")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewVisit(&visit)); err != nil {
		return web.Fail(err)
	}

	record, err := findVisitRecord(r, visit)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return web.Abort(http.StatusNotFound)
		}
		return web.Fail(err)
	}

	if record.Locked {
		return web.Invalid("medications", "Rekam medis sudah dikunci dan tidak dapat diubah.")
	}

	form, err := r.Validate[PrescriptionForm]()
	if err != nil {
		return web.Fail(err)
	}

	action := strings.TrimSpace(form.Action)
	if form.Finish {
		action = actions.RecordActionFinish
	}
	if action == "" {
		action = "save"
	}

	user := models.CurrentUser(r)
	if err := actions.SavePrescription(r, user, &record, actions.PrescriptionInput{
		Medications: form.Medications,
		Compounds:   form.Compounds,
		Action:      action,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data resep pasien berhasil disimpan.")

	if action == actions.RecordActionFinish {
		return web.Redirect("/visits?stage=pharmacy")
	}

	return web.Back()
}

func findVisitRecord(r *web.Request, visit models.Visit) (models.MedicalRecord, error) {
	return model.Query[models.MedicalRecord]().
		Where("visit_id", "=", visit.ID).
		Where("clinic_id", "=", visit.ClinicID).
		First(r)
}
