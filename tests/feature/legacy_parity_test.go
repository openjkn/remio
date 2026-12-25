package feature_test

import (
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"testing"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestMedicalRecordsBelongToTheirAuthor(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Penulis RM")
	if err != nil {
		t.Fatal(err)
	}
	colleague := client.Create(factories.User, func(u *models.User) { u.CurrentClinicID = &clinic.ID })
	if err := model.Create(client.Context(), &models.ClinicMember{
		ClinicID: clinic.ID, UserID: colleague.ID, Role: models.ClinicRoleDoctor,
	}); err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
		p.Name = "Pasien Milik Bersama"
	})
	newRecord := func(assessment string, locked bool) models.MedicalRecord {
		return client.Create(factories.MedicalRecord, func(m *models.MedicalRecord) {
			m.ClinicID = clinic.ID
			m.PatientID = patient.ID
			m.DoctorID = &owner.ID
			m.Assessment = &assessment
			m.Locked = locked
		})
	}
	record := newRecord("ASESMEN-TERBUKA", false)
	locked := newRecord("ASESMEN-TERKUNCI", true)

	client.ActingAs(&owner).Get("/medical-records?q=milik").AssertOK().AssertSee("ASESMEN-TERBUKA")
	client.ActingAs(&owner).Get("/medical-records?q=tidakada").AssertOK().AssertDontSee("ASESMEN-TERBUKA")
	client.ActingAs(&owner).Get(fmt.Sprintf("/patients/%d", patient.ID)).AssertOK().AssertSee("ASESMEN-TERBUKA")
	client.ActingAs(&colleague).Get("/medical-records").AssertOK().AssertDontSee("ASESMEN-TERBUKA")
	client.ActingAs(&colleague).Delete(fmt.Sprintf("/medical-records/%d", record.ID)).AssertNotFound()

	client.ActingAs(&owner).Delete(fmt.Sprintf("/medical-records/%d", locked.ID)).AssertForbidden()
	client.ActingAs(&owner).Delete(fmt.Sprintf("/medical-records/%d", record.ID)).AssertRedirect("/medical-records")
	client.AssertDatabaseMissing("medical_records", db.Values{"id": record.ID})
	client.AssertDatabaseHas("medical_records", db.Values{"id": locked.ID})

	tpl := client.Create(factories.SoapTemplate, func(s *models.SoapTemplate) {
		s.ClinicID = clinic.ID
		s.UserID = &owner.ID
	})
	client.ActingAs(&colleague).Delete(fmt.Sprintf("/soap-templates/%d", tpl.ID)).AssertNotFound()

	client.ActingAs(&colleague).Get("/doctors").AssertForbidden()
	client.ActingAs(&owner).Get("/doctors").AssertOK()
}

func TestPatientCardDiaryAndScheduleEdit(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	outsider := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Kartu")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := actions.CreateClinicForUser(client.Context(), &outsider, "Klinik Lain"); err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) { p.ClinicID = clinic.ID })
	content := "Hari ini mual"
	if err := model.Create(client.Context(), &models.PatientDiary{PatientID: patient.ID, Content: &content}); err != nil {
		t.Fatal(err)
	}

	card := fmt.Sprintf("/patients/%d/card", patient.ID)
	diary := fmt.Sprintf("/patients/%d/diary", patient.ID)
	client.ActingAs(&owner).Get(card).AssertOK().AssertInertia("patients/Card")
	client.ActingAs(&owner).Get(diary).AssertOK().AssertInertia("patients/Diary").AssertSee(content)
	client.ActingAs(&outsider).Get(card).AssertNotFound()
	client.ActingAs(&outsider).Get(diary).AssertNotFound()

	schedule := client.Create(factories.PatientSchedule, func(s *models.PatientSchedule) {
		s.ClinicID = clinic.ID
		s.PatientID = patient.ID
		s.CreatedBy = &owner.ID
	})
	client.ActingAs(&owner).From("/schedules").Patch(fmt.Sprintf("/schedules/%d", schedule.ID), url.Values{
		"agenda": {"Kontrol jahitan"}, "next_visit": {"2027-02-03"}, "notes": {"Bawa hasil lab"},
	}).AssertRedirect("/schedules")
	client.AssertDatabaseHas("patient_schedules", db.Values{
		"id": schedule.ID, "agenda": "Kontrol jahitan", "notes": "Bawa hasil lab", "status": schedule.Status,
	})
	client.ActingAs(&owner).From("/schedules").Patch(fmt.Sprintf("/schedules/%d", schedule.ID), url.Values{
		"status": {models.ScheduleStatusCancelled},
	}).AssertRedirect("/schedules")
	client.AssertDatabaseHas("patient_schedules", db.Values{
		"id": schedule.ID, "agenda": "Kontrol jahitan", "status": models.ScheduleStatusCancelled,
	})
}

