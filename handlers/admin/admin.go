package admin

import (
	"context"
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

type TopupClinic struct {
	Amount int64 `json:"amount"`
	Cost   int64 `json:"cost"`
}

func (f *TopupClinic) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Amount, rule.Required, rule.Min(1)),
	)
}

type StoreAnnouncement struct {
	Title string `json:"title"`
	Body  string `json:"body"`
}

func (f *StoreAnnouncement) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(255)),
		rule.Field(&f.Body, rule.Required, rule.Max(4000)),
	)
}

type StoreDiagnosis struct {
	Code     string `json:"code"`
	RootCode string `json:"root_code"`
	Name     string `json:"name"`
}

func (f *StoreDiagnosis) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Required, rule.Max(15), model.Unique[models.Diagnosis]()),
		rule.Field(&f.RootCode, rule.Max(15)),
		rule.Field(&f.Name, rule.Required, rule.Max(500)),
	)
}

type StoreSpecialist struct {
	Name string `json:"name"`
}

func (f *StoreSpecialist) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255), model.Unique[models.Specialist]()),
	)
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	usersCount, err := model.Query[models.User]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	clinicsCount, err := model.Query[models.Clinic]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	patientsCount, err := model.Query[models.Patient]().Count(r)
	if err != nil {
		return web.Fail(err)
	}

	clinics, err := model.Query[models.Clinic]().OrderByDesc("id").Limit(30).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	announcements, err := model.Query[models.Announcement]().OrderByDesc("id").Limit(20).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	diagnoses, err := model.Query[models.Diagnosis]().OrderBy("code").Limit(30).Get(r)
	if err != nil {
		return web.Fail(err)
	}
	specialists, err := model.Query[models.Specialist]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Index", inertia.Props{
		"stats": map[string]int{
			"users":    usersCount,
			"clinics":  clinicsCount,
			"patients": patientsCount,
		},
		"clinics":       clinics,
		"announcements": announcements,
		"diagnoses":     diagnoses,
		"specialists":   specialists,
	})
}

func Topup(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[TopupClinic]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	err = db.Transaction(r, func(ctx context.Context) error {
		credit := models.ClinicCredit{
			ClinicID: clinic.ID,
			UserID:   &user.ID,
			Amount:   form.Amount,
			Cost:     form.Cost,
		}
		if err := model.Create(ctx, &credit); err != nil {
			return err
		}

		return model.Update(ctx, &clinic, db.Values{
			"max_rm": clinic.MaxRM + form.Amount,
		})
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Kuota RM klinik berhasil ditambahkan.")

	return web.Back()
}

func CreateAnnouncement(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreAnnouncement]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	item := models.Announcement{
		Title:     strings.TrimSpace(form.Title),
		Body:      strings.TrimSpace(form.Body),
		IsActive:  true,
		CreatedBy: &user.ID,
	}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pengumuman berhasil diterbitkan.")

	return web.Back()
}

func CreateDiagnosis(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreDiagnosis]()
	if err != nil {
		return web.Fail(err)
	}

	item := models.Diagnosis{
		Code:     strings.ToUpper(strings.TrimSpace(form.Code)),
		RootCode: cleanOpt(&form.RootCode),
		Name:     strings.TrimSpace(form.Name),
	}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Master diagnosis ICD-10 ditambahkan.")

	return web.Back()
}

func CreateSpecialist(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreSpecialist]()
	if err != nil {
		return web.Fail(err)
	}

	item := models.Specialist{
		Name: strings.TrimSpace(form.Name),
	}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Master spesialisasi ditambahkan.")

	return web.Back()
}
