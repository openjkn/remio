// Package simulations lets a platform admin act as a doctor and switch back.
package simulations

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

// SessionKey holds the admin's user ID while the session simulates a doctor.
const SessionKey = "simulator_id"

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	doctor, err := model.FromRoute[models.DoctorProfile](r, "doctor")
	if err != nil {
		return web.Fail(err)
	}
	target, err := model.Find[models.User](r, doctor.UserID)
	if err != nil {
		return web.Fail(err)
	}
	if target.IsAdmin() || target.IsSuspended() {
		return web.Abort(http.StatusForbidden)
	}

	admin := models.CurrentUser(r)
	if err := auth.Login(r, &target, false); err != nil {
		return web.Fail(err)
	}
	r.Session().Put(SessionKey, admin.ID)
	inertia.ClearHistory(r)
	inertia.Flash(r, "status", "Berhasil mengganti sesi.")

	return web.RedirectRoute("dashboard")
}

func Destroy(r *web.Request) *web.Response {
	adminID, ok := r.Session().Pull[int64](SessionKey)
	if !ok {
		return web.Abort(http.StatusNotFound)
	}
	admin, err := model.Find[models.User](r, adminID)
	if err != nil {
		return web.Fail(err)
	}
	if !admin.IsAdmin() || admin.IsSuspended() {
		return web.Abort(http.StatusForbidden)
	}

	if err := auth.Login(r, &admin, false); err != nil {
		return web.Fail(err)
	}
	inertia.ClearHistory(r)
	inertia.Flash(r, "status", "Berhasil mengganti sesi.")

	return web.RedirectRoute("admin.doctors.index")
}
