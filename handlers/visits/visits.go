package visits

import (
	"context"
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

type VisitFilter struct {
	Stage string `query:"stage"`
	Date  string `query:"date"`
}

type StoreVisit struct {
	PatientID *int64 `json:"patient_id"`
	DoctorID  *int64 `json:"doctor_id"`
	VisitDate string `json:"visit_date"`
	Notes     string `json:"notes"`
	Name      string `json:"name"`
	NIK       string `json:"nik"`
	BirthDate string `json:"birth_date"`
	Gender    string `json:"gender"`
	Phone     string `json:"phone"`
	Address   string `json:"address"`
}

func (f *StoreVisit) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Notes, rule.Max(1000)),
		rule.Field(&f.Name, rule.Max(255)),
		rule.Field(&f.NIK, rule.Max(25)),
		rule.Field(&f.Gender, rule.Max(20)),
		rule.Field(&f.Phone, rule.Max(50)),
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
		stage = "all"
	}

	query := model.Query[models.Visit]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		Where("visit_date", "=", visitDate)

	if stage != "all" {
		query = query.Where("status", "=", stage)
	}

	visits, err := query.
		With("patient", "doctor").
		OrderBy("queue_number").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	patients, err := model.Query[models.Patient]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Limit(100).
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
		"visits":   visits,
		"patients": patients,
		"members":  members,
		"filters": map[string]string{
			"stage": stage,
			"date":  visitDate,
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

	visitDate := date.Now(r)
	if strings.TrimSpace(form.VisitDate) != "" {
		parsed, err := time.Parse("2006-01-02", strings.TrimSpace(form.VisitDate))
		if err != nil {
			return web.Invalid("visit_date", "Format tanggal periksa tidak valid (YYYY-MM-DD).")
		}
		visitDate = parsed
	}

	var patientID int64
	if form.PatientID != nil && *form.PatientID > 0 {
		patient, err := model.Find[models.Patient](r, *form.PatientID)
		if err != nil {
			return web.Fail(err)
		}
		if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
			return web.Fail(err)
		}
		if patient.ClinicID != *user.CurrentClinicID {
			return web.Abort(http.StatusNotFound)
		}
		patientID = patient.ID
	} else {
		if strings.TrimSpace(form.Name) == "" {
			return web.Invalid("name", "Pilih pasien lama atau isi nama pasien baru.")
		}
	}

	var birthDate *time.Time
	if raw := strings.TrimSpace(form.BirthDate); raw != "" && patientID == 0 {
		parsed, err := time.Parse("2006-01-02", raw)
		if err != nil {
			return web.Invalid("birth_date", "Format tanggal lahir tidak valid (YYYY-MM-DD).")
		}
		birthDate = &parsed
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if patientID == 0 {
			mr := fmt.Sprintf("RM-%s-%s", date.Now(ctx).Format("20060102"), strings.ToUpper(str.Random(4)))
			patient := models.Patient{
				ClinicID:  *user.CurrentClinicID,
				MR:        mr,
				Name:      strings.TrimSpace(form.Name),
				NIK:       optVisitStr(form.NIK),
				BirthDate: birthDate,
				Gender:    optVisitStr(form.Gender),
				Phone:     optVisitStr(form.Phone),
				Address:   optVisitStr(form.Address),
				CreatedBy: &user.ID,
			}
			if err := model.Create(ctx, &patient); err != nil {
				return err
			}
			patientID = patient.ID
		}

		count, err := model.Query[models.Visit]().
			Where("clinic_id", "=", *user.CurrentClinicID).
			Where("visit_date", "=", visitDate.Format("2006-01-02")).
			Count(ctx)
		if err != nil {
			return err
		}

		now := date.Now(ctx)
		visit := models.Visit{
			ClinicID:    *user.CurrentClinicID,
			PatientID:   patientID,
			DoctorID:    form.DoctorID,
			QueueNumber: count + 1,
			VisitDate:   visitDate,
			CheckedInAt: &now,
			Status:      models.VisitStatusQueued,
			Notes:       optVisitStr(form.Notes),
			CreatedBy:   &user.ID,
		}
		return model.Create(ctx, &visit)
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pasien berhasil didaftarkan ke antrian.")

	return web.Back()
}

func optVisitStr(s string) *string {
	t := strings.TrimSpace(s)
	if t == "" {
		return nil
	}
	return &t
}

func Destroy(r *web.Request) *web.Response {
	visit, err := model.FromRoute[models.Visit](r, "visit")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.DeleteVisit(&visit)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &visit); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Antrian kunjungan berhasil dihapus.")

	return web.Back()
}
