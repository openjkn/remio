package feature_test

import (
	"fmt"
	"net/http"
	"strings"
	"testing"

	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/webtest"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestAttachmentsAreOnlyServedToTheClinic(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk())
	owner := client.Create(factories.User)
	stranger := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Privat")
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
	if strings.HasPrefix(attachment.Path, "/") {
		t.Fatalf("attachment should not have a public URL: %s", attachment.Path)
	}
	client.Disk("local").AssertExists(attachment.Path)

	file := fmt.Sprintf("%s/attachments/%d", path, attachment.ID)
	client.ActingAs(&owner).Get(file).AssertOK().AssertHeader("Cache-Control", "private, no-store")
	client.ActingAs(&stranger).Get(file).AssertStatus(http.StatusNotFound)

	client.ActingAs(&owner).From(path).Delete(file).AssertRedirect(path)
	client.Disk("local").AssertMissing(attachment.Path)
}

func TestPatientPhotosAreOnlyServedToTheClinic(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk())
	owner := client.Create(factories.User)
	stranger := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Foto")
	if err != nil {
		t.Fatal(err)
	}

	// A path imported from the legacy app, whose file was copied into the disk.
	legacy := "img/pasien/contoh.jpg"
	if err := storage.From(client.Context()).Put(client.Context(), legacy, []byte("foto")); err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
		p.PhotoPath = &legacy
	})

	photo := fmt.Sprintf("/patients/%d/photo", patient.ID)
	client.Get(photo).AssertRedirect("/login")
	client.ActingAs(&stranger).Get(photo).AssertStatus(http.StatusNotFound)
	client.ActingAs(&owner).Get(photo).AssertOK()
}

func TestAvatarsAreStoredPrivately(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk())
	user := client.Create(factories.User)
	other := client.Create(factories.User)

	client.ActingAs(&user).
		From("/settings/profile").
		Upload("/settings/profile/avatar", nil, webtest.FakeImage("avatar", "saya.png", 80, 80)).
		AssertRedirect("/settings/profile").
		AssertValid()

	saved, err := model.Query[models.User]().Where("id", "=", user.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if saved.Avatar == nil || !strings.HasPrefix(*saved.Avatar, "avatars/") {
		t.Fatalf("unexpected avatar: %v", saved.Avatar)
	}
	client.Disk("local").AssertExists(*saved.Avatar)

	client.ActingAs(&saved).Get("/settings/profile/avatar").AssertOK()
	client.ActingAs(&other).Get("/settings/profile/avatar").AssertStatus(http.StatusNotFound)
}

func TestClinicLogosStayPublic(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("public"))
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Logo")
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/settings/clinics").
		Upload(fmt.Sprintf("/settings/clinics/%d/logo", clinic.ID), nil, webtest.FakeImage("logo", "logo.png", 80, 80)).
		AssertRedirect("/settings/clinics").
		AssertValid()

	saved, err := model.Query[models.Clinic]().Where("id", "=", clinic.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if saved.LogoPath == nil || !strings.Contains(*saved.LogoPath, "/storage/") {
		t.Fatalf("unexpected logo: %v", saved.LogoPath)
	}
}
