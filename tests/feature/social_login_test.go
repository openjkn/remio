package feature_test

import (
	"testing"

	"go.laravel.com/auth/social"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestUsersCanSignUpWithGoogle(t *testing.T) {
	client := tests.New(t)
	google := client.FakeSocial(social.Google, &social.Profile{
		ID:            "google-123",
		Name:          "Dr. Taylor",
		Email:         "taylor@clinic.com",
		EmailVerified: true,
		Avatar:        "https://example.com/avatar.png",
	})

	google.Get("/auth/google/redirect").AssertRedirect("https://social.fake/google/authorize")
	google.Get("/auth/google/callback").AssertRedirect("/dashboard")

	client.Get("/dashboard").AssertOK()
	client.AssertDatabaseHas("users", db.Values{
		"email":       "taylor@clinic.com",
		"provider":    "google",
		"provider_id": "google-123",
	})
}

func TestSocialLoginLinksUnverifiedAccountAndClearsPassword(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User.State(factories.Unverified))

	google := client.FakeSocial(social.Google, &social.Profile{
		ID:            "google-456",
		Name:          user.Name,
		Email:         user.Email,
		EmailVerified: true,
	})

	google.Get("/auth/google/callback").AssertRedirect("/dashboard")

	if err := model.Refresh(client.Context(), &user); err != nil {
		t.Fatal(err)
	}
	if user.EmailVerifiedAt == nil {
		t.Error("expected email_verified_at to be set after linking verified social account")
	}
	if user.Password != nil {
		t.Error("expected password to be cleared when linking previously unverified account")
	}
	if user.Provider == nil || *user.Provider != social.Google {
		t.Errorf("expected provider google, got %v", user.Provider)
	}
	var _ models.User = user
}

func TestSocialLoginDeniedRedirectsToLogin(t *testing.T) {
	client := tests.New(t)

	client.FakeSocialDenied(social.GitHub).
		Get("/auth/github/callback").
		AssertRedirect("/login")
}