func TestFeedbackCanBeEditedAndTracksUnreadReplies(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	user := client.Create(factories.User)
	stranger := client.Create(factories.User)
	feedback := models.Feedback{UserID: user.ID, Category: "Lainnya", Message: "Awal", Status: models.FeedbackStatusOpen}
	if err := model.Create(client.Context(), &feedback); err != nil {
		t.Fatal(err)
	}
	path := fmt.Sprintf("/feedbacks/%d", feedback.ID)

	client.ActingAs(&stranger).Patch(path, url.Values{"category": {"Lainnya"}, "message": {"X"}}).AssertNotFound()
	client.ActingAs(&user).From("/feedbacks").
		Patch(path, url.Values{"category": {"Request Fitur"}, "message": {"Diubah"}}).AssertRedirect("/feedbacks")
	client.AssertDatabaseHas("feedbacks", db.Values{"id": feedback.ID, "category": "Request Fitur", "message": "Diubah"})

	client.ActingAs(&admin).From("/feedbacks").Post(path+"/replies", url.Values{"message": {"Siap"}}).AssertRedirect("/feedbacks")
	client.AssertDatabaseHas("feedbacks", db.Values{"id": feedback.ID, "status": models.FeedbackStatusReplied})
	client.ActingAs(&user).From("/feedbacks").Post(path+"/replies", url.Values{"message": {"Terima kasih"}}).AssertRedirect("/feedbacks")
	client.AssertDatabaseHas("feedbacks", db.Values{"id": feedback.ID, "status": models.FeedbackStatusOpen})

	client.ActingAs(&stranger).Delete(path).AssertNotFound()
	client.ActingAs(&user).From("/feedbacks").Delete(path).AssertRedirect("/feedbacks")
	client.AssertDatabaseMissing("feedbacks", db.Values{"id": feedback.ID})
}

func TestAdminClinicDetailExportAndReset(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	doctor := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &doctor, "Klinik Reset")
	if err != nil {
		t.Fatal(err)
	}
	other := client.Create(factories.User)
	otherClinic, err := actions.CreateClinicForUser(client.Context(), &other, "Klinik Tetangga")
	if err != nil {
		t.Fatal(err)
	}

	seed := func(clinicID, doctorID int64) models.Visit {
		patient := client.Create(factories.Patient, func(p *models.Patient) { p.ClinicID = clinicID })
		visit := client.Create(factories.Visit, func(v *models.Visit) {
			v.ClinicID = clinicID
			v.PatientID = patient.ID
		})
		subjective := "<p>Demam &amp;\n\tbatuk</p>"
		for range 2 {
			client.Create(factories.MedicalRecord, func(m *models.MedicalRecord) {
				m.ClinicID = clinicID
				m.PatientID = patient.ID
				m.VisitID = &visit.ID
				m.DoctorID = &doctorID
				m.Anamnesis = &subjective
			})
		}
		return visit
	}
	visit := seed(clinic.ID, doctor.ID)
	otherVisit := seed(otherClinic.ID, other.ID)

	detail := fmt.Sprintf("/admin/clinics/%d", clinic.ID)
	client.ActingAs(&doctor).Get(detail).AssertForbidden()
	client.ActingAs(&admin).Get(detail).AssertOK().AssertInertia("admin/ClinicShow")

	export := fmt.Sprintf("/admin/users/%d/records.xlsx", doctor.ID)
	client.ActingAs(&doctor).Get(export).AssertForbidden()
	client.ActingAs(&admin).Get(export).AssertOK().
		AssertHeaderContains("Content-Disposition", fmt.Sprintf("dokter_%d_rm.xlsx", doctor.ID))
	client.ActingAs(&admin).Get(fmt.Sprintf("/admin/users/%d/soap-templates.xlsx", doctor.ID)).AssertOK()

	// RM Ganda removes only what was selected.
	client.ActingAs(&admin).Get("/admin/duplicate-records").AssertOK().AssertInertia("admin/DuplicateRecords")
	duplicates, err := model.Query[models.MedicalRecord]().Where("visit_id", "=", visit.ID).OrderBy("id").Get(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&admin).From("/admin/duplicate-records").
		DeleteJSON("/admin/duplicate-records", map[string]any{"record_ids": []int64{duplicates[1].ID}})
	client.AssertDatabaseMissing("medical_records", db.Values{"id": duplicates[1].ID})
	client.AssertDatabaseHas("medical_records", db.Values{"id": duplicates[0].ID})

	client.ActingAs(&doctor).Delete(detail + "/records").AssertForbidden()
	client.ActingAs(&admin).From(detail).Delete(detail + "/records").AssertRedirect(detail)
	client.AssertDatabaseMissing("medical_records", db.Values{"clinic_id": clinic.ID})
	client.AssertDatabaseMissing("visits", db.Values{"clinic_id": clinic.ID})
	client.AssertDatabaseHas("patients", db.Values{"clinic_id": clinic.ID})
	client.AssertDatabaseHas("visits", db.Values{"id": otherVisit.ID})
}

