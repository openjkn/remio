package patientschedules

import (
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

type StoreSchedule struct {
	Agenda    string `json:"agenda"`
	NextVisit string `json:"next_visit"`
	Notes     string `json:"notes"`
}

func (f *StoreSchedule) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Agenda, rule.Required, rule.Max(255)),
		rule.Field(&f.NextVisit, rule.Required),
		rule.Field(&f.Notes, rule.Max(1000)),
	)
}

type Filter struct {
	Q string `json:"q"`
}

type UpdateSchedule struct {
	Status    string `json:"status"`
	Agenda    string `json:"agenda"`
	NextVisit string `json:"next_visit"`
	Notes     string `json:"notes"`
}

func (f *UpdateSchedule) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Agenda, rule.Max(255)),
		rule.Field(&f.Notes, rule.Max(1000)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.PatientSchedule]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		Where("created_by", "=", user.ID)
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereHas("patient", func(b *model.Builder[models.Patient]) *model.Builder[models.Patient] {
			return b.WhereGroup(func(g *model.Builder[models.Patient]) *model.Builder[models.Patient] {
				return g.WhereLike("name", like, false).OrWhereLike("mr", like, false)
			})
		})
	}

	schedules, err := query.
		With("patient").
		OrderByDesc("next_visit").
		OrderByDesc("id").
		Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("schedules/Index", inertia.Props{
		"schedules": schedules.WithQueryString(),
		"filters":   filters,
	})
}

func Store(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreSchedule]()
	if err != nil {
		return web.Fail(err)
	}

	visitDate, err := time.Parse("2006-01-02", strings.TrimSpace(form.NextVisit))
	if err != nil {
		return web.Invalid("next_visit", "Format tanggal kontrol tidak valid (YYYY-MM-DD).")
	}

	var notes *string
	if trimmed := strings.TrimSpace(form.Notes); trimmed != "" {
		notes = &trimmed
	}

	user := models.CurrentUser(r)
	schedule := models.PatientSchedule{
		ClinicID:  patient.ClinicID,
		PatientID: patient.ID,
		Agenda:    strings.TrimSpace(form.Agenda),
		Notes:     notes,
		NextVisit: visitDate,
		Status:    models.ScheduleStatusScheduled,
		CreatedBy: &user.ID,
	}
	if err := model.Create(r, &schedule); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Jadwal kontrol pasien berhasil ditambahkan.")

	return web.Back()
}

func AddToQueue(r *web.Request) *web.Response {
	schedule, err := model.FromRoute[models.PatientSchedule](r, "schedule")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManagePatientSchedule(&schedule)); err != nil {
		return web.Fail(err)
	}
	if schedule.Status != models.ScheduleStatusScheduled {
		inertia.Flash(r, "status", "Jadwal ini sudah diproses atau dibatalkan.")
		return web.Back()
	}

	user := models.CurrentUser(r)
	doctorID := schedule.CreatedBy
	if doctorID == nil {
		doctorID = &user.ID
	}

	if _, err := actions.QueueVisit(
		r,
		schedule.ClinicID,
		schedule.PatientID,
		doctorID,
		date.Now(r),
		schedule.Agenda,
		user.ID,
	); err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &schedule, db.Values{"status": models.ScheduleStatusCompleted}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Berhasil menambahkan pasien ke antrian.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	schedule, err := model.FromRoute[models.PatientSchedule](r, "schedule")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManagePatientSchedule(&schedule)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateSchedule]()
	if err != nil {
		return web.Fail(err)
	}

	values := db.Values{}
	switch form.Status {
	case "":
	case models.ScheduleStatusScheduled, models.ScheduleStatusCompleted, models.ScheduleStatusCancelled:
		values["status"] = form.Status
	default:
		return web.Invalid("status", "Status jadwal tidak valid.")
	}

	if agenda := strings.TrimSpace(form.Agenda); agenda != "" || form.Status == "" {
		if agenda == "" {
			return web.Invalid("agenda", "Agenda wajib diisi.")
		}
		nextVisit, err := time.Parse("2006-01-02", strings.TrimSpace(form.NextVisit))
		if err != nil {
			return web.Invalid("next_visit", "Format tanggal kontrol tidak valid (YYYY-MM-DD).")
		}
		values["agenda"] = agenda
		values["next_visit"] = nextVisit
		values["notes"] = nil
		if notes := strings.TrimSpace(form.Notes); notes != "" {
			values["notes"] = notes
		}
	}

	if err := model.Update(r, &schedule, values); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Jadwal pasien berhasil diperbarui.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	schedule, err := model.FromRoute[models.PatientSchedule](r, "schedule")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManagePatientSchedule(&schedule)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &schedule); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Jadwal pasien berhasil dihapus.")

	return web.Back()
}
