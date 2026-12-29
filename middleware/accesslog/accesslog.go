package accesslog

import (
	"net/url"
	"strings"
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
	// Accounts created through Google have no username.
	username := ""
	if user := models.CurrentUser(r); user != nil {
		username = user.Email
		if user.Username != nil && *user.Username != "" {
			username = *user.Username
		}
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
		URL:       trim(redact(r.FullURL())),
		Agent:     trim(r.UserAgent()),
		TimeAkses: time.Now(),
	}

	return model.Create(r, &entry)
}

const redacted = "[disensor]"

var secretParameters = []string{"code", "state", "token", "signature"}

// redact removes single-use secrets, so reading the access history cannot be
// used to take over an account.
func redact(address string) string {
	parsed, err := url.Parse(address)
	if err != nil {
		return ""
	}

	segments := strings.Split(parsed.Path, "/")
	switch {
	case len(segments) == 3 && segments[1] == "reset-password":
		segments[2] = redacted
	case len(segments) == 5 && segments[1] == "email" && segments[2] == "verify":
		segments[4] = redacted
	}
	parsed.Path, parsed.RawPath = strings.Join(segments, "/"), ""

	query := parsed.Query()
	for _, name := range secretParameters {
		if query.Has(name) {
			query.Set(name, redacted)
			parsed.RawQuery = query.Encode()
		}
	}

	return parsed.String()
}
