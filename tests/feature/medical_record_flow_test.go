package feature_test

import (
	"fmt"
	"net/url"
	"strings"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestFullMedicalRecordPharmacyAndBillingFlow(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)

	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Alur Lengkap")
	if err != nil {
		t.Fatal(err)
	}

	legacySpecialistID := int64(2)
	specialist := models.Specialist{Name: "Kedokteran Gigi", LegacyID: &legacySpecialistID}
	if err := model.Create(client.Context(), &specialist); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Table("doctor_profiles").Where("user_id", "=", owner.ID).
		Update(client.Context(), db.Values{"specialist_id": specialist.ID}); err != nil {
		t.Fatal(err)
	}

	medStock := models.Medication{ClinicID: clinic.ID, BrandName: "Amoxicillin 500mg", SellPrice: 5000, Stock: 10}
	if err := model.Create(client.Context(), &medStock); err != nil {
		t.Fatal(err)
	}
	medCompound := models.Medication{ClinicID: clinic.ID, BrandName: "Paracetamol Puyer", SellPrice: 2000, Stock: 5}
	if err := model.Create(client.Context(), &medCompound); err != nil {
		t.Fatal(err)
	}
	proc := models.Procedure{ClinicID: clinic.ID, Name: "Konsultasi", DoctorFee: 50000, AssistantFee: 10000}
	if err := model.Create(client.Context(), &proc); err != nil {
		t.Fatal(err)
	}
	procExtra := models.Procedure{ClinicID: clinic.ID, Name: "Pembersihan Karang", DoctorFee: 40000, AssistantFee: 5000}
	if err := model.Create(client.Context(), &procExtra); err != nil {
		t.Fatal(err)
	}

	// Daftar pasien baru sekaligus antrian.
	client.ActingAs(&owner).
		From("/visits").
		Post("/visits", url.Values{
			"name":       {"Pasien Alur"},
			"nik":        {"3201010101010001"},
			"birth_date": {"1990-05-12"},
			"gender":     {"Laki-Laki"},
			"phone":      {"08123456789"},
			"address":    {"Jl. Merdeka 1"},
			"doctor_id":  {fmt.Sprintf("%d", owner.ID)},
			"visit_date": {"2026-12-15"},
		}).
		AssertRedirect("/visits")

	patient, err := model.Query[models.Patient]().
		Where("clinic_id", "=", clinic.ID).
		Where("name", "=", "Pasien Alur").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	expectedMR := fmt.Sprintf("%d%06d", clinic.ID, 1)
	if patient.MR != expectedMR {
		t.Fatalf("expected legacy MR format %q, got %q", expectedMR, patient.MR)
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

	client.ActingAs(&owner).Get("/patients/search?q=Alur").AssertOK()
	client.ActingAs(&owner).Get("/medications/search?q=Amox").AssertOK()

	// Simpan tahap Pengecekan & lanjut (action=next).
	client.ActingAs(&owner).PostJSON("/medical-records", map[string]any{
		"visit_id":         visit.ID,
		"patient_id":       patient.ID,
		"blood_pressure":   "120/80",
		"heart_rate":       80,
		"respiratory_rate": 20,
		"temperature":      36.5,
		"weight_kg":        70,
		"height_cm":        175,
		"chief_complaint":  "Gigi berlubang",
		"anamnesis":        "Sakit gigi 3 hari",
		"physical_exam":    "TD = 120/80mmHG; N = 80/min; RR = 20/min",
		"assessment":       "Karies dentis",
		"plan":             "Tambal gigi",
		"allergies":        "Penisilin",
		"specialty_data": map[string]any{
			"oklusi":          "Normal",
			"torus_palatinus": "Tidak ada",
			"tidak_dikenal":   "abaikan",
		},
		"diagnoses": []map[string]any{
			{"code": "K02.9", "name": "Dental caries", "type": "primary"},
			{"code": "", "name": "Diagnosis manual", "type": "differential"},
		},
		"procedure_ids": []int64{proc.ID},
		"medications": []map[string]any{
			{"medication_id": medStock.ID, "name": "abaikan", "quantity": 2, "signa": "3x1"},
			{"medication_id": nil, "name": "Resep Luar", "quantity": 1, "signa": "2x1"},
		},
		"compounds": []map[string]any{
			{
				"mf_pulv": 10,
				"signa":   "3x1",
				"items": []map[string]any{
					{"medication_id": medCompound.ID, "quantity": 1},
					{"medication_id": nil, "name": "Racik Luar", "quantity": 2},
				},
			},
		},
		"child_medications": []map[string]any{
			{"medication_id": medStock.ID, "dosage": 5, "packaging": 500, "quantity": 2},
		},
		"save_as_template": true,
		"template_name":    "",
		"action":           "next",
		"next_tab":         "tab_2",
	}).AssertOK().AssertInertia("medical-records/Edit")

	record, err := model.Query[models.MedicalRecord]().
		Where("visit_id", "=", visit.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if record.SpecialtyType != models.SpecialtyDental {
		t.Fatalf("expected dental specialty, got %q", record.SpecialtyType)
	}
	if record.SpecialtyData == nil {
		t.Fatal("expected specialty data")
	}
	if _, ok := record.SpecialtyData["oklusi"]; !ok {
		t.Fatalf("expected oklusi in specialty data: %#v", record.SpecialtyData)
	}
	if _, ok := record.SpecialtyData["tidak_dikenal"]; ok {
		t.Fatalf("unexpected unknown specialty key: %#v", record.SpecialtyData)
	}

	if err := model.Refresh(client.Context(), &visit); err != nil {
		t.Fatal(err)
	}
	if visit.Status != models.VisitStatusExamining {
		t.Fatalf("expected examining after next, got %q", visit.Status)
	}

	if err := model.Refresh(client.Context(), &patient); err != nil {
		t.Fatal(err)
	}
	if patient.Allergies == nil || *patient.Allergies != "Penisilin" {
		t.Fatalf("expected patient allergy updated, got %v", patient.Allergies)
	}

	client.AssertDatabaseHas("medical_record_diagnoses", db.Values{"medical_record_id": record.ID, "type": "primary", "name": "Dental caries"})
	client.AssertDatabaseHas("medical_record_diagnoses", db.Values{"medical_record_id": record.ID, "type": "differential", "name": "Diagnosis manual"})
	client.AssertDatabaseHas("medical_record_procedures", db.Values{"medical_record_id": record.ID, "procedure_id": proc.ID, "name": "Konsultasi"})
	client.AssertDatabaseHas("medical_record_medications", db.Values{"medical_record_id": record.ID, "medication_id": medStock.ID, "quantity": 2.0})
	client.AssertDatabaseHas("medical_record_medications", db.Values{"medical_record_id": record.ID, "medication_id": nil, "name": "Resep Luar"})
	client.AssertDatabaseHas("medical_record_compounds", db.Values{"medical_record_id": record.ID, "mf_pulv": 10})
	client.AssertDatabaseHas("medical_record_child_medications", db.Values{"medical_record_id": record.ID, "medication_id": medStock.ID, "quantity": 2})
	client.AssertDatabaseHas("soap_templates", db.Values{"clinic_id": clinic.ID, "user_id": owner.ID, "name": "Karies dentis"})

	// Update penuh + Selesai Periksa dengan adv ON -> antri obat (pharmacy).
	client.ActingAs(&owner).PatchJSON(fmt.Sprintf("/medical-records/%d", record.ID), map[string]any{
		"patient_id":      patient.ID,
		"blood_pressure":  "120/80",
		"chief_complaint": "Gigi berlubang",
		"anamnesis":       "Sakit gigi 3 hari",
		"assessment":      "Karies dentis",
		"plan":            "Tambal gigi",
		"diagnoses": []map[string]any{
			{"code": "K02.9", "name": "Dental caries", "type": "primary"},
		},
		"procedure_ids": []int64{proc.ID},
		"medications": []map[string]any{
			{"medication_id": medStock.ID, "quantity": 2, "signa": "3x1"},
		},
		"action":  "finish",
		"advance": true,
	}).AssertOK().AssertInertia("medical-records/Show")

	if err := model.Refresh(client.Context(), &visit); err != nil {
		t.Fatal(err)
	}
	if visit.Status != models.VisitStatusPharmacy {
		t.Fatalf("expected pharmacy after finish with advance, got %q", visit.Status)
	}

	// Farmasi: hanya ganti obat + racik, selesaikan -> antri bayar.
	pharmacyPage := client.ActingAs(&owner).Get(fmt.Sprintf("/visits/%d/prescription", visit.ID)).
		AssertOK().AssertInertia("prescriptions/Show")
	if !strings.Contains(pharmacyPage.Body, patient.MR) {
		t.Error("expected the pharmacy page to identify the patient")
	}

	client.ActingAs(&owner).
		From(fmt.Sprintf("/visits/%d/prescription", visit.ID)).
		Patch(fmt.Sprintf("/visits/%d/prescription", visit.ID), url.Values{
			"action": {"save"},
		}).
		AssertRedirect(fmt.Sprintf("/visits/%d/prescription", visit.ID))

	client.ActingAs(&owner).
		From(fmt.Sprintf("/visits/%d/prescription", visit.ID)).
		PatchJSON(fmt.Sprintf("/visits/%d/prescription", visit.ID), map[string]any{
			"medications": []map[string]any{
				{"medication_id": medStock.ID, "quantity": 3, "signa": "3x1"},
				{"medication_id": nil, "name": "Resep Farmasi", "quantity": 1, "signa": "1x1"},
			},
			"compounds": []map[string]any{
				{
					"mf_pulv": 5,
					"signa":   "2x1",
					"items": []map[string]any{
						{"medication_id": medCompound.ID, "quantity": 2},
					},
				},
			},
			"action": "finish",
		}).
		AssertRedirect("/visits?stage=pharmacy")

	if err := model.Refresh(client.Context(), &visit); err != nil {
		t.Fatal(err)
	}
	if visit.Status != models.VisitStatusBilling {
		t.Fatalf("expected billing after pharmacy finish, got %q", visit.Status)
	}

	if err := model.Refresh(client.Context(), &record); err != nil {
		t.Fatal(err)
	}
	if record.Assessment == nil || *record.Assessment != "Karies dentis" {
		t.Fatalf("pharmacy should not touch SOAP: %v", record.Assessment)
	}
	client.AssertDatabaseHas("medical_record_diagnoses", db.Values{"medical_record_id": record.ID, "name": "Dental caries"})
	client.AssertDatabaseHas("medical_record_procedures", db.Values{"medical_record_id": record.ID, "procedure_id": proc.ID})
	client.AssertDatabaseHas("medical_record_medications", db.Values{"medical_record_id": record.ID, "name": "Resep Farmasi"})

	// Kasir: preview & bayar otomatis dari RM, tambah tindakan ekstra.
	client.ActingAs(&owner).Get(fmt.Sprintf("/invoices/create?visit_id=%d", visit.ID)).
		AssertOK().AssertInertia("invoices/Create")

	client.ActingAs(&owner).
		From("/invoices/create").
		PostJSON("/invoices", map[string]any{
			"visit_id":            visit.ID,
			"paid_amount":         1000000,
			"extra_procedure_ids": []int64{procExtra.ID},
		}).
		AssertOK().AssertInertia("invoices/Show")

	invoice, err := model.Query[models.Invoice]().
		Where("clinic_id", "=", clinic.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if invoice.Total != (50000+10000)+(40000+5000)+(3*5000)+(2*2000) {
		t.Fatalf("unexpected invoice total: %d", invoice.Total)
	}

	client.AssertDatabaseHas("medical_records", db.Values{"id": record.ID, "locked": true})
	client.AssertDatabaseHas("visits", db.Values{"id": visit.ID, "status": models.VisitStatusCompleted})
	client.AssertDatabaseHas("medications", db.Values{"id": medStock.ID, "stock": 7})
	client.AssertDatabaseHas("medications", db.Values{"id": medCompound.ID, "stock": 3})

	var invoiceItems []models.InvoiceItem
	invoiceItems, err = model.Query[models.InvoiceItem]().Where("invoice_id", "=", invoice.ID).Get(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(invoiceItems) != 4 {
		t.Fatalf("expected 4 invoice items, got %d: %+v", len(invoiceItems), invoiceItems)
	}
	hasCompound := false
	for _, item := range invoiceItems {
		if item.IsCompound {
			hasCompound = true
		}
	}
	if !hasCompound {
		t.Fatal("expected compound invoice item")
	}

	// RM terkunci tidak bisa diubah.
	client.ActingAs(&owner).
		PatchJSON(fmt.Sprintf("/medical-records/%d", record.ID), map[string]any{
			"patient_id":      patient.ID,
			"chief_complaint": "Ubah saat terkunci",
		}).
		AssertForbidden()

	// Batalkan invoice -> status kembali billing, RM terbuka, stok kembali.
	client.ActingAs(&owner).
		From("/invoices").
		Delete(fmt.Sprintf("/invoices/%d", invoice.ID)).
		AssertRedirect("/invoices")

	client.AssertDatabaseMissing("invoices", db.Values{"id": invoice.ID})
	client.AssertDatabaseHas("visits", db.Values{"id": visit.ID, "status": models.VisitStatusBilling})
	client.AssertDatabaseHas("medical_records", db.Values{"id": record.ID, "locked": false})
	client.AssertDatabaseHas("medications", db.Values{"id": medStock.ID, "stock": 10})
	client.AssertDatabaseHas("medications", db.Values{"id": medCompound.ID, "stock": 5})
}

func TestFinishWithoutAdvanceCompletesVisit(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Tanpa Adv")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})
	visit := client.Create(factories.Visit, func(v *models.Visit) {
		v.ClinicID = clinic.ID
		v.PatientID = patient.ID
		v.DoctorID = &owner.ID
		v.Status = models.VisitStatusQueued
	})

	client.ActingAs(&owner).PostJSON("/medical-records", map[string]any{
		"visit_id":   visit.ID,
		"patient_id": patient.ID,
		"assessment": "Observasi",
		"action":     "finish",
		"advance":    false,
		"diagnoses": []map[string]any{
			{"name": "Observasi", "type": "primary"},
		},
	}).AssertOK().AssertInertia("medical-records/Show")

	client.AssertDatabaseHas("visits", db.Values{
		"id":     visit.ID,
		"status": models.VisitStatusCompleted,
	})
	record, err := model.Query[models.MedicalRecord]().Where("visit_id", "=", visit.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if record.SpecialtyType != models.SpecialtyGeneral {
		t.Fatalf("expected general specialty, got %q", record.SpecialtyType)
	}
}