func TestAdminCanSimulateADoctorAndReturn(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	doctor := client.Create(factories.User)
	if _, err := actions.CreateClinicForUser(client.Context(), &doctor, "Klinik Simulasi"); err != nil {
		t.Fatal(err)
	}
	profile, err := model.Query[models.DoctorProfile]().Where("user_id", "=", doctor.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	start := fmt.Sprintf("/admin/doctors/%d/simulation", profile.ID)

	client.ActingAs(&doctor).Post(start, nil).AssertForbidden()
	client.ActingAs(&doctor).Delete("/simulation").AssertNotFound()

	client.ActingAs(&admin).Post(start, nil).AssertRedirect("/dashboard")
	client.Get("/dashboard").AssertSee(`"simulating":true`).AssertSee(doctor.Email)
	client.Get("/admin/clinics").AssertForbidden()

	client.Delete("/simulation").AssertRedirect("/admin/doctors")
	client.Get("/admin/clinics").AssertOK().AssertSee(`"simulating":false`)
}

func TestAnnouncementsAppearOnLoginOnlyWhileActive(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	client.ActingAs(&admin).From("/admin/announcements").Post("/admin/announcements", url.Values{
		"title": {"Pengumuman"}, "body": {"LAYANAN-GRATIS"},
	}).AssertRedirect("/admin/announcements")
	item, err := model.Query[models.Announcement]().Where("body", "=", "LAYANAN-GRATIS").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.Post("/logout", nil)
	client.Get("/login").AssertOK().AssertSee("LAYANAN-GRATIS")

	path := fmt.Sprintf("/admin/announcements/%d", item.ID)
	client.ActingAs(&admin).From("/admin/announcements").Patch(path, url.Values{
		"title": {"Pengumuman"}, "body": {"LAYANAN-GRATIS"}, "is_active": {"false"},
	}).AssertRedirect("/admin/announcements")
	client.Post("/logout", nil)
	client.Get("/login").AssertOK().AssertDontSee("LAYANAN-GRATIS")

	client.ActingAs(&admin).From("/admin/announcements").Delete(path).AssertRedirect("/admin/announcements")
	client.AssertDatabaseMissing("announcements", db.Values{"id": item.ID})
}

func TestDeletingUsersSuspendsThem(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User.State(factories.Admin))
	doctor := client.Create(factories.User)
	if _, err := actions.CreateClinicForUser(client.Context(), &doctor, "Klinik Nonaktif"); err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&admin).From("/admin/users").Delete(fmt.Sprintf("/admin/users/%d", doctor.ID)).AssertRedirect("/admin/users")
	fresh, err := model.Find[models.User](client.Context(), doctor.ID)
	if err != nil {
		t.Fatal(err)
	}
	if !fresh.IsSuspended() {
		t.Fatal("expected the user to be suspended")
	}
	client.ActingAs(&admin).Get("/admin/doctors").AssertOK().AssertDontSee(doctor.Email)
}

