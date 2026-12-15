package procedures

import (
	"net/http"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type ProcedureForm struct {
	Name         string `json:"name"`
	DoctorFee    int64  `json:"doctor_fee"`
	AssistantFee int64  `json:"assistant_fee"`
	IsMandatory  bool   `json:"is_mandatory"`
}

func (f *ProcedureForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	procedures, err := model.Query[models.Procedure]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("procedures/Index", inertia.Props{
		"procedures": procedures,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	form, err := r.Validate[ProcedureForm]()
	if err != nil {
		return web.Fail(err)
	}

	proc := models.Procedure{
		ClinicID:     *user.CurrentClinicID,
		Name:         strings.TrimSpace(form.Name),
		DoctorFee:    form.DoctorFee,
		AssistantFee: form.AssistantFee,
		IsMandatory:  form.IsMandatory,
	}
	if err := model.Create(r, &proc); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data tindakan berhasil ditambahkan.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	proc, err := model.FromRoute[models.Procedure](r, "procedure")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageProcedure(&proc)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &proc); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data tindakan berhasil dihapus.")

	return web.Back()
}
