package admin

import (
	"fmt"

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

const duplicateVisitsSQL = "SELECT visit_id FROM medical_records WHERE visit_id IS NOT NULL GROUP BY visit_id HAVING COUNT(*) > 1"

type DeleteDuplicateRecords struct {
	RecordIDs []int64 `json:"record_ids"`
}

func (f *DeleteDuplicateRecords) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.RecordIDs, rule.Required),
	)
}

func DuplicateRecords(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	visits, err := model.Query[models.Visit]().
		WhereRaw("id IN ("+duplicateVisitsSQL+")").
		With("clinic", "patient").
		OrderByDesc("id").
		Paginate(r, r.Page(10))
	if err != nil {
		return web.Fail(err)
	}

	visitIDs := make([]any, 0, len(visits.Items()))
	for _, visit := range visits.Items() {
		visitIDs = append(visitIDs, visit.ID)
	}
	records := []models.MedicalRecord{}
	if len(visitIDs) > 0 {
		records, err = model.Query[models.MedicalRecord]().
			WhereIn("visit_id", visitIDs).
			With("doctor", "diagnoses", "procedures", "medications", "compounds.items", "child_medications").
			OrderBy("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	return inertia.Render("admin/DuplicateRecords", inertia.Props{
		"visits":  visits,
		"records": records,
	})
}

func DestroyDuplicateRecords(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[DeleteDuplicateRecords]()
	if err != nil {
		return web.Fail(err)
	}

	ids := make([]any, 0, len(form.RecordIDs))
	for _, id := range form.RecordIDs {
		ids = append(ids, id)
	}
	records, err := model.Query[models.MedicalRecord]().
		WhereIn("id", ids).
		WhereRaw("visit_id IN (" + duplicateVisitsSQL + ")").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	recordIDs := make([]int64, 0, len(records))
	for _, record := range records {
		recordIDs = append(recordIDs, record.ID)
	}
	if err := actions.DeleteMedicalRecords(r, recordIDs...); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", fmt.Sprintf("%d rekam medis ganda berhasil dihapus.", len(recordIDs)))

	return web.Back()
}
