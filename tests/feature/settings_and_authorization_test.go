package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestUsersCanUpdateProfileAndChangingEmailResetsVerification(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	emails := mailtest.New(client)

	client.ActingAs(&user).
		From("/settings/profile").
		Patch("/settings/profile", url.Values{
			"name":  {"Updated Name"},
			"email": {"updated@example.com"},
		}).
		AssertRedirect("/settings/profile")

	if err := model.Refresh(client.Context(), &user); err != nil {
		t.Fatal(err)
	}
	if user.Name != "Updated Name" || user.Email != "updated@example.com" {
		t.Fatalf("unexpected user values: %+v", user)
	}
	if user.EmailVerifiedAt != nil {
		t.Error("expected email_verified_at to be cleared when email changes")
	}

	emails.AssertQueued(func(m auth.VerificationEmail, email mail.QueuedEmail) bool {
		return email.HasTo("updated@example.com")
	})
}

func TestUsersCanUpdatePassword(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.ActingAs(&user).
		From("/settings/security").
		Put("/settings/security/password", url.Values{
			"current_password":      {"password"},
			"password":              {"new-secret-123"},
			"password_confirmation": {"new-secret-123"},
		}).
		AssertRedirect("/settings/security")

	client.Post("/logout", nil)

	client.Post("/login", url.Values{
		"login":    {user.Email},
		"password": {"new-secret-123"},
	}).
		AssertRedirect("/dashboard").
		AssertAuthenticatedAs(&user)
}

func TestClinicTenantIsolationAndRoleAuthorization(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	staff := client.Create(factories.User)
	outsider := client.Create(factories.User)

	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Utama")
	if err != nil {
		t.Fatal(err)
	}

	staffMember := models.ClinicMember{
		ClinicID: clinic.ID,
		UserID:   staff.ID,
		Role:     models.ClinicRoleStaff,
	}
	if err := model.Create(client.Context(), &staffMember); err != nil {
		t.Fatal(err)
	}

	updatePath := fmt.Sprintf("/settings/clinics/%d", clinic.ID)
	switchPath := fmt.Sprintf("/settings/clinics/%d/switch", clinic.ID)

	// Outsider cannot see or switch into another tenant's clinic (404).
	client.ActingAs(&outsider).
		Post(switchPath, nil).
		AssertNotFound()

	client.ActingAs(&outsider).
		Patch(updatePath, url.Values{"name": {"Hacked"}}).
		AssertNotFound()

	// Staff member can switch into the clinic, but cannot update clinic settings (403).
	client.ActingAs(&staff).
		From("/settings/clinics").
		Post(switchPath, nil).
		AssertRedirect("/settings/clinics")

	client.ActingAs(&staff).
		Patch(updatePath, url.Values{"name": {"Staff Rename"}}).
		AssertForbidden()

	// Owner can update clinic settings.
	client.ActingAs(&owner).
		From("/settings/clinics").
		Patch(updatePath, url.Values{"name": {"Klinik Utama Baru"}}).
		AssertRedirect("/settings/clinics")

	client.AssertDatabaseHas("clinics", db.Values{
		"id":   clinic.ID,
		"name": "Klinik Utama Baru",
	})
}
