package admin

import (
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

type AnnouncementForm struct {
	Title    string `json:"title"`
	Body     string `json:"body"`
	IsActive *bool  `json:"is_active"`
}

func (f *AnnouncementForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(255)),
		rule.Field(&f.Body, rule.Required, rule.Max(4000)),
	)
}

func Announcements(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	announcements, err := model.Query[models.Announcement]().OrderByDesc("id").Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Announcements", inertia.Props{
		"announcements": announcements,
	})
}

func StoreAnnouncement(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[AnnouncementForm]()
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
	if form.IsActive != nil && !*form.IsActive {
		if err := model.Update(r, &item, db.Values{"is_active": false}); err != nil {
			return web.Fail(err)
		}
	}

	inertia.Flash(r, "status", "Pengumuman berhasil disimpan.")

	return web.Back()
}

func UpdateAnnouncement(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	item, err := model.FromRoute[models.Announcement](r, "announcement")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[AnnouncementForm]()
	if err != nil {
		return web.Fail(err)
	}

	values := db.Values{
		"title": strings.TrimSpace(form.Title),
		"body":  strings.TrimSpace(form.Body),
	}
	if form.IsActive != nil {
		values["is_active"] = *form.IsActive
	}
	if err := model.Update(r, &item, values); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pengumuman berhasil diperbarui.")

	return web.Back()
}

func DestroyAnnouncement(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	item, err := model.FromRoute[models.Announcement](r, "announcement")
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pengumuman berhasil dihapus.")

	return web.Back()
}
