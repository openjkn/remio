package sessions

import (
	"errors"
	"log/slog"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/rate"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type Login struct {
	Login    string `json:"login" transform:"lowercase"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

func (f *Login) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Login, rule.Required, rule.Max(255)),
		rule.Field(&f.Password, rule.Required),
	)
}

func Create(r *web.Request) *web.Response {
	announcements, err := model.Query[models.Announcement]().
		Where("is_active", "=", true).
		OrderByDesc("id").
		Limit(10).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("auth/Login", inertia.Props{
		"announcements":    announcements,
		"canResetPassword": true,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[Login]()
	if err != nil {
		return web.Fail(err)
	}

	limit := rate.PerMinute(5)
	key := "login:" + strings.ToLower(form.Login) + "|" + r.IP()

	if _, err := rate.Check(r, key, limit); err != nil {
		if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
			return web.Fail(tooMany.On("login", "Terlalu banyak percobaan masuk. Silakan coba lagi nanti."))
		}

		return web.Fail(err)
	}

	user, err := auth.Validate[models.User](r, form.Login, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	if user == nil {
		_ = rate.Hit(r, key, limit)
		slog.InfoContext(r, "failed login", "login", form.Login)

		return web.Invalid("login", "Email/username atau kata sandi tidak sesuai.")
	}
	if user.IsSuspended() {
		return web.Invalid("login", "Akun ini sedang ditangguhkan.")
	}

	if err := auth.Login(r, user, form.Remember); err != nil {
		return web.Fail(err)
	}

	_ = rate.Clear(r, key)

	return auth.RedirectIntendedRoute("dashboard")
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)

	return web.Redirect("/")
}
