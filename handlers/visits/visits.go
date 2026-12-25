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
	if visitDate != "" {
		if _, err := time.Parse("2006-01-02", visitDate); err != nil {
			return web.Invalid("date", "Format tanggal tidak valid (YYYY-MM-DD).")
		}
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

	// Without a date every unfinished visit is listed, so patients left over
	// from previous days stay visible until they are handled.
	filtered := func() *model.Builder[models.Visit] {
		query := model.Query[models.Visit]().
			Where("clinic_id", "=", *user.CurrentClinicID).
			Where("status", "!=", models.VisitStatusCancelled)
		if visitDate != "" {
			query = query.Where("visit_date", "=", visitDate)
		}
		if doctorOnly {
			query = query.Where("doctor_id", "=", user.ID)
		}
		if q != "" {
			like := "%" + q + "%"
			query = query.WhereHas("patient", func(b *model.Builder[models.Patient]) *model.Builder[models.Patient] {
				return b.WhereGroup(func(g *model.Builder[models.Patient]) *model.Builder[models.Patient] {
					return g.WhereLike("name", like, false).OrWhereLike("mr", like, false)
				})
			})
		}
		return query
	}

	statusCounts := map[string]int{"all": 0}
	for _, status := range []string{
		models.VisitStatusQueued,
		models.VisitStatusExamining,
		models.VisitStatusPharmacy,
		models.VisitStatusBilling,
		models.VisitStatusCompleted,
	} {
		count, err := filtered().Where("status", "=", status).Count(r)
		if err != nil {
			return web.Fail(err)
		}
		statusCounts[status] = count
		statusCounts["all"] += count
	}
	statusCounts[models.VisitStatusExamining] += statusCounts[models.VisitStatusQueued]

	query := filtered()
	switch stage {
	case "all":
	case models.VisitStatusExamining:
		query = query.WhereIn("status", []any{models.VisitStatusQueued, models.VisitStatusExamining})
	default:
		query = query.Where("status", "=", stage)
	}
	if visitDate == "" && (stage == "all" || stage == models.VisitStatusCompleted) {
		query = query.OrderByDesc("visit_date").OrderByDesc("id")
	} else {
		query = query.OrderBy("visit_date").OrderBy("queue_number").OrderBy("id")
	}
	visits, err := query.With("patient", "doctor").Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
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
		"visits":       visits.WithQueryString(),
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

	birthDate, err := time.Parse("2006-01-02", strings.TrimSpace(form.BirthDate))
	if err != nil {
		return web.Invalid("birth_date", "Isi tanggal lahir pasien (YYYY-MM-DD).")
	}
	if form.Gender != "Laki-Laki" && form.Gender != "Perempuan" {
		return web.Invalid("gender", "Pilih jenis kelamin pasien.")
	}

	if _, _, err := actions.RegisterPatient(r, clinicID, actions.PatientRegistration{
		Name:         form.Name,
		NIK:          form.NIK,
		BirthDate:    &birthDate,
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
