package registrations

import (
	"go.laravel.com/auth"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type SignUp struct {
	Name       string `json:"name"`
	Username   string `json:"username" transform:"lowercase"`
	Email      string `json:"email" transform:"lowercase"`
	ClinicName string `json:"clinic_name"`
	Password   string `json:"password"`
	Terms      bool   `json:"terms"`
}

func (f *SignUp) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Username, rule.Required, rule.Min(3), rule.Max(50), model.Unique[models.User]()),
		rule.Field(&f.Email, rule.Required, rule.Email, model.Unique[models.User]()),
		rule.Field(&f.ClinicName, rule.Max(255)),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password, rule.Confirmed),
	)
}

func Create(r *web.Request) *web.Response {
	return inertia.Render("auth/Register")
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[SignUp]()
	if err != nil {
		return web.Fail(err)
	}
	if !form.Terms {
		return web.Invalid("terms", "Anda harus menyetujui Syarat & Ketentuan.")
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	user := models.User{
		Username: &form.Username,
		Name:     form.Name,
		Email:    form.Email,
		Password: &hashed,
		Role:     models.UserRoleMember,
	}
	if err := model.Create(r, &user); err != nil {
		return web.Fail(err)
	}

	if _, err := actions.CreateClinicForUser(r, &user, form.ClinicName); err != nil {
		return web.Fail(err)
	}

	if err := auth.Login(r, &user, false); err != nil {
		return web.Fail(err)
	}

	if err := auth.SendVerificationLink(r, &user); err != nil {
		return web.Fail(err)
	}

	return web.RedirectRoute("dashboard")
}