func TestProfileRegionsMustMatch(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	regencies, err := model.Query[models.Regency]().OrderBy("id").Get(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(regencies) != 514 {
		t.Fatalf("expected 514 regencies, got %d", len(regencies))
	}
	first, last := regencies[0], regencies[len(regencies)-1]
	form := url.Values{
		"name": {user.Name}, "email": {user.Email},
		"province_id": {fmt.Sprint(first.ProvinceID)}, "regency_id": {fmt.Sprint(last.ID)},
	}
	client.ActingAs(&user).From("/settings/profile").Patch("/settings/profile", form).AssertInvalid("regency_id")
	form.Set("regency_id", fmt.Sprint(first.ID))
	client.ActingAs(&user).From("/settings/profile").Patch("/settings/profile", form).AssertRedirect("/settings/profile")
	client.AssertDatabaseHas("doctor_profiles", db.Values{"user_id": user.ID, "regency_id": first.ID})
}

func TestAttachmentsRejectUnsupportedFiles(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Lampiran Aman")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) { p.ClinicID = clinic.ID })
	record := client.Create(factories.MedicalRecord, func(m *models.MedicalRecord) {
		m.ClinicID = clinic.ID
		m.PatientID = patient.ID
		m.DoctorID = &owner.ID
	})
	path := fmt.Sprintf("/medical-records/%d/attachments", record.ID)
	client.ActingAs(&owner).From("/medical-records").
		Upload(path, nil, webtest.FakeFile("file", "skrip.html", 1)).
		AssertInvalid("file")
	client.AssertDatabaseMissing("medical_record_attachments", db.Values{"medical_record_id": record.ID})
}

func TestInvoiceAndRecordFilters(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Filter")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) {
		p.ClinicID = clinic.ID
		p.Name = "Sari Filter"
	})
	invoice := models.Invoice{
		ClinicID: clinic.ID, PatientID: patient.ID, InvoiceNumber: "INVFILTER01",
		PaidAt: time.Date(2026, 12, 20, 3, 0, 0, 0, time.UTC),
	}
	if err := model.Create(client.Context(), &invoice); err != nil {
		t.Fatal(err)
	}
	for query, found := range map[string]bool{
		"invoice=filter01": true, "invoice=zzz": false, "q=sari": true, "q=budi": false,
		"date=2026-12-20": true, "date=2026-12-21": false,
	} {
		body := client.ActingAs(&owner).Get("/invoices?" + query).AssertOK().Body
		if strings.Contains(body, "INVFILTER01") != found {
			t.Errorf("/invoices?%s: expected found=%v", query, found)
		}
	}
}

func TestColleaguesNotesAreHiddenFromPatientHistory(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Rahasia")
	if err != nil {
		t.Fatal(err)
	}
	colleague := client.Create(factories.User)
	patient := client.Create(factories.Patient, func(p *models.Patient) { p.ClinicID = clinic.ID })
	note, weight := "CATATAN-RAHASIA-KOLEGA", 61.5
	client.Create(factories.MedicalRecord, func(m *models.MedicalRecord) {
		m.ClinicID = clinic.ID
		m.PatientID = patient.ID
		m.DoctorID = &colleague.ID
		m.Assessment = &note
		m.WeightKg = &weight
	})
	own := client.Create(factories.MedicalRecord, func(m *models.MedicalRecord) {
		m.ClinicID = clinic.ID
		m.PatientID = patient.ID
		m.DoctorID = &owner.ID
	})

	for _, path := range []string{
		fmt.Sprintf("/medical-records/%d", own.ID),
		fmt.Sprintf("/medical-records/%d/edit", own.ID),
		fmt.Sprintf("/medical-records/create?patient_id=%d", patient.ID),
		fmt.Sprintf("/patients/%d", patient.ID),
		fmt.Sprintf("/patients/%d/resume", patient.ID),
	} {
		body := client.ActingAs(&owner).Get(path).AssertOK().Body
		if strings.Contains(body, note) {
			t.Errorf("%s exposes a colleague's notes", path)
		}
	}
}

func TestMedicationCategoriesAreFreeText(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	if _, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Golongan"); err != nil {
		t.Fatal(err)
	}
	form := url.Values{
		"brand_name": {"Obat A"}, "generic_name": {"Generik"}, "category": {"Golongan Baru"},
		"dosage": {"0"}, "packaging": {"0"}, "buy_price": {"0"}, "sell_price": {"0"}, "stock": {"5"},
	}
	client.ActingAs(&owner).From("/medications").Post("/medications", form).AssertRedirect("/medications")
	form.Set("brand_name", "Obat B")
	form.Set("category", "golongan baru")
	client.ActingAs(&owner).From("/medications").Post("/medications", form).AssertRedirect("/medications")

	client.AssertDatabaseHas("medications", db.Values{"brand_name": "Obat A", "category": "Golongan Baru"})
	client.AssertDatabaseHas("medications", db.Values{"brand_name": "Obat B", "category": "golongan baru"})
	categories, err := model.Query[models.DrugCategory]().Count(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if categories != 0 {
		t.Errorf("typed categories must stay out of the master list, got %d", categories)
	}
}

