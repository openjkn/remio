package hpl

import (
	"fmt"
	"sort"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type Row struct {
	ID          int64  `json:"id"`
	PatientMR   string `json:"patient_mr"`
	PatientName string `json:"patient_name"`
	RecordDate  string `json:"record_date"`
	HPL         string `json:"hpl"`
}

var monthNames = []string{
	"", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
	"Juli", "Agustus", "September", "Oktober", "November", "Desember",
}

func Month(r *web.Request) *web.Response { return render(r, "month") }
func Week(r *web.Request) *web.Response  { return render(r, "week") }

func render(r *web.Request, period string) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	now := date.Now(r)
	records, err := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		Where("doctor_id", "=", user.ID).
		WhereRaw("specialty_data->>'hpth' IS NOT NULL").
		With("patient").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	rows := make([]Row, 0)
	for _, record := range records {
		if record.SpecialtyData == nil {
			continue
		}
		raw := strings.TrimSpace(fmt.Sprint(record.SpecialtyData["hpth"]))
		if raw == "" || raw == "<nil>" {
			continue
		}
		if len(raw) > 10 {
			raw = raw[:10]
		}
		hpth, err := time.Parse("2006-01-02", raw)
		if err != nil {
			continue
		}
		hplDate := hpth.AddDate(0, 0, 280)

		matched := false
		if period == "month" {
			matched = hplDate.Year() == now.Year() && hplDate.Month() == now.Month()
		} else {
			hy, hw := hplDate.ISOWeek()
			cy, cw := now.ISOWeek()
			matched = hy == cy && hw == cw
		}
		if !matched {
			continue
		}

		row := Row{
			ID:         record.ID,
			RecordDate: record.CreatedAt.Format("2006-01-02"),
			HPL:        hplDate.Format("2006-01-02"),
		}
		if record.Patient != nil {
			row.PatientMR = record.Patient.MR
			row.PatientName = record.Patient.Name
		}
		rows = append(rows, row)
	}

	sort.Slice(rows, func(i, j int) bool {
		if rows[i].HPL == rows[j].HPL {
			return rows[i].PatientName < rows[j].PatientName
		}
		return rows[i].HPL < rows[j].HPL
	})

	title := "Pasien yang HPL di Bulan " + monthNames[int(now.Month())] + " " + now.Format("2006")
	if period == "week" {
		title = "Pasien yang HPL Minggu ini"
	}

	return inertia.Render("hpl/Index", inertia.Props{
		"rows":   rows,
		"period": period,
		"title":  title,
	})
}
