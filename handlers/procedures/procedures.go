package procedures

import (
	"net/http"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type Filter struct {
	Q string `json:"q"`
}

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

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Procedure]().
		Where("clinic_id", "=", *user.CurrentClinicID)
	if q := strings.TrimSpace(filters.Q); q != "" {
		query = query.WhereLike("name", "%"+q+"%", false)
	}

	procedures, err := query.OrderBy("name").Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("procedures/Index", inertia.Props{
		"procedures": procedures.WithQueryString(),
		"filters":    filters,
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

func Update(r *web.Request) *web.Response {
	proc, err := model.FromRoute[models.Procedure](r, "procedure")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageProcedure(&proc)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ProcedureForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &proc, db.Values{
		"name":          strings.TrimSpace(form.Name),
		"doctor_fee":    form.DoctorFee,
		"assistant_fee": form.AssistantFee,
		"is_mandatory":  form.IsMandatory,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data tindakan berhasil diperbarui.")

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
	if proc.IsMandatory {
		inertia.Flash(r, "status", "Tindakan wajib tidak dapat dihapus.")
		return web.Back()
	}

	used, err := db.Table("medical_record_procedures").Where("procedure_id", "=", proc.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if used {
		inertia.Flash(r, "status", "Data tindakan tidak dapat dihapus karena sudah digunakan pada rekam medis.")
		return web.Back()
	}

	if err := model.Delete(r, &proc); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data tindakan berhasil dihapus.")

	return web.Back()
}
