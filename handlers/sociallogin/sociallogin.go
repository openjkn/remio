package sociallogin

import (
	"cmp"
	"context"
	"database/sql"
	"errors"

	"go.laravel.com/auth"
	"go.laravel.com/auth/social"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Redirect(r *web.Request) *web.Response {
	return social.Redirect(r, social.Provider(r.PathValue("provider")))
}

func Callback(r *web.Request) *web.Response {
	currentUser := models.CurrentUser(r)
	profile, err := social.User(r, social.Provider(r.PathValue("provider")))
	if errors.Is(err, social.ErrDenied) {
		inertia.Flash(r, "status", "Proses masuk dibatalkan.")
		if currentUser != nil {
			return web.RedirectRoute("security.edit")
		}

		return web.RedirectRoute("login")
	}
	if err != nil {
		return web.Fail(err)
	}

	if currentUser != nil {
		return linkExistingUser(r, currentUser, profile)
	}

	user, err := findOrCreateUser(r, profile)
	if err != nil {
		return web.Fail(err)
	}
	if user == nil {
		inertia.Flash(r, "status", "Kami tidak dapat mengonfirmasi alamat email Anda dari penyedia layanan.")

		return web.RedirectRoute("login")
	}
	if user.IsSuspended() {
		inertia.Flash(r, "status", "Akun ini sedang ditangguhkan.")

		return web.RedirectRoute("login")
	}

	if err := auth.Login(r, user, true); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}

func linkExistingUser(r *web.Request, currentUser *models.User, profile *social.Profile) *web.Response {
	existing, err := model.Query[models.User]().
		Where("provider", "=", profile.Provider).
		Where("provider_id", "=", profile.ID).
		First(r)
	if err == nil && existing.ID != currentUser.ID {
		inertia.Flash(r, "status", "Akun Google tersebut sudah terhubung ke pengguna lain.")
		return web.RedirectRoute("security.edit")
	}
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return web.Fail(err)
	}

	values := db.Values{
		"provider":    profile.Provider,
		"provider_id": profile.ID,
	}
	if profile.Avatar != "" && currentUser.Avatar == nil {
		values["avatar"] = profile.Avatar
	}
	if err := model.Update(r, currentUser, values); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Akun Google berhasil dihubungkan.")

	return web.RedirectRoute("security.edit")
}

func findOrCreateUser(ctx context.Context, profile *social.Profile) (*models.User, error) {
	linked, err := model.Query[models.User]().
		Where("provider", "=", profile.Provider).
		Where("provider_id", "=", profile.ID).
		First(ctx)
	if err == nil {
		if profile.Avatar != "" && (linked.Avatar == nil || *linked.Avatar != profile.Avatar) {
			_ = model.Update(ctx, &linked, db.Values{"avatar": profile.Avatar})
		}

		return &linked, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return nil, err
	}

	email := profile.VerifiedEmail()
	if email == "" {
		return nil, nil
	}

	user, err := model.Query[models.User]().Where("email", "=", email).First(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		now := date.Now(ctx)
		var avatar *string
		if profile.Avatar != "" {
			avatar = &profile.Avatar
		}

		user = models.User{
			Name:            cmp.Or(profile.Name, profile.Nickname, email),
			Email:           email,
			EmailVerifiedAt: &now,
			Provider:        &profile.Provider,
			ProviderID:      &profile.ID,
			Avatar:          avatar,
			Role:            models.UserRoleMember,
		}
		if err := model.Create(ctx, &user); err != nil {
			return nil, err
		}

		if _, err := actions.CreateClinicForUser(ctx, &user, ""); err != nil {
			return nil, err
		}

		return &user, nil
	}
	if err != nil {
		return nil, err
	}

	if user.EmailVerifiedAt == nil {
		values := db.Values{"password": nil, "email_verified_at": date.Now(ctx)}
		if err := model.Update(ctx, &user, values); err != nil {
			return nil, err
		}
	}
	if user.Provider == nil {
		values := db.Values{"provider": profile.Provider, "provider_id": profile.ID}
		if profile.Avatar != "" && user.Avatar == nil {
			values["avatar"] = profile.Avatar
		}
		if err := model.Update(ctx, &user, values); err != nil {
			return nil, err
		}
	}

	return &user, nil
}
