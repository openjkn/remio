package patients

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

type PatientFilter struct {
	Q string `json:"q"`
}

type PatientForm struct {
	MR           string      `json:"mr"`
	Name         string      `json:"name"`
	NIK          string      `json:"nik"`
	BirthDate    string      `json:"birth_date"`
	Gender       string      `json:"gender"`
	Email        string      `json:"email" transform:"lowercase"`
	Phone        string      `json:"phone"`
	Occupation   string      `json:"occupation"`
	GuardianName string      `json:"guardian_name"`
	Address      string      `json:"address"`
	Allergies    string      `json:"allergies"`
	AddToQueue   bool        `json:"add_to_queue"`
	DoctorID     *int64      `json:"doctor_id"`
	VisitDate    string      `json:"visit_date"`
	Notes        string      `json:"notes"`
	Photo        *web.Upload `json:"photo"`
}

func (f *PatientForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.MR, rule.Max(25)),
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.NIK, rule.Max(25)),
		rule.Field(&f.BirthDate, rule.Required),
		rule.Field(&f.Gender, rule.Required, rule.In("Laki-Laki", "Perempuan")),
		rule.Field(&f.Email, rule.Max(255)),
		rule.Field(&f.Phone, rule.Max(50)),
		rule.Field(&f.Occupation, rule.Max(100)),
		rule.Field(&f.GuardianName, rule.Max(100)),
		rule.Field(&f.Notes, rule.Max(1000)),
		rule.Field(&f.Photo, rule.Image, rule.Max(2048)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	filters, err := r.Query[PatientFilter]()
	if err != nil {
		return web.Fail(err)
	}
	q := strings.TrimSpace(filters.Q)

	query := model.Query[models.Patient]().Where("clinic_id", "=", *user.CurrentClinicID)
	if q != "" {
		pattern := "%" + q + "%"
		query = query.WhereGroup(func(b *model.Builder[models.Patient]) *model.Builder[models.Patient] {
			return b.WhereLike("mr", pattern, false).
				OrWhereLike("name", pattern, false).
				OrWhereLike("nik", pattern, false).
				OrWhereLike("address", pattern, false).
				OrWhereLike("phone", pattern, false)
		})
	}

	patients, err := query.OrderByDesc("id").Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("patients/Index", inertia.Props{
		"patients": patients.WithQueryString(),
		"filters":  filters,
	})
}

