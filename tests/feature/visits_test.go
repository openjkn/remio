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

func TestClinicMembersCanRegisterAndAdvanceVisitQueue(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Nusantara")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})

	client.ActingAs(&owner).
		From("/visits").
		Post("/visits", url.Values{
			"patient_id": {fmt.Sprintf("%d", patient.ID)},
		}).
		AssertRedirect("/visits")

	visit, err := model.Query[models.Visit]().
		Where("clinic_id", "=", clinic.ID).
		Where("patient_id", "=", patient.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if visit.QueueNumber != 1 || visit.Status != models.VisitStatusQueued {
		t.Fatalf("unexpected visit state: %+v", visit)
	}

	client.ActingAs(&owner).Get("/visits").AssertOK().AssertInertia("visits/Index")
	client.ActingAs(&owner).Get("/dashboard").AssertOK().AssertInertia("Dashboard")

	for _, next := range []string{
		models.VisitStatusExamining,
		models.VisitStatusPharmacy,
		models.VisitStatusBilling,
		models.VisitStatusCompleted,
	} {
		client.ActingAs(&owner).
			From("/visits").
			Patch(fmt.Sprintf("/visits/%d/status", visit.ID), url.Values{"status": {next}}).
			AssertRedirect("/visits")
	}

	client.AssertDatabaseHas("visits", db.Values{
		"id":     visit.ID,
		"status": models.VisitStatusCompleted,
	})
}

func TestVisitsAreIsolatedAcrossClinics(t *testing.T) {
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
	visitA := client.Create(factories.Visit, func(v *models.Visit) {
		v.ClinicID = clinicA.ID
		v.PatientID = patientA.ID
	})

	client.ActingAs(&ownerB).
		Patch(fmt.Sprintf("/visits/%d/status", visitA.ID), url.Values{"status": {models.VisitStatusExamining}}).
		AssertNotFound()

	client.ActingAs(&ownerB).
		Delete(fmt.Sprintf("/visits/%d", visitA.ID)).
		AssertNotFound()
}
