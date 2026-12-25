package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestRMQuotaBlocksCreateWhenFull(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Kuota")
	if err != nil {
		t.Fatal(err)
	}
	if err := model.Update(client.Context(), &clinic, db.Values{"max_rm": 1}); err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})

	for i := 0; i < 2; i++ {
		visit := client.Create(factories.Visit, func(v *models.Visit) {
			v.ClinicID = clinic.ID
			v.PatientID = patient.ID
		})
		_ = client.Create(factories.MedicalRecord, func(r *models.MedicalRecord) {
			r.ClinicID = clinic.ID
			r.PatientID = patient.ID
			r.DoctorID = &owner.ID
			r.VisitID = &visit.ID
		})
	}

	client.ActingAs(&owner).Get("/medical-records/create").AssertRedirect("/medical-records/max-rm")
	client.ActingAs(&owner).Get("/medical-records/max-rm").AssertOK().AssertInertia("medical-records/MaxRm")
}

func TestMedicationCRUDAndStockHistory(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Farmasi")
	if err != nil {
		t.Fatal(err)
	}

	category := models.DrugCategory{Name: "Golongan Uji"}
	if err := model.Create(client.Context(), &category); err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/medications").
		Post("/medications", url.Values{
			"category":     {category.Name},
			"brand_name":   {"Paracetamol Uji"},
			"manufacturer": {"Pabrik Uji"},
			"generic_name": {"Paracetamol"},
			"dosage":       {"500"},
			"packaging":    {"10"},
			"buy_price":    {"4000"},
			"sell_price":   {"5000"},
			"stock":        {"20"},
			"purchased_at": {"2026-01-01"},
			"expires_at":   {"2028-01-01"},
		}).
		AssertRedirect("/medications")

	med, err := model.Query[models.Medication]().
		Where("clinic_id", "=", clinic.ID).
		Where("brand_name", "=", "Paracetamol Uji").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/medications").
		Patch(fmt.Sprintf("/medications/%d", med.ID), url.Values{
			"category":     {category.Name},
			"brand_name":   {"Paracetamol Uji Edit"},
			"manufacturer": {"Pabrik Uji"},
			"generic_name": {"Paracetamol"},
			"dosage":       {"500"},
			"packaging":    {"10"},
			"buy_price":    {"4500"},
			"sell_price":   {"5500"},
			"stock":        {"25"},
			"purchased_at": {"2026-01-02"},
			"expires_at":   {"2028-01-02"},
		}).
		AssertRedirect("/medications")

	client.AssertDatabaseHas("medications", db.Values{
		"id":         med.ID,
		"brand_name": "Paracetamol Uji Edit",
		"stock":      25,
	})
	client.AssertDatabaseHas("medication_stock_logs", db.Values{
		"medication_id": med.ID,
		"type":          models.StockTypeIn,
		"reason":        models.StockReasonAdjustment,
		"quantity":      5,
		"stock_before":  20,
	})

	client.ActingAs(&owner).
		Get(fmt.Sprintf("/medications/%d/stocks", med.ID)).
		AssertOK().AssertInertia("medications/Stocks")
	client.ActingAs(&owner).Get("/medications").AssertOK().AssertInertia("medications/Index")
}

func TestProcedureUpdate(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Tindakan")
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/procedures").
		Post("/procedures", url.Values{
			"name":          {"Konsultasi"},
			"doctor_fee":    {"50000"},
			"assistant_fee": {"10000"},
		}).
		AssertRedirect("/procedures")

	proc, err := model.Query[models.Procedure]().
		Where("clinic_id", "=", clinic.ID).
		Where("name", "=", "Konsultasi").
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		From("/procedures").
		Patch(fmt.Sprintf("/procedures/%d", proc.ID), url.Values{
			"name":          {"Konsultasi Edit"},
			"doctor_fee":    {"70000"},
			"assistant_fee": {"15000"},
			"is_mandatory":  {"true"},
		}).
		AssertRedirect("/procedures")

	client.AssertDatabaseHas("procedures", db.Values{
		"id":            proc.ID,
		"name":          "Konsultasi Edit",
		"doctor_fee":    70000,
		"assistant_fee": 15000,
		"is_mandatory":  true,
	})
	client.ActingAs(&owner).Get("/procedures").AssertOK().AssertInertia("procedures/Index")
}

