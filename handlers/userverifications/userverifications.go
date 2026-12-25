// Package userverifications lets a platform admin verify a user's email by hand.
package userverifications

import (
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	if !user.HasVerifiedEmail() {
		if err := model.Update(r, &user, db.Values{"email_verified_at": date.Now(r)}); err != nil {
			return web.Fail(err)
		}
	}
	inertia.Flash(r, "status", "Email pengguna berhasil diverifikasi.")

	return web.Back()
}
