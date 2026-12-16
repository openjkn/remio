package visits

import (
	"net/http"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

type VisitFilter struct {
	Stage string `json:"stage"`
	Date  string `json:"date"`
	Q     string `json:"q"`
}

type StoreVisit struct {
	PatientID    *int64 `json:"patient_id"`
	DoctorID     *int64 `json:"doctor_id"`
	VisitDate    string `json:"visit_date"`
	Notes        string `json:"notes"`
	Name         string `json:"name"`
	NIK          string `json:"nik"`
	BirthDate    string `json:"birth_date"`
	Gender       string `json:"gender"`
	Phone        string `json:"phone"`
	Address      string `json:"address"`
	Email        string `json:"email"`
	Occupation   string `json:"occupation"`
	GuardianName string `json:"guardian_name"`
	Allergies    string `json:"allergies"`
}

func (f *StoreVisit) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Notes, rule.Max(1000)),
		rule.Field(&f.Name, rule.Max(255)),
		rule.Field(&f.NIK, rule.Max(25)),
		rule.Field(&f.Gender, rule.Max(20)),
		rule.Field(&f.Phone, rule.Max(50)),
		rule.Field(&f.Email, rule.Max(255)),
		rule.Field(&f.Occupation, rule.Max(100)),
		rule.Field(&f.GuardianName, rule.Max(100)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	filters, err := r.Query[VisitFilter]()
	if err != nil {
		return web.Fail(err)
	}

	visitDate := strings.TrimSpace(filters.Date)
	if visitDate == "" {
		visitDate = date.Now(r).Format("2006-01-02")
	}
	stage := strings.TrimSpace(filters.Stage)
	if stage == "" {
		stage = models.VisitStatusQueued
	}
	q := strings.TrimSpace(filters.Q)

	doctorOnly, err := policies.IsDoctorOnly(r, user)
	if err != nil {
		return web.Fail(err)
	}

	baseQuery := model.Query[models.Visit]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		Where("visit_date", "=", visitDate).
		Where("status", "!=", models.VisitStatusCancelled)
	if doctorOnly {
		baseQuery = baseQuery.Where("doctor_id", "=", user.ID)
	}

	if q != "" {
		like := "%" + q + "%"
		matchingPatients, err := model.Query[models.Patient]().
			Where("clinic_id", "=", *user.CurrentClinicID).
			WhereGroup(func(g *model.Builder[models.Patient]) *model.Builder[models.Patient] {
				return g.WhereLike("name", like, false).OrWhereLike("mr", like, false)
			}).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		if len(matchingPatients) == 0 {
			baseQuery = baseQuery.Where("id", "=", -1)
		} else {
			ids := make([]any, 0, len(matchingPatients))
			for _, p := range matchingPatients {
				ids = append(ids, p.ID)
			}
			baseQuery = baseQuery.WhereIn("patient_id", ids)
		}
	}

	allVisitsForDay, err := baseQuery.
		With("patient", "doctor").
		OrderBy("queue_number").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	statusCounts := map[string]int{
		"all":                       len(allVisitsForDay),
		models.VisitStatusQueued:    0,
		models.VisitStatusExamining: 0,
		models.VisitStatusPharmacy:  0,
		models.VisitStatusBilling:   0,
		models.VisitStatusCompleted: 0,
	}
	visits := make([]models.Visit, 0, len(allVisitsForDay))
	for _, v := range allVisitsForDay {
		statusCounts[v.Status]++
		if stage == "all" || v.Status == stage {
			visits = append(visits, v)
		}
	}

	patients, err := model.Query[models.Patient]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Limit(200).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	members, err := model.Query[models.ClinicMember]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		With("user").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("visits/Index", inertia.Props{
		"visits":       visits,
		"patients":     patients,
		"members":      members,
		"statusCounts": statusCounts,
		"filters": map[string]string{
			"stage": stage,
			"date":  visitDate,
			"q":     q,
		},
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	form, err := r.Validate[StoreVisit]()
	if err != nil {
		return web.Fail(err)
	}

	clinicID := *user.CurrentClinicID
	visitDate := date.Now(r)
	if raw := strings.TrimSpace(form.VisitDate); raw != "" {
		parsed, err := time.Parse("2006-01-02", raw)
		if err != nil {
			return web.Invalid("visit_date", "Format tanggal periksa tidak valid (YYYY-MM-DD).")
		}
		visitDate = parsed
	}

	if form.DoctorID != nil && *form.DoctorID > 0 {
		exists, err := model.Query[models.ClinicMember]().
			Where("clinic_id", "=", clinicID).
			Where("user_id", "=", *form.DoctorID).
			Exists(r)
		if err != nil {
			return web.Fail(err)
		}
		if !exists {
			return web.Invalid("doctor_id", "Dokter pemeriksa tidak ditemukan di klinik ini.")
		}
	}

	if form.PatientID != nil && *form.PatientID > 0 {
		patient, err := model.Find[models.Patient](r, *form.PatientID)
		if err != nil {
			return web.Fail(err)
		}
		if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
			return web.Fail(err)
		}
		if patient.ClinicID != clinicID {
			return web.Abort(http.StatusNotFound)
		}
		if _, err := actions.QueueVisit(r, clinicID, patient.ID, form.DoctorID, visitDate, form.Notes, user.ID); err != nil {
			return web.Fail(err)
		}
		inertia.Flash(r, "status", "Pasien berhasil didaftarkan ke antrian.")
		return web.Back()
	}

	if strings.TrimSpace(form.Name) == "" {
		return web.Invalid("name", "Pilih pasien lama atau isi nama pasien baru.")
	}

	var birthDate *time.Time
	if raw := strings.TrimSpace(form.BirthDate); raw != "" {
		parsed, err := time.Parse("2006-01-02", raw)
		if err != nil {
			return web.Invalid("birth_date", "Format tanggal lahir tidak valid (YYYY-MM-DD).")
		}
		birthDate = &parsed
	}

	if _, _, err := actions.RegisterPatient(r, clinicID, actions.PatientRegistration{
		Name:         form.Name,
		NIK:          form.NIK,
		BirthDate:    birthDate,
		Gender:       form.Gender,
		Phone:        form.Phone,
		Address:      form.Address,
		Email:        form.Email,
		Occupation:   form.Occupation,
		GuardianName: form.GuardianName,
		Allergies:    form.Allergies,
		AddToQueue:   true,
		DoctorID:     form.DoctorID,
		VisitDate:    visitDate,
		Notes:        form.Notes,
		CreatedBy:    user.ID,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pasien berhasil didaftarkan ke antrian.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	visit, err := model.FromRoute[models.Visit](r, "visit")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.DeleteVisit(&visit)); err != nil {
		return web.Fail(err)
	}
	if visit.Status != models.VisitStatusQueued {
		inertia.Flash(r, "status", "Antrian yang sudah diproses tidak dapat dihapus.")
		return web.Back()
	}

	if err := model.Delete(r, &visit); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Antrian kunjungan berhasil dihapus.")

	return web.Back()
}
