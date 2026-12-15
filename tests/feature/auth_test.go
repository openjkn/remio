package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestGuestsAreRedirectedToLogin(t *testing.T) {
	client := tests.New(t)

	client.Get("/dashboard").AssertRedirect("/login")
	client.Get("/settings/profile").AssertRedirect("/login")
}

func TestUsersCanRegisterWithUsernameAndTerms(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)

	// Harus gagal jika Syarat & Ketentuan belum dicentang.
	client.Post("/register", url.Values{
		"name":                  {"Dr. Ariefan"},
		"username":              {"drariefan"},
		"email":                 {"ariefan@example.com"},
		"password":              {"password123"},
		"password_confirmation": {"password123"},
		"terms":                 {"false"},
	}).
		AssertInvalid("terms").
		AssertGuest()

	client.Post("/register", url.Values{
		"name":                  {"Dr. Ariefan"},
		"username":              {"drariefan"},
		"email":                 {"ariefan@example.com"},
		"clinic_name":           {"Klinik Sehat"},
		"password":              {"password123"},
		"password_confirmation": {"password123"},
		"terms":                 {"true"},
	}).
		AssertRedirect("/dashboard").
		AssertAuthenticated()

	client.AssertDatabaseHas("users", db.Values{
		"email":    "ariefan@example.com",
		"username": "drariefan",
		"name":     "Dr. Ariefan",
	})
	client.AssertDatabaseHas("clinics", db.Values{
		"name": "Klinik Sehat",
	})

	emails.AssertQueued(func(m auth.VerificationEmail, email mail.QueuedEmail) bool {
		return email.HasTo("ariefan@example.com")
	})
}

func TestUsersCanLogInWithEmailOrUsernameAndLogOut(t *testing.T) {
	client := tests.New(t)
	uname := "dokter_budi"
	user := client.Create(factories.User, func(u *models.User) {
		u.Username = &uname
	})

	// Login menggunakan email.
	client.Post("/login", url.Values{
		"login":    {user.Email},
		"password": {"password"},
	}).
		AssertRedirect("/dashboard").
		AssertAuthenticatedAs(&user)

	client.Get("/dashboard").AssertOK().AssertInertia("Dashboard")

	client.Post("/logout", nil).
		AssertRedirect("/").
		AssertGuest()

	// Login menggunakan username (case-insensitive).
	client.Post("/login", url.Values{
		"login":    {"DOKTER_BUDI"},
		"password": {"password"},
	}).
		AssertRedirect("/dashboard").
		AssertAuthenticatedAs(&user)
}

func TestSuspendedUsersCannotLogIn(t *testing.T) {
	client := tests.New(t)
	now := date.Now(client.Context())
	user := client.Create(factories.User, func(u *models.User) {
		u.SuspendedAt = &now
	})

	client.Post("/login", url.Values{
		"login":    {user.Email},
		"password": {"password"},
	}).
		AssertInvalid("login").
		AssertGuest()
}

func TestLoginIsRateLimitedAfterFiveFailedAttempts(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	for range 5 {
		client.Post("/login", url.Values{
			"login":    {user.Email},
			"password": {"wrong-password"},
		}).AssertInvalid("login")
	}

	client.Post("/login", url.Values{
		"login":    {user.Email},
		"password": {"password"},
	}).
		AssertInvalid("login").
		AssertGuest()
}

func TestUsersCanRequestPasswordResetLink(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	emails := mailtest.New(client)

	client.From("/forgot-password").Post("/forgot-password", url.Values{
		"email": {user.Email},
	}).AssertRedirect("/forgot-password")

	emails.AssertQueued(func(m auth.ResetPasswordEmail, email mail.QueuedEmail) bool {
		return email.HasTo(user.Email)
	})
}

func TestUnverifiedUsersCanResendVerificationEmail(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User.State(factories.Unverified))
	emails := mailtest.New(client)

	client.ActingAs(&user).Get("/email/verify").AssertOK().AssertInertia("auth/VerifyEmail")

	client.ActingAs(&user).From("/email/verify").Post("/email/verification-notification", nil).AssertRedirect("/email/verify")

	emails.AssertQueued(func(m auth.VerificationEmail, email mail.QueuedEmail) bool {
		return email.HasTo(user.Email)
	})

	_ = model.Refresh(client.Context(), &user)
}
