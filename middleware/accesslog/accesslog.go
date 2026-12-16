package accesslog

import (
	"time"

	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// Record mencatat setiap akses pengguna ke halaman, mirip AccessHistoryComp
// pada legacy, agar admin platform dapat melihat histori akses.
type Record struct{}

func (Record) Handle(r *web.Request, next web.Next) *web.Response {
	if !r.IsPrefetch() {
		_ = record(r)
	}

	return next(r)
}

func record(r *web.Request) error {
	username := ""
	if user := models.CurrentUser(r); user != nil && user.Username != nil {
		username = *user.Username
	}

	trim := func(s string) *string {
		if s == "" {
			return nil
		}
		return &s
	}

	entry := models.AccessHistory{
		User:      trim(username),
		IPAddress: trim(r.IP()),
		Host:      trim(r.Hostname()),
		URL:       trim(r.FullURL()),
		Agent:     trim(r.UserAgent()),
		TimeAkses: time.Now(),
	}

	return model.Create(r, &entry)
}