func TestScheduleReminderCanBeAddedToQueue(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Reminder")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})

	today := date.Now(client.Context()).Format("2006-01-02")
	client.ActingAs(&owner).
		From(fmt.Sprintf("/patients/%d", patient.ID)).
		Post(fmt.Sprintf("/patients/%d/schedules", patient.ID), url.Values{
			"agenda":     {"Kontrol Tekanan Darah"},
			"next_visit": {today},
		}).
		AssertRedirect(fmt.Sprintf("/patients/%d", patient.ID))

	schedule, err := model.Query[models.PatientSchedule]().
		Where("patient_id", "=", patient.ID).
		First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).Get("/schedules").AssertOK().AssertInertia("schedules/Index")

	client.ActingAs(&owner).
		From("/schedules").
		Post(fmt.Sprintf("/schedules/%d/queue", schedule.ID), nil).
		AssertRedirect("/schedules")

	client.AssertDatabaseHas("patient_schedules", db.Values{
		"id":     schedule.ID,
		"status": models.ScheduleStatusCompleted,
	})
	client.AssertDatabaseHas("visits", db.Values{
		"clinic_id":  clinic.ID,
		"patient_id": patient.ID,
		"status":     models.VisitStatusQueued,
	})
}

func TestFeedbackReplyAndBackupAndHPLPages(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Parity")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})

	client.ActingAs(&owner).
		From("/feedbacks").
		Post("/feedbacks", url.Values{
			"category": {"Request Fitur"},
			"message":  {"Tolong tambahkan fitur"},
		}).
		AssertRedirect("/feedbacks")

	fb, err := model.Query[models.Feedback]().Where("user_id", "=", owner.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&owner).
		From("/feedbacks").
		Post(fmt.Sprintf("/feedbacks/%d/replies", fb.ID), url.Values{"message": {"Siap kami proses"}}).
		AssertRedirect("/feedbacks")
	client.AssertDatabaseHas("feedback_replies", db.Values{
		"feedback_id": fb.ID,
		"user_id":     owner.ID,
		"message":     "Siap kami proses",
	})
	client.ActingAs(&owner).Get("/feedbacks").AssertOK().AssertInertia("feedbacks/Index")

	now := date.Now(client.Context())
	hpth := now.AddDate(0, 0, -280).Format("2006-01-02")
	visit := client.Create(factories.Visit, func(v *models.Visit) {
		v.ClinicID = clinic.ID
		v.PatientID = patient.ID
		v.VisitDate = now
	})
	record := client.Create(factories.MedicalRecord, func(r *models.MedicalRecord) {
		r.ClinicID = clinic.ID
		r.PatientID = patient.ID
		r.DoctorID = &owner.ID
		r.VisitID = &visit.ID
		r.SpecialtyType = models.SpecialtyObgyn
		r.SpecialtyData = map[string]any{"hpth": hpth}
	})

	date := now.Format("2006-01-02")
	client.ActingAs(&owner).
		Get(fmt.Sprintf("/medical-records/backup?date_start=%s&date_end=%s", date, date)).
		AssertOK().AssertInertia("medical-records/Backup")
	client.ActingAs(&owner).Get("/hpl/bulanan").AssertOK().AssertInertia("hpl/Index")
	client.ActingAs(&owner).Get("/hpl/mingguan").AssertOK().AssertInertia("hpl/Index")
	client.AssertDatabaseHas("medical_records", db.Values{"id": record.ID})
}

func TestDoctorQueueVisibilityIsLimitedToAssignedVisits(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	doctor := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Scope")
	if err != nil {
		t.Fatal(err)
	}
	if err := model.Create(client.Context(), &models.ClinicMember{
		ClinicID: clinic.ID,
		UserID:   doctor.ID,
		Role:     models.ClinicRoleDoctor,
	}); err != nil {
		t.Fatal(err)
	}
	if err := model.Update(client.Context(), &doctor, db.Values{"current_clinic_id": clinic.ID}); err != nil {
		t.Fatal(err)
	}

	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
	})
	now := date.Now(client.Context())
	client.Create(factories.Visit, func(v *models.Visit) {
		v.ClinicID = clinic.ID
		v.PatientID = patient.ID
		v.DoctorID = &owner.ID
		v.VisitDate = now
		v.Status = models.VisitStatusQueued
	})
	client.Create(factories.Visit, func(v *models.Visit) {
		v.ClinicID = clinic.ID
		v.PatientID = patient.ID
		v.DoctorID = &doctor.ID
		v.VisitDate = now
		v.Status = models.VisitStatusQueued
	})

	day := now.Format("2006-01-02")
	client.ActingAs(&doctor).
		Get(fmt.Sprintf("/visits?date=%s&stage=queued", day)).
		AssertOK().
		AssertInertia("visits/Index").
		AssertInertiaMatches(func(props *webtest.JSON) {
			props.Count("visits.data", 1).First("visits.data", func(v *webtest.JSON) {
				v.Equals("doctor_id", doctor.ID).Etc()
			})
		})

	client.ActingAs(&owner).
		Get(fmt.Sprintf("/visits?date=%s&stage=queued", day)).
		AssertOK().
		AssertInertia("visits/Index").
		AssertInertiaMatches(func(props *webtest.JSON) {
			props.Count("visits.data", 2)
		})

	client.ActingAs(&doctor).
		Get("/dashboard").
		AssertOK().
		AssertInertia("Dashboard").
		AssertInertiaMatches(func(props *webtest.JSON) {
			props.Count("examQueue", 1)
		})
}