func Create(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	members, err := model.Query[models.ClinicMember]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		With("user").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("patients/Create", inertia.Props{
		"members": members,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	form, err := r.Validate[PatientForm]()
	if err != nil {
		return web.Fail(err)
	}

	birthDate, err := parseOptionalDate(form.BirthDate)
	if err != nil {
		return web.Invalid("birth_date", "Format tanggal lahir tidak valid (YYYY-MM-DD).")
	}
	visitDate, err := parseOptionalDate(form.VisitDate)
	if err != nil {
		return web.Invalid("visit_date", "Format tanggal kunjungan tidak valid (YYYY-MM-DD).")
	}

	clinicID := *user.CurrentClinicID
	mr := strings.TrimSpace(form.MR)
	if mr != "" {
		exists, err := model.Query[models.Patient]().
			Where("clinic_id", "=", clinicID).
			Where("mr", "=", mr).
			Exists(r)
		if err != nil {
			return web.Fail(err)
		}
		if exists {
			return web.Invalid("mr", "Nomor Rekam Medis sudah digunakan di klinik ini.")
		}
	}

	if form.AddToQueue && form.DoctorID != nil && *form.DoctorID > 0 {
		if err := ensureClinicDoctor(r, clinicID, *form.DoctorID); err != nil {
			return web.Invalid("doctor_id", "Dokter pemeriksa tidak ditemukan di klinik ini.")
		}
	}

	photoPath := ""
	if form.Photo != nil {
		uploaded, err := storePatientPhoto(r, form.Photo)
		if err != nil {
			return web.Invalid("photo", "Gagal mengunggah foto pasien.")
		}
		photoPath = uploaded
	}

	var parsedVisit time.Time
	if visitDate != nil {
		parsedVisit = *visitDate
	}

	patient, visit, err := actions.RegisterPatient(r, clinicID, actions.PatientRegistration{
		MR:           mr,
		Name:         form.Name,
		NIK:          form.NIK,
		BirthDate:    birthDate,
		Gender:       form.Gender,
		Email:        form.Email,
		Address:      form.Address,
		Phone:        form.Phone,
		Occupation:   form.Occupation,
		GuardianName: form.GuardianName,
		Allergies:    form.Allergies,
		PhotoPath:    photoPath,
		AddToQueue:   form.AddToQueue,
		DoctorID:     form.DoctorID,
		VisitDate:    parsedVisit,
		Notes:        form.Notes,
		CreatedBy:    user.ID,
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data pasien berhasil ditambahkan.")

	if visit != nil {
		return web.RedirectRoute("visits.index")
	}
	return web.RedirectRoute("patients.show", "patient", &patient)
}

func Show(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}

	schedules, err := model.Query[models.PatientSchedule]().
		Where("patient_id", "=", patient.ID).
		OrderByDesc("next_visit").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	recordsQuery := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", patient.ClinicID).
		Where("patient_id", "=", patient.ID)
	if !user.IsAdmin() {
		recordsQuery = recordsQuery.WhereRaw("(doctor_id = ? OR doctor_id IS NULL)", user.ID)
	}
	records, err := recordsQuery.
		With("visit", "doctor").
		OrderByDesc("id").
		Limit(100).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("patients/Show", inertia.Props{
		"patient":   patient,
		"schedules": schedules,
		"records":   records,
	})
}

func Edit(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.UpdatePatient(&patient)); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("patients/Edit", inertia.Props{
		"patient": patient,
	})
}

func Update(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.UpdatePatient(&patient)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[PatientForm]()
	if err != nil {
		return web.Fail(err)
	}

	birthDate, err := parseOptionalDate(form.BirthDate)
	if err != nil {
		return web.Invalid("birth_date", "Format tanggal lahir tidak valid (YYYY-MM-DD).")
	}

	mr := strings.TrimSpace(form.MR)
	if mr == "" {
		mr = patient.MR
	}
	if mr != patient.MR {
		exists, err := model.Query[models.Patient]().
			Where("clinic_id", "=", patient.ClinicID).
			Where("mr", "=", mr).
			Where("id", "!=", patient.ID).
			Exists(r)
		if err != nil {
			return web.Fail(err)
		}
		if exists {
			return web.Invalid("mr", "Nomor Rekam Medis sudah digunakan di klinik ini.")
		}
	}

	values := db.Values{
		"mr":            mr,
		"name":          strings.TrimSpace(form.Name),
		"nik":           optionalString(form.NIK),
		"birth_date":    birthDate,
		"gender":        optionalString(form.Gender),
		"email":         optionalString(form.Email),
		"address":       optionalString(form.Address),
		"phone":         optionalString(form.Phone),
		"occupation":    optionalString(form.Occupation),
		"guardian_name": optionalString(form.GuardianName),
		"allergies":     optionalString(form.Allergies),
	}
	if form.Photo != nil {
		uploaded, err := storePatientPhoto(r, form.Photo)
		if err != nil {
			return web.Invalid("photo", "Gagal mengunggah foto pasien.")
		}
		values["photo_path"] = uploaded
	}

	if err := model.Update(r, &patient, values); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data pasien berhasil diperbarui.")

	return web.RedirectRoute("patients.show", "patient", &patient)
}

func Destroy(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.DeletePatient(&patient)); err != nil {
		return web.Fail(err)
	}

	for _, table := range []string{"visits", "medical_records", "invoices"} {
		exists, err := db.Table(table).Where("patient_id", "=", patient.ID).Exists(r)
		if err != nil {
			return web.Fail(err)
		}
		if exists {
			inertia.Flash(r, "status", "Data pasien tidak dapat dihapus karena sudah memiliki transaksi.")
			return web.RedirectRoute("patients.index")
		}
	}

	if err := model.Delete(r, &patient); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data pasien berhasil dihapus.")

	return web.RedirectRoute("patients.index")
}

func storePatientPhoto(r *web.Request, upload *web.Upload) (string, error) {
	disk := storage.Use("public")
	path, err := upload.Store(r, disk, "patients")
	if err != nil {
		return "", err
	}
	if url, err := disk.URL(r, path); err == nil && url != "" {
		return url, nil
	}
	return "/storage/" + path, nil
}

func ensureClinicDoctor(r *web.Request, clinicID, doctorID int64) error {
	exists, err := model.Query[models.ClinicMember]().
		Where("clinic_id", "=", clinicID).
		Where("user_id", "=", doctorID).
		Exists(r)
	if err != nil {
		return err
	}
	if !exists {
		return fmt.Errorf("doctor is not a clinic member")
	}
	return nil
}

func parseOptionalDate(raw string) (*time.Time, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return nil, nil
	}
	t, err := time.Parse("2006-01-02", trimmed)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func optionalString(s string) *string {
	trimmed := strings.TrimSpace(s)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}
