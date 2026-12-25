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

func TestClinicMembersCanCRUDAndSearchPatients(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Harapan")
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).Post("/patients", url.Values{
		"name":       {"Budi Santoso"},
		"nik":        {"3201010101010001"},
		"birth_date": {"1990-05-12"},
		"gender":     {"Laki-Laki"},
		"phone":      {"081234567890"},
	}).AssertOK().AssertInertia("patients/Show")

	patient, err := model.Query[models.Patient]().
		Where("clinic_id", "=", clinic.ID).
		Where("name", "=", "Budi Santoso").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if patient.MR == "" {
		t.Fatal("expected auto-generated MR")
	}

	client.ActingAs(&owner).Get("/patients?q=Santoso").AssertOK().AssertInertia("patients/Index")
	client.ActingAs(&owner).Get(fmt.Sprintf("/patients/%d", patient.ID)).AssertOK().AssertInertia("patients/Show")

	client.ActingAs(&owner).Patch(fmt.Sprintf("/patients/%d", patient.ID), url.Values{
		"mr":         {patient.MR},
		"name":       {"Budi Santoso Updated"},
		"birth_date": {"1990-05-12"},
		"gender":     {"Laki-Laki"},
	}).AssertRedirect(fmt.Sprintf("/patients/%d", patient.ID))

	client.AssertDatabaseHas("patients", db.Values{
		"id":   patient.ID,
		"name": "Budi Santoso Updated",
	})

	client.ActingAs(&owner).Delete(fmt.Sprintf("/patients/%d", patient.ID)).AssertRedirect("/patients")
	client.AssertDatabaseMissing("patients", db.Values{"id": patient.ID})
}

func TestPatientsAndSchedulesAreIsolatedAcrossClinics(t *testing.T) {
	client := tests.New(t)
	ownerA := client.Create(factories.User)
	ownerB := client.Create(factories.User)

	clinicA, err := actions.CreateClinicForUser(client.Context(), &ownerA, "Klinik A")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.CreateClinicForUser(client.Context(), &ownerB, "Klinik B"); err != nil {
		t.Fatal(err)
	}

	patientA := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinicA.ID
	})
	scheduleA := client.Create(factories.PatientSchedule, func(s *models.PatientSchedule) {
		s.ClinicID = clinicA.ID
		s.PatientID = patientA.ID
	})

	client.ActingAs(&ownerB).Get(fmt.Sprintf("/patients/%d", patientA.ID)).AssertNotFound()
	client.ActingAs(&ownerB).Patch(fmt.Sprintf("/patients/%d", patientA.ID), url.Values{"name": {"Hack"}}).AssertNotFound()
	client.ActingAs(&ownerB).Delete(fmt.Sprintf("/patients/%d", patientA.ID)).AssertNotFound()
	client.ActingAs(&ownerB).Patch(fmt.Sprintf("/schedules/%d", scheduleA.ID), url.Values{"status": {"completed"}}).AssertNotFound()
}

func TestUsersCanCreateAndUpdatePatientSchedules(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Sehat")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})

	client.ActingAs(&owner).
		From(fmt.Sprintf("/patients/%d", patient.ID)).
		Post(fmt.Sprintf("/patients/%d/schedules", patient.ID), url.Values{
			"agenda":     {"Kontrol Luka"},
			"next_visit": {"2026-12-22"},
			"notes":      {"Bawa hasil lab"},
		}).
		AssertRedirect(fmt.Sprintf("/patients/%d", patient.ID))

	schedule, err := model.Query[models.PatientSchedule]().
		Where("patient_id", "=", patient.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/schedules").
		Patch(fmt.Sprintf("/schedules/%d", schedule.ID), url.Values{"status": {"completed"}}).
		AssertRedirect("/schedules")

	client.AssertDatabaseHas("patient_schedules", db.Values{
		"id":     schedule.ID,
		"status": models.ScheduleStatusCompleted,
	})
}

func TestDoctorManagementAuthorizationAndCreation(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	staff := client.Create(factories.User)

	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Medika")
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
	if err := model.Update(client.Context(), &staff, db.Values{"current_clinic_id": clinic.ID}); err != nil {
		t.Fatal(err)
	}

	// Staff tidak boleh menambah dokter (403).
	client.ActingAs(&staff).
		Post("/doctors", url.Values{
			"name":     {"Dr. Unauthorized"},
			"username": {"drunauth"},
			"email":    {"unauth@example.com"},
			"password": {"password123"},
			"role":     {"doctor"},
		}).
		AssertForbidden()

	// Owner dapat menambah dokter.
	client.ActingAs(&owner).
		From("/doctors").
		Post("/doctors", url.Values{
			"name":     {"Dr. Citra"},
			"username": {"drcitra"},
			"email":    {"citra@example.com"},
			"password": {"password123"},
			"role":     {"doctor"},
		}).
		AssertRedirect("/doctors")

	client.AssertDatabaseHas("users", db.Values{
		"username":          "drcitra",
		"email":             "citra@example.com",
		"current_clinic_id": clinic.ID,
	})
}
