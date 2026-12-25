package clinics

import (
	"fmt"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
	"app/services"
)

type CreateClinic struct {
	Name string `json:"name"`
}

func (f *CreateClinic) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
	)
}

type UpdateClinic struct {
	Name         string  `json:"name"`
	Phone        *string `json:"phone"`
	Address      *string `json:"address"`
	HeadOfClinic *string `json:"head_of_clinic"`
}

func (UpdateClinic) Authorize(r *web.Request) error {
	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return err
	}

	return auth.Authorize(r, policies.UpdateClinic(&clinic))
}

func (f *UpdateClinic) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Phone, rule.Max(50)),
		rule.Field(&f.Address, rule.Max(1000)),
		rule.Field(&f.HeadOfClinic, rule.Max(255)),
	)
}

type UpdateClinicLogo struct {
	Logo *web.Upload `json:"logo"`
}

func (UpdateClinicLogo) Authorize(r *web.Request) error {
	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return err
	}

	return auth.Authorize(r, policies.UpdateClinic(&clinic))
}

func (f *UpdateClinicLogo) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Logo, rule.Required, rule.File, rule.Mimes("image/jpeg", "image/png", "image/webp"), rule.Max(5120)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	memberships, err := model.Query[models.ClinicMember]().
		Where("user_id", "=", user.ID).
		With("clinic").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var currentClinic *models.Clinic
	for _, m := range memberships {
		if m.Clinic == nil {
			continue
		}
		if currentClinic == nil {
			c := *m.Clinic
			currentClinic = &c
		}
		if user.CurrentClinicID != nil && m.Clinic.ID == *user.CurrentClinicID {
			c := *m.Clinic
			currentClinic = &c
			break
		}
	}

	canManage := false
	if currentClinic != nil {
		allowed, err := auth.Can(r, policies.UpdateClinic(currentClinic))
		if err != nil {
			return web.Fail(err)
		}
		canManage = allowed
	}

	return inertia.Render("settings/Clinics", inertia.Props{
		"clinic":      currentClinic,
		"canManage":   canManage,
		"memberships": memberships,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[CreateClinic]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if _, err := actions.CreateClinicForUser(r, user, form.Name); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Klinik baru berhasil dibuat dan diaktifkan.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateClinic]()
	if err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &clinic, db.Values{
		"name":           strings.TrimSpace(form.Name),
		"phone":          optStr(form.Phone),
		"address":        optStr(form.Address),
		"head_of_clinic": optStr(form.HeadOfClinic),
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data klinik berhasil diperbarui.")

	return web.Back()
}

func UploadLogo(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateClinicLogo]()
	if err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}

	oldURL := ""
	if clinic.LogoPath != nil {
		oldURL = *clinic.LogoPath
	}

	url, err := services.StoreSquareJPEG(r, form.Logo, "clinics", fmt.Sprintf("clinic_%d", clinic.ID), oldURL)
	if err != nil {
		return web.Invalid("logo", "Gagal memproses logo. Pastikan format JPG atau PNG valid.")
	}

	if err := model.Update(r, &clinic, db.Values{"logo_path": url}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Logo klinik berhasil diperbarui.")

	return web.Back()
}

func Switch(r *web.Request) *web.Response {
	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, policies.ViewClinic(&clinic)); err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if err := model.Update(r, user, db.Values{"current_clinic_id": clinic.ID}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Klinik aktif diubah ke "+clinic.Name+".")

	return web.Back()
}

func optStr(s *string) *string {
	if s == nil {
		return nil
	}
	t := strings.TrimSpace(*s)
	if t == "" {
		return nil
	}
	return &t
}
