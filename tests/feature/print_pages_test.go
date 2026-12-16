package feature_test

import (
	"fmt"
	"testing"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestMedicalRecordPrintPrescriptionResumeAndLettersRender(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Cetak")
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

	client.ActingAs(&owner).
		Get(fmt.Sprintf("/medical-records/%d/print", record.ID)).
		AssertOK().AssertInertia("medical-records/Print")

	client.ActingAs(&owner).
		Get(fmt.Sprintf("/medical-records/%d/prescription", record.ID)).
		AssertOK().AssertInertia("medical-records/Prescription")

	client.ActingAs(&owner).
		Get(fmt.Sprintf("/patients/%d/resume", patient.ID)).
		AssertOK().AssertInertia("patients/Resume")

	for _, letter := range []string{
		"sehat",
		"sakit",
		"rujukan",
		"pengantar-rujukan",
		"keterangan-diagnosis",
		"pernyataan-medis",
		"layak-terbang",
	} {
		client.ActingAs(&owner).
			Get(fmt.Sprintf("/medical-records/%d/letters/%s", record.ID, letter)).
			AssertOK().AssertInertia("medical-records/Letter")
	}
}
