package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestPatientRegistrationWithOptionalQueueAndDeleteGuard(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Registrasi")
	if err != nil {
		t.Fatal(err)
	}

	// Simpan pasien baru + tambahkan ke antrian dalam satu aksi.
	client.ActingAs(&owner).
		From("/patients").
		Post("/patients", url.Values{
			"name":          {"Pasien Baru Antri"},
			"birth_date":    {"1992-03-04"},
			"gender":        {"Perempuan"},
			"phone":         {"0811111111"},
			"address":       {"Jl. Mawar 5"},
			"email":         {"pasien@example.com"},
			"occupation":    {"Guru"},
			"guardian_name": {"Suami"},
			"add_to_queue":  {"true"},
			"doctor_id":     {fmt.Sprintf("%d", owner.ID)},
			"visit_date":    {"2026-12-15"},
			"notes":         {"Kontrol pertama"},
		}).
		AssertRedirect("/visits")

	patient, err := model.Query[models.Patient]().
		Where("clinic_id", "=", clinic.ID).
		Where("name", "=", "Pasien Baru Antri").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if patient.MR != fmt.Sprintf("%d%06d", clinic.ID, 1) {
		t.Fatalf("unexpected MR: %q", patient.MR)
	}

	visit, err := model.Query[models.Visit]().
		Where("clinic_id", "=", clinic.ID).
		Where("patient_id", "=", patient.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if visit.Status != models.VisitStatusQueued || visit.QueueNumber != 1 {
		t.Fatalf("unexpected visit: %+v", visit)
	}

	// Pasien lama masuk antrian berikutnya.
	client.ActingAs(&owner).
		From("/visits").
		Post("/visits", url.Values{
			"patient_id": {fmt.Sprintf("%d", patient.ID)},
			"doctor_id":  {fmt.Sprintf("%d", owner.ID)},
			"visit_date": {"2026-12-15"},
		}).
		AssertRedirect("/visits")

	count, err := model.Query[models.Visit]().
		Where("clinic_id", "=", clinic.ID).
		Where("patient_id", "=", patient.ID).
		Count(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if count != 2 {
		t.Fatalf("expected 2 visits, got %d", count)
	}

	// Pasien yang sudah punya kunjungan tidak boleh dihapus.
	client.ActingAs(&owner).
		From("/patients").
		Delete(fmt.Sprintf("/patients/%d", patient.ID)).
		AssertRedirect("/patients")
	client.AssertDatabaseHas("patients", db.Values{"id": patient.ID})

	// Pasien tanpa transaksi tetap dapat dihapus.
	fresh := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})
	client.ActingAs(&owner).
		Delete(fmt.Sprintf("/patients/%d", fresh.ID)).
		AssertRedirect("/patients")
	client.AssertDatabaseMissing("patients", db.Values{"id": fresh.ID})
}

func TestMedicalRecordAttachmentUploadAndDelete(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk())
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Lampiran")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})
	record := client.Create(factories.MedicalRecord, func(r *models.MedicalRecord) {
		r.ClinicID = clinic.ID
		r.PatientID = patient.ID
		r.DoctorID = &owner.ID
	})

	path := fmt.Sprintf("/medical-records/%d", record.ID)
	client.ActingAs(&owner).
		From(path).
		Upload(path+"/attachments", nil, webtest.FakeImage("file", "penunjang.png", 80, 80)).
		AssertRedirect(path)

	attachment, err := model.Query[models.MedicalRecordAttachment]().
		Where("medical_record_id", "=", record.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if attachment.ClinicID != clinic.ID || attachment.Path == "" || attachment.Size == 0 {
		t.Fatalf("unexpected attachment: %+v", attachment)
	}

	client.ActingAs(&owner).
		From(path).
		Delete(fmt.Sprintf("%s/attachments/%d", path, attachment.ID)).
		AssertRedirect(path)
	client.AssertDatabaseMissing("medical_record_attachments", db.Values{"id": attachment.ID})
}
