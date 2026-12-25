package soaptemplates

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

type StoreTemplate struct {
	Name       string `json:"name"`
	Subjective string `json:"subjective"`
	Objective  string `json:"objective"`
	Assessment string `json:"assessment"`
	Plan       string `json:"plan"`
}

func (f *StoreTemplate) Rules() validation.Rules {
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

	query := model.Query[models.SoapTemplate]().
		Where("clinic_id", "=", *user.CurrentClinicID)
	if !user.IsAdmin() {
		query = query.WhereRaw("(user_id = ? OR user_id IS NULL)", user.ID)
	}
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereGroup(func(b *model.Builder[models.SoapTemplate]) *model.Builder[models.SoapTemplate] {
			return b.WhereLike("name", like, false).
				OrWhereLike("subjective", like, false).
				OrWhereLike("objective", like, false).
				OrWhereLike("assessment", like, false).
				OrWhereLike("plan", like, false)
		})
	}

	templates, err := query.OrderByDesc("id").Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("soap-templates/Index", inertia.Props{
		"templates": templates.WithQueryString(),
		"filters":   filters,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	form, err := r.Validate[StoreTemplate]()
	if err != nil {
		return web.Fail(err)
	}

	tpl := models.SoapTemplate{
		ClinicID:   *user.CurrentClinicID,
		UserID:     &user.ID,
		Name:       strings.TrimSpace(form.Name),
		Subjective: opt(form.Subjective),
		Objective:  opt(form.Objective),
		Assessment: opt(form.Assessment),
		Plan:       opt(form.Plan),
	}
	if err := model.Create(r, &tpl); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Template SOAP berhasil disimpan.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	tpl, err := model.FromRoute[models.SoapTemplate](r, "template")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageSoapTemplate(&tpl)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreTemplate]()
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &tpl, db.Values{
		"name":       strings.TrimSpace(form.Name),
		"subjective": opt(form.Subjective),
		"objective":  opt(form.Objective),
		"assessment": opt(form.Assessment),
		"plan":       opt(form.Plan),
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Template SOAP berhasil diperbarui.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	tpl, err := model.FromRoute[models.SoapTemplate](r, "template")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageSoapTemplate(&tpl)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &tpl); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Template SOAP dihapus.")

	return web.Back()
}

func opt(s string) *string {
	t := strings.TrimSpace(s)
	if t == "" {
		return nil
	}
	return &t
}