func TestQueuesKeepUnfinishedVisitsFromPreviousDays(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Antrian")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) { p.ClinicID = clinic.ID })
	yesterday := time.Now().AddDate(0, 0, -1)
	for _, status := range []string{models.VisitStatusQueued, models.VisitStatusExamining, models.VisitStatusPharmacy} {
		client.Create(factories.Visit, func(v *models.Visit) {
			v.ClinicID = clinic.ID
			v.PatientID = patient.ID
			v.DoctorID = &owner.ID
			v.VisitDate = yesterday
			v.Status = status
		})
	}

	for path, want := range map[string]int{
		"/visits":                 1,
		"/visits?stage=examining": 2,
		"/visits?stage=pharmacy":  1,
		"/visits?stage=pharmacy&date=" + time.Now().Format("2006-01-02"): 0,
	} {
		client.ActingAs(&owner).Get(path).AssertOK().AssertInertiaMatches(func(props *webtest.JSON) {
			props.Count("visits.data", want)
		})
	}
}

func TestEditingARecordKeepsOtherSpecialtyData(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	clinic, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Spesialis")
	if err != nil {
		t.Fatal(err)
	}
	patient := client.Create(factories.Patient, func(p *models.Patient) { p.ClinicID = clinic.ID })
	record := models.MedicalRecord{
		ClinicID: clinic.ID, PatientID: patient.ID, DoctorID: &owner.ID,
		SpecialtyType: models.SpecialtyObgyn, SpecialtyData: map[string]any{"hpth": "2026-09-01"},
	}
	if err := model.Create(client.Context(), &record); err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).PatchJSON(fmt.Sprintf("/medical-records/%d", record.ID), map[string]any{
		"patient_id": patient.ID, "anamnesis": "Kontrol",
	})

	if err := model.Refresh(client.Context(), &record); err != nil {
		t.Fatal(err)
	}
	if record.SpecialtyType != models.SpecialtyObgyn || record.SpecialtyData["hpth"] != "2026-09-01" {
		t.Fatalf("specialty data was lost: %q %#v", record.SpecialtyType, record.SpecialtyData)
	}
}

func TestValidationMessagesAreInIndonesian(t *testing.T) {
	client := tests.New(t)

	response := client.PostJSON("/register", map[string]any{"email": "bukan-email"}).AssertStatus(http.StatusUnprocessableEntity)

	for _, message := range []string{"Nama wajib diisi.", "Email harus berupa alamat email yang valid."} {
		if !strings.Contains(response.Body, message) {
			t.Errorf("expected %q in %s", message, response.Body)
		}
	}
}

func TestOnlyPlatformAdminsVerifyUsersByHand(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User, func(u *models.User) { u.Role = models.UserRoleAdmin })
	user := client.Create(factories.User, func(u *models.User) { u.EmailVerifiedAt = nil })
	url := fmt.Sprintf("/admin/users/%d/verification", user.ID)

	client.ActingAs(&user).PostJSON(url, nil).AssertStatus(http.StatusForbidden)
	client.ActingAs(&admin).Post(url, nil)

	if err := model.Refresh(client.Context(), &user); err != nil {
		t.Fatal(err)
	}
	if !user.HasVerifiedEmail() {
		t.Fatal("expected the user to be verified")
	}
}

func TestClinicAdminsKeepDoctorDetails(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	if _, err := actions.CreateClinicForUser(client.Context(), &owner, "Klinik Data Dokter"); err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).Post("/doctors", url.Values{
		"role":       {"doctor"},
		"username":   {"dokterbaru"},
		"password":   {"rahasia-dokter-1"},
		"name":       {"dr. Baru"},
		"email":      {"dokterbaru@example.test"},
		"birth_date": {"1990-02-03"},
		"phone_alt":  {"0812000"},
		"alumni":     {"FK Uji"},
	})
	client.AssertDatabaseHas("doctor_profiles", db.Values{"phone_alt": "0812000", "alumni": "FK Uji"})

	member, err := model.Query[models.ClinicMember]().Where("role", "=", models.ClinicRoleDoctor).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&owner).Patch(fmt.Sprintf("/doctors/%d", member.ID), url.Values{
		"name":   {"dr. Ubah"},
		"alumni": {"FK Lain"},
	})
	client.AssertDatabaseHas("users", db.Values{"id": member.UserID, "name": "dr. Ubah"})
	client.AssertDatabaseHas("doctor_profiles", db.Values{"user_id": member.UserID, "alumni": "FK Lain"})

	doctor, err := model.Find[models.User](client.Context(), member.UserID)
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&doctor).PatchJSON(fmt.Sprintf("/doctors/%d", member.ID), map[string]any{"name": "x"}).
		AssertForbidden()
}
