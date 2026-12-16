package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestAdminCRUDPagesAndUpdates(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	member := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &member, "Klinik Admin Uji")
	if err != nil {
		t.Fatal(err)
	}

	// Diagnosis create + update with root_code.
	client.ActingAs(&admin).
		From("/admin/diagnoses").
		Post("/admin/diagnoses", url.Values{
			"code":      {"Z99.917"},
			"root_code": {"Z99"},
			"name":      {"Diagnosis Admin Uji"},
		}).
		AssertRedirect("/admin/diagnoses")
	diagnosis, err := model.Query[models.Diagnosis]().
		Where("code", "=", "Z99.917").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&admin).
		From("/admin/diagnoses").
		Patch(fmt.Sprintf("/admin/diagnoses/%d", diagnosis.ID), url.Values{
			"code":      {"Z99.917"},
			"root_code": {"Z99"},
			"name":      {"Diagnosis Admin Uji Edit"},
		}).
		AssertRedirect("/admin/diagnoses")
	client.AssertDatabaseHas("diagnoses", db.Values{
		"id": diagnosis.ID, "root_code": "Z99", "name": "Diagnosis Admin Uji Edit",
	})

	// Specialist create + update.
	client.ActingAs(&admin).
		From("/admin/specialists").
		Post("/admin/specialists", url.Values{"name": {"Spesialis Uji Admin"}}).
		AssertRedirect("/admin/specialists")
	specialist, err := model.Query[models.Specialist]().
		Where("name", "=", "Spesialis Uji Admin").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&admin).
		From("/admin/specialists").
		Patch(fmt.Sprintf("/admin/specialists/%d", specialist.ID), url.Values{
			"name": {"Spesialis Uji Admin Edit"},
		}).
		AssertRedirect("/admin/specialists")
	client.AssertDatabaseHas("specialists", db.Values{
		"id": specialist.ID, "name": "Spesialis Uji Admin Edit",
	})

	// User update (role, clinic, name, email).
	client.ActingAs(&admin).
		From("/admin/users").
		Patch(fmt.Sprintf("/admin/users/%d", member.ID), url.Values{
			"username":  {"memberupdated"},
			"name":      {"Member Updated"},
			"email":     {"memberupdated@example.com"},
			"role":      {"clinic_admin"},
			"clinic_id": {fmt.Sprintf("%d", clinic.ID)},
		}).
		AssertRedirect("/admin/users")
	client.AssertDatabaseHas("users", db.Values{
		"id": member.ID, "username": "memberupdated", "name": "Member Updated",
		"email": "memberupdated@example.com", "role": models.UserRoleMember,
	})

	// Doctor profile update.
	doctorUser := client.Create(factories.User)
	profile := models.DoctorProfile{UserID: doctorUser.ID}
	if err := model.Create(client.Context(), &profile); err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&admin).
		From("/admin/doctors").
		Patch(fmt.Sprintf("/admin/doctors/%d", profile.ID), url.Values{
			"name":              {"dr. Dokter Edit"},
			"email":             {"dokteredit@example.com"},
			"phone":             {"08111111111"},
			"phone_alt":         {"08222222222"},
			"address":           {"Jl. Dokter"},
			"birth_date":        {"1980-01-02"},
			"practice_schedule": {"Senin-Jumat"},
		}).
		AssertRedirect("/admin/doctors")
	client.AssertDatabaseHas("users", db.Values{
		"id": doctorUser.ID, "name": "dr. Dokter Edit", "email": "dokteredit@example.com",
	})
	client.AssertDatabaseHas("doctor_profiles", db.Values{
		"id": profile.ID, "phone": "08111111111", "phone_alt": "08222222222",
	})

	// Custom clinic topup.
	client.ActingAs(&admin).
		From("/admin/clinics").
		Post(fmt.Sprintf("/admin/clinics/%d/topup", clinic.ID), url.Values{
			"amount": {"50"}, "cost": {"25000"},
		}).
		AssertRedirect("/admin/clinics")
	client.AssertDatabaseHas("clinics", db.Values{"id": clinic.ID, "max_rm": 150})

	for _, path := range []string{
		"/admin/clinics", "/admin/users", "/admin/diagnoses",
		"/admin/drug-categories", "/admin/doctors", "/admin/specialists",
		"/settings/access-history",
	} {
		client.ActingAs(&admin).Get(path).AssertOK()
	}
	client.ActingAs(&admin).Get("/admin/clinics").AssertInertia("admin/Clinics")
	client.ActingAs(&admin).Get("/admin/users").AssertInertia("admin/Users")
	client.ActingAs(&admin).Get("/admin/diagnoses").AssertInertia("admin/Diagnoses")
	client.ActingAs(&admin).Get("/admin/drug-categories").AssertInertia("admin/DrugCategories")
	client.ActingAs(&admin).Get("/admin/doctors").AssertInertia("admin/Doctors")
	client.ActingAs(&admin).Get("/admin/specialists").AssertInertia("admin/Specialists")
	client.ActingAs(&admin).Get("/settings/access-history").AssertInertia("settings/AccessHistory")
}
