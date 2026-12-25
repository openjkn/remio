package feedbackreplies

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

type StoreReply struct {
	Message string `json:"message"`
}

func (f *StoreReply) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Message, rule.Required, rule.Max(2000)),
	)
}

func Store(r *web.Request) *web.Response {
	fb, err := model.FromRoute[models.Feedback](r, "feedback")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewFeedback(&fb)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreReply]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	err = db.Transaction(r, func(ctx context.Context) error {
		reply := models.FeedbackReply{
			FeedbackID: fb.ID,
			UserID:     user.ID,
			IsAdmin:    user.IsAdmin(),
			Message:    strings.TrimSpace(form.Message),
		}
		if err := model.Create(ctx, &reply); err != nil {
			return err
		}

		status := models.FeedbackStatusOpen
		if user.IsAdmin() {
			status = models.FeedbackStatusReplied
		}
		return model.Update(ctx, &fb, db.Values{"status": status})
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Balasan berhasil dikirim.")

	return web.Back()
}
