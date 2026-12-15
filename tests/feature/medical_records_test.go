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

func TestClinicMembersCanCreateLockAndPrintMedicalRecords(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Harapan")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})
	visit := client.Create(factories.Visit, func(v *models.Visit) {
		v.ClinicID = clinic.ID
		v.PatientID = patient.ID
	})

	client.ActingAs(&owner).PostJSON("/medical-records", map[string]any{
		"visit_id":          visit.ID,
		"patient_id":        patient.ID,
		"blood_pressure":    "120/80",
		"weight_kg":         70.0,
		"height_cm":         175,
		"chief_complaint":   "Batuk kering",
		"assessment":        "ISPA",
		"plan":              "Istirahat",
		"specialty_type":    "general",
		"diagnosis_code":    "J06.9",
		"diagnosis_name":    "Acute upper respiratory infection",
		"next_visit_status": "pharmacy",
	}).AssertOK().AssertInertia("medical-records/Show")

	record, err := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", clinic.ID).
		Where("patient_id", "=", patient.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if record.BMI == nil || *record.BMI < 22.8 || *record.BMI > 22.9 {
		t.Fatalf("unexpected BMI calculation: %v", record.BMI)
	}

	client.AssertDatabaseHas("visits", db.Values{
		"id":     visit.ID,
		"status": models.VisitStatusPharmacy,
	})
	client.AssertDatabaseHas("medical_record_diagnoses", db.Values{
		"medical_record_id": record.ID,
		"code":              "J06.9",
	})

	// Cetak salah satu dari 7 surat medis.
	client.ActingAs(&owner).
		Get(fmt.Sprintf("/medical-records/%d/letters/sehat", record.ID)).
		AssertOK().
		AssertInertia("medical-records/Letter")

	// Kunci RM -> tidak bisa di-edit (403).
	client.ActingAs(&owner).
		From(fmt.Sprintf("/medical-records/%d", record.ID)).
		Post(fmt.Sprintf("/medical-records/%d/lock", record.ID), nil).
		AssertRedirect(fmt.Sprintf("/medical-records/%d", record.ID))

	client.ActingAs(&owner).
		PatchJSON(fmt.Sprintf("/medical-records/%d", record.ID), map[string]any{
			"patient_id":      patient.ID,
			"chief_complaint": "Diubah saat terkunci",
		}).
		AssertForbidden()

	// Buka kunci RM -> bisa di-edit lagi.
	client.ActingAs(&owner).
		From(fmt.Sprintf("/medical-records/%d", record.ID)).
		Delete(fmt.Sprintf("/medical-records/%d/lock", record.ID)).
		AssertRedirect(fmt.Sprintf("/medical-records/%d", record.ID))

	client.ActingAs(&owner).
		PatchJSON(fmt.Sprintf("/medical-records/%d", record.ID), map[string]any{
			"patient_id":      patient.ID,
			"chief_complaint": "Diubah setelah dibuka",
		}).
		AssertOK().
		AssertInertia("medical-records/Show")
}

func TestMedicalRecordsAndTemplatesAreIsolatedAcrossClinics(t *testing.T) {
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
	recordA := client.Create(factories.MedicalRecord, func(r *models.MedicalRecord) {
		r.ClinicID = clinicA.ID
		r.PatientID = patientA.ID
	})
	tplA := client.Create(factories.SoapTemplate, func(tpl *models.SoapTemplate) {
		tpl.ClinicID = clinicA.ID
	})

	client.ActingAs(&ownerB).Get(fmt.Sprintf("/medical-records/%d", recordA.ID)).AssertNotFound()
	client.ActingAs(&ownerB).Get(fmt.Sprintf("/medical-records/%d/letters/sakit", recordA.ID)).AssertNotFound()
	client.ActingAs(&ownerB).Delete(fmt.Sprintf("/soap-templates/%d", tplA.ID)).AssertNotFound()

	// Owner A dapat membuat dan menghapus template SOAP.
	client.ActingAs(&ownerA).
		From("/soap-templates").
		Post("/soap-templates", url.Values{
			"name":       {"Template Batuk"},
			"subjective": {"Batuk 3 hari"},
		}).
		AssertRedirect("/soap-templates")
}
