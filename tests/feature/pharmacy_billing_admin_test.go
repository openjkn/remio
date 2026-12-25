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

func TestClinicMembersCanManageMedicationsProceduresAndInvoices(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Karya")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})
	visit := client.Create(factories.Visit, func(v *models.Visit) {
		v.ClinicID = clinic.ID
		v.PatientID = patient.ID
		v.Status = models.VisitStatusBilling
	})

	category := models.DrugCategory{Name: "Golongan Uji"}
	if err := model.Create(client.Context(), &category); err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/medications").
		Post("/medications", url.Values{
			"brand_name":   {"Paracetamol 500mg"},
			"generic_name": {"Paracetamol"},
			"category":     {category.Name},
			"dosage":       {"500"},
			"packaging":    {"10"},
			"buy_price":    {"4000"},
			"sell_price":   {"5000"},
			"stock":        {"20"},
		}).
		AssertRedirect("/medications")

	med, err := model.Query[models.Medication]().
		Where("clinic_id", "=", clinic.ID).
		Where("brand_name", "=", "Paracetamol 500mg").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/medications").
		Post(fmt.Sprintf("/medications/%d/stocks", med.ID), url.Values{
			"type":     {"in"},
			"quantity": {"10"},
		}).
		AssertRedirect("/medications")

	client.AssertDatabaseHas("medications", db.Values{"id": med.ID, "stock": 30})

	client.ActingAs(&owner).
		From("/procedures").
		Post("/procedures", url.Values{
			"name":          {"Konsultasi Dokter"},
			"doctor_fee":    {"50000"},
			"assistant_fee": {"10000"},
		}).
		AssertRedirect("/procedures")

	proc, err := model.Query[models.Procedure]().
		Where("clinic_id", "=", clinic.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).PostJSON("/invoices", map[string]any{
		"visit_id":    visit.ID,
		"patient_id":  patient.ID,
		"discount":    0,
		"paid_amount": 100000,
		"items": []map[string]any{
			{"item_type": "procedure", "item_id": proc.ID, "name": proc.Name, "quantity": 1, "unit_price": 60000},
			{"item_type": "medication", "item_id": med.ID, "name": med.BrandName, "quantity": 2, "unit_price": 5000},
		},
	}).AssertOK().AssertInertia("invoices/Show")

	client.AssertDatabaseHas("invoices", db.Values{
		"clinic_id":     clinic.ID,
		"patient_id":    patient.ID,
		"total":         70000,
		"change_amount": 30000,
	})
	client.AssertDatabaseHas("medications", db.Values{"id": med.ID, "stock": 28})
	client.AssertDatabaseHas("visits", db.Values{"id": visit.ID, "status": models.VisitStatusCompleted})
}

func TestAdminPanelAuthorizationAndFeedbackFlow(t *testing.T) {
	client := tests.New(t)
	member := client.Create(factories.User)
	admin := client.Create(factories.User.State(factories.Admin))

	clinic, err := actions.CreateClinicForUser(client.Context(), &member, "Klinik Anggota")
	if err != nil {
		t.Fatal(err)
	}

	// Non-admin tidak boleh mengakses panel admin (403).
	client.ActingAs(&member).Get("/admin").AssertForbidden()

	// Member bisa kirim masukan.
	client.ActingAs(&member).
		From("/feedbacks").
		Post("/feedbacks", url.Values{
			"category": {"Request Fitur"},
			"message":  {"Tambahkan export Excel"},
		}).
		AssertRedirect("/feedbacks")

	client.AssertDatabaseHas("feedbacks", db.Values{
		"user_id":  member.ID,
		"category": "Request Fitur",
	})

	// Admin dapat mengakses panel admin, top-up kuota RM, dan buat pengumuman.
	client.ActingAs(&admin).Get("/admin").AssertOK().AssertInertia("admin/Index")

	client.ActingAs(&admin).
		From("/admin").
		Post(fmt.Sprintf("/admin/clinics/%d/topup", clinic.ID), url.Values{"amount": {"200"}}).
		AssertRedirect("/admin")

	client.AssertDatabaseHas("clinics", db.Values{"id": clinic.ID, "max_rm": 300})

	client.ActingAs(&admin).
		From("/admin").
		Post("/admin/announcements", url.Values{
			"title": {"Pemeliharaan Server"},
			"body":  {"Jadwal maintenance malam ini."},
		}).
		AssertRedirect("/admin")

	client.AssertDatabaseHas("announcements", db.Values{"title": "Pemeliharaan Server"})
}
