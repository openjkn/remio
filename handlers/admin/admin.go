package admin

import (
	"context"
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

	"app/models"
	"app/policies"
)

type TopupClinic struct {
	Amount int64 `json:"amount"`
	Cost   int64 `json:"cost"`
}

func (f *TopupClinic) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Amount, rule.Required, rule.Min(1)),
	)
}

type StoreDiagnosis struct {
	Code     string `json:"code"`
	RootCode string `json:"root_code"`
	Name     string `json:"name"`
}

func (f *StoreDiagnosis) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Required, rule.Max(15), model.Unique[models.Diagnosis]()),
		rule.Field(&f.RootCode, rule.Max(15)),
		rule.Field(&f.Name, rule.Required, rule.Max(500)),
	)
}

type StoreSpecialist struct {
	Name string `json:"name"`
}

func (f *StoreSpecialist) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255), model.Unique[models.Specialist]()),
	)
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	usersCount, err := model.Query[models.User]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	clinicsCount, err := model.Query[models.Clinic]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	patientsCount, err := model.Query[models.Patient]().Count(r)
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	since := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location()).AddDate(0, -11, 0)
	monthlyRecords, err := monthlyTotals(r, "medical_records", since)
	if err != nil {
		return web.Fail(err)
	}
	monthlyUsers, err := monthlyTotals(r, "users", since)
	if err != nil {
		return web.Fail(err)
	}
	quotas, err := db.Select[ClinicQuota](r,
		`SELECT c.id, c.name, c.max_rm, COUNT(m.id) AS used
		 FROM clinics c
		 LEFT JOIN medical_records m ON m.clinic_id = c.id
		 GROUP BY c.id, c.name, c.max_rm
		 ORDER BY c.max_rm - COUNT(m.id), c.id
		 LIMIT 8`,
	)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Index", inertia.Props{
		"stats": map[string]int{
			"users":    usersCount,
			"clinics":  clinicsCount,
			"patients": patientsCount,
		},
		"monthlyRecords": monthlyRecords,
		"monthlyUsers":   monthlyUsers,
		"clinicQuotas":   quotas,
	})
}

type ClinicQuota struct {
	ID    int64  `json:"id" db:"id"`
	Name  string `json:"name" db:"name"`
	MaxRM int64  `json:"max_rm" db:"max_rm"`
	Used  int64  `json:"used" db:"used"`
}

type MonthlyTotal struct {
	Month string `json:"month" db:"month"`
	Total int64  `json:"total" db:"total"`
}

// monthlyTotals counts the rows created in each of the twelve months from since,
// including the months without any. The table name is never user input.
func monthlyTotals(ctx context.Context, table string, since time.Time) ([]MonthlyTotal, error) {
	rows, err := db.Select[MonthlyTotal](ctx,
		"SELECT TO_CHAR(created_at, 'YYYY-MM') AS month, COUNT(*) AS total FROM "+table+
			" WHERE created_at >= ? GROUP BY 1",
		since,
	)
	if err != nil {
		return nil, err
	}

	totals := make(map[string]int64, len(rows))
	for _, row := range rows {
		totals[row.Month] = row.Total
	}

	months := make([]MonthlyTotal, 12)
	for i := range months {
		month := since.AddDate(0, i, 0).Format("2006-01")
		months[i] = MonthlyTotal{Month: month, Total: totals[month]}
	}

	return months, nil
}

func Topup(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[TopupClinic]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	err = db.Transaction(r, func(ctx context.Context) error {
		credit := models.ClinicCredit{
			ClinicID: clinic.ID,
			UserID:   &user.ID,
			Amount:   form.Amount,
			Cost:     form.Cost,
		}
		if err := model.Create(ctx, &credit); err != nil {
			return err
		}

		return model.Update(ctx, &clinic, db.Values{
			"max_rm": clinic.MaxRM + form.Amount,
		})
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Kuota RM klinik berhasil ditambahkan.")

	return web.Back()
}

func CreateDiagnosis(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreDiagnosis]()
	if err != nil {
		return web.Fail(err)
	}

	item := models.Diagnosis{
		Code:     strings.ToUpper(strings.TrimSpace(form.Code)),
		RootCode: cleanOpt(&form.RootCode),
		Name:     strings.TrimSpace(form.Name),
	}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Master diagnosis ICD-10 ditambahkan.")

	return web.Back()
}

func CreateSpecialist(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreSpecialist]()
	if err != nil {
		return web.Fail(err)
	}

	item := models.Specialist{
		Name: strings.TrimSpace(form.Name),
	}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Master spesialisasi ditambahkan.")

	return web.Back()
}
