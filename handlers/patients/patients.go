package patients

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/str"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type PatientFilter struct {
	Q string `query:"q"`
}

type PatientForm struct {
	MR           string `json:"mr"`
	Name         string `json:"name"`
	NIK          string `json:"nik"`
	BirthDate    string `json:"birth_date"`
	Gender       string `json:"gender"`
	Email        string `json:"email" transform:"lowercase"`
	Phone        string `json:"phone"`
	Occupation   string `json:"occupation"`
	GuardianName string `json:"guardian_name"`
	Address      string `json:"address"`
	Allergies    string `json:"allergies"`
}

func (f *PatientForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.MR, rule.Max(25)),
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.NIK, rule.Max(25)),
		rule.Field(&f.Gender, rule.Max(20)),
		rule.Field(&f.Email, rule.Max(255)),
		rule.Field(&f.Phone, rule.Max(50)),
		rule.Field(&f.Occupation, rule.Max(100)),
		rule.Field(&f.GuardianName, rule.Max(100)),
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
				OrWhereLike("phone", pattern, false)
		})
	}

	total, err := query.Count(r)
	if err != nil {
		return web.Fail(err)
	}

	patients, err := query.OrderByDesc("id").Limit(50).Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("patients/Index", inertia.Props{
		"patients": patients,
		"total":    total,
		"filters":  filters,
	})
}

func Create(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	return inertia.Render("patients/Create")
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

	mr := strings.TrimSpace(form.MR)
	if mr == "" {
		mr = fmt.Sprintf("RM-%s-%s", date.Now(r).Format("20060102"), strings.ToUpper(str.Random(4)))
	}

	exists, err := model.Query[models.Patient]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		Where("mr", "=", mr).
		Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if exists {
		return web.Invalid("mr", "Nomor Rekam Medis sudah digunakan di klinik ini.")
	}

	patient := models.Patient{
		ClinicID:     *user.CurrentClinicID,
		MR:           mr,
		Name:         strings.TrimSpace(form.Name),
		NIK:          optionalString(form.NIK),
		BirthDate:    birthDate,
		Gender:       optionalString(form.Gender),
		Email:        optionalString(form.Email),
		Address:      optionalString(form.Address),
		Phone:        optionalString(form.Phone),
		Occupation:   optionalString(form.Occupation),
		GuardianName: optionalString(form.GuardianName),
		Allergies:    optionalString(form.Allergies),
		CreatedBy:    &user.ID,
	}
	if err := model.Create(r, &patient); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data pasien berhasil ditambahkan.")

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

	return inertia.Render("patients/Show", inertia.Props{
		"patient":   patient,
		"schedules": schedules,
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

	err = model.Update(r, &patient, db.Values{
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
	})
	if err != nil {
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

	if err := model.Delete(r, &patient); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data pasien berhasil dihapus.")

	return web.RedirectRoute("patients.index")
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
