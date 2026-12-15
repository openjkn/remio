package visitqueues

import (
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type UpdateStatus struct {
	Status string `json:"status"`
}

func (f *UpdateStatus) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Status, rule.Required),
	)
}

func Update(r *web.Request) *web.Response {
	visit, err := model.FromRoute[models.Visit](r, "visit")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.UpdateVisit(&visit)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateStatus]()
	if err != nil {
		return web.Fail(err)
	}

	switch form.Status {
	case models.VisitStatusQueued,
		models.VisitStatusExamining,
		models.VisitStatusPharmacy,
		models.VisitStatusBilling,
		models.VisitStatusCompleted,
		models.VisitStatusCancelled:
	default:
		return web.Invalid("status", "Status antrian tidak valid.")
	}

	values := db.Values{"status": form.Status}
	if form.Status == models.VisitStatusCompleted {
		values["completed_at"] = date.Now(r)
	}

	if err := model.Update(r, &visit, values); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Status antrian diperbarui.")

	return web.Back()
}
