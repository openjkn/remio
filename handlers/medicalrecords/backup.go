package medicalrecords

import (
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Backup(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}
	clinicID := *user.CurrentClinicID

	now := date.Now(r)
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())

	start := today.AddDate(0, -2, 0)
	end := today

	if raw := strings.TrimSpace(r.URL.Query().Get("date_start")); raw != "" {
		parsed, err := time.ParseInLocation("2006-01-02", raw, now.Location())
		if err != nil {
			return web.Invalid("date_start", "Format tanggal mulai tidak valid (YYYY-MM-DD).")
		}
		start = parsed
	}
	if raw := strings.TrimSpace(r.URL.Query().Get("date_end")); raw != "" {
		parsed, err := time.ParseInLocation("2006-01-02", raw, now.Location())
		if err != nil {
			return web.Invalid("date_end", "Format tanggal akhir tidak valid (YYYY-MM-DD).")
		}
		end = parsed
	}

	if end.After(today) {
		return web.Invalid("date_end", "Tidak dapat memilih tanggal melewati hari ini.")
	}
	if start.After(end) {
		return web.Invalid("date_start", "Tanggal mulai tidak boleh setelah tanggal akhir.")
	}
	if end.Sub(start).Hours() > 62*24 {
		return web.Invalid("date_end", "Rentang tanggal tidak boleh melebihi 2 bulan.")
	}

	clinic, err := model.Find[models.Clinic](r, clinicID)
	if err != nil {
		return web.Fail(err)
	}

	records, err := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", clinicID).
		WhereRaw(
			"visit_id IN (SELECT id FROM visits WHERE clinic_id = ? AND visit_date >= CAST(? AS date) AND visit_date <= CAST(? AS date))",
			clinicID,
			start.Format("2006-01-02"),
			end.Format("2006-01-02"),
		).
		With(
			"clinic",
			"patient",
			"doctor",
			"diagnoses",
			"procedures",
			"medications.medication",
			"compounds.items.medication",
			"child_medications.medication",
		).
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Backup", inertia.Props{
		"clinic":    clinic,
		"records":   records,
		"dateStart": start.Format("2006-01-02"),
		"dateEnd":   end.Format("2006-01-02"),
	})
}
