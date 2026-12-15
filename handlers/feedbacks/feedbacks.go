package feedbacks

import (
	"strings"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreFeedback struct {
	Category string `json:"category"`
	Message  string `json:"message"`
}

func (f *StoreFeedback) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Category, rule.Required, rule.Max(100)),
		rule.Field(&f.Message, rule.Required, rule.Max(2000)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	query := model.Query[models.Feedback]().
		With("user", "replies", "replies.user").
		OrderByDesc("id")
	if !user.IsAdmin() {
		query = query.Where("user_id", "=", user.ID)
	}

	feedbacks, err := query.Limit(50).Get(r)
	if err != nil {
		return web.Fail(err)
	}

	announcements, err := model.Query[models.Announcement]().
		Where("is_active", "=", true).
		OrderByDesc("id").
		Limit(10).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("feedbacks/Index", inertia.Props{
		"feedbacks":     feedbacks,
		"announcements": announcements,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreFeedback]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	fb := models.Feedback{
		ClinicID: user.CurrentClinicID,
		UserID:   user.ID,
		Category: strings.TrimSpace(form.Category),
		Message:  strings.TrimSpace(form.Message),
		Status:   "open",
	}
	if err := model.Create(r, &fb); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Masukan Anda berhasil dikirim.")

	return web.Back()
}
