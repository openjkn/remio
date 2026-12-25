package dashboard

import (
	"database/sql"
	"errors"
	"regexp"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

var tagPattern = regexp.MustCompile(`<[^>]*>`)

type QueueRow struct {
	VisitID         int64   `json:"visit_id"`
	QueueNumber     int     `json:"queue_number"`
	Status          string  `json:"status"`
	PatientID       int64   `json:"patient_id"`
	PatientMR       string  `json:"patient_mr"`
	PatientName     string  `json:"patient_name"`
	PatientAddress  string  `json:"patient_address"`
	MedicalRecordID *int64  `json:"medical_record_id"`
	InvoiceID       *int64  `json:"invoice_id"`
	DoctorName      *string `json:"doctor_name"`
}

type DiagnosisSlice struct {
	Name  string `json:"name"`
	Count int    `json:"count"`
}

type MonthlyPoint struct {
	Month string `json:"month"`
	Count int    `json:"count"`
}

type LowStockPoint struct {
	ID    int64  `json:"id"`
	Name  string `json:"name"`
	Stock int    `json:"stock"`
}

type DashboardStats struct {
	PatientsLast90Days int   `json:"patientsLast90Days"`
	PatientsToday      int   `json:"patientsToday"`
	RevenueToday       int64 `json:"revenueToday"`
	RevenueMonth       int64 `json:"revenueMonth"`
	PharmacyToday      int64 `json:"pharmacyToday"`
	PharmacyMonth      int64 `json:"pharmacyMonth"`
	ProcedureToday     int64 `json:"procedureToday"`
	ProcedureMonth     int64 `json:"procedureMonth"`
}

var monthShortID = []string{
	"", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
	"Jul", "Agu", "Sep", "Okt", "Nov", "Des",
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	var (
		remainingRM       int64
		isRMFull          bool
		isObgyn           bool
		completeProfile   bool
		stats             DashboardStats
		examQueue         = []QueueRow{}
		pharmacyQueue     = []QueueRow{}
		billingQueue      = []QueueRow{}
		completedQueue    = []QueueRow{}
		doctorDiagnoses   = []DiagnosisSlice{}
		clinicDiagnoses   = []DiagnosisSlice{}
		monthlyPatients   = []MonthlyPoint{}
		lowStockMeds      = []LowStockPoint{}
		upcomingSchedules = []models.PatientSchedule{}
		patients          = []models.Patient{}
		doctors           = []models.ClinicMember{}
	)

	dp, err := model.Query[models.DoctorProfile]().
		Where("user_id", "=", user.ID).
		First(r)
	if err == nil {
		completeProfile = isProfileComplete(dp)
	} else if !errors.Is(err, sql.ErrNoRows) {
		return web.Fail(err)
	}

	if user.CurrentClinicID != nil {
		clinicID := *user.CurrentClinicID
		now := date.Now(r)
		today := now.Format("2006-01-02")
		todayStart := today + " 00:00:00"
		monthStart := now.Format("2006-01") + "-01 00:00:00"
		ninetyDaysAgo := now.AddDate(0, 0, -90).Format("2006-01-02")
		quota, err := actions.ClinicRMQuota(r, clinicID)
		if err == nil {
			remainingRM = quota.Remaining
			isRMFull = quota.Full
		} else if !errors.Is(err, sql.ErrNoRows) {
			return web.Fail(err)
		}

		doctorOnly, err := policies.IsDoctorOnly(r, user)
		if err != nil {
			return web.Fail(err)
		}

		if specialty, specErr := actions.SpecialtyForUser(r, user.ID); specErr == nil {
			isObgyn = specialty == models.SpecialtyObgyn
		}

		// 1. Queues
		examQuery := model.Query[models.Visit]().
			Where("clinic_id", "=", clinicID).
			Where("visit_date", "=", today).
			WhereIn("status", []any{models.VisitStatusQueued, models.VisitStatusExamining})
		if doctorOnly {
			examQuery = examQuery.Where("doctor_id", "=", user.ID)
		}
		examVisits, err := examQuery.
			With("patient", "doctor").
			OrderBy("queue_number").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		examQueue, err = mapQueueRows(r, examVisits)
		if err != nil {
			return web.Fail(err)
		}

		pharmacyQuery := model.Query[models.Visit]().
			Where("clinic_id", "=", clinicID).
			Where("status", "=", models.VisitStatusPharmacy)
		if doctorOnly {
			pharmacyQuery = pharmacyQuery.Where("doctor_id", "=", user.ID)
		}
		pharmacyVisits, err := pharmacyQuery.
			With("patient", "doctor").
			OrderBy("queue_number").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		pharmacyQueue, err = mapQueueRows(r, pharmacyVisits)
		if err != nil {
			return web.Fail(err)
		}

		billingQuery := model.Query[models.Visit]().
			Where("clinic_id", "=", clinicID).
			Where("status", "=", models.VisitStatusBilling)
		if doctorOnly {
			billingQuery = billingQuery.Where("doctor_id", "=", user.ID)
		}
		billingVisits, err := billingQuery.
			With("patient", "doctor").
			OrderBy("queue_number").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		billingQueue, err = mapQueueRows(r, billingVisits)
		if err != nil {
			return web.Fail(err)
		}

		completedQuery := model.Query[models.Visit]().
			Where("clinic_id", "=", clinicID).
			Where("status", "=", models.VisitStatusCompleted)
		if doctorOnly {
			completedQuery = completedQuery.Where("doctor_id", "=", user.ID)
		}
		completedVisits, err := completedQuery.
			With("patient", "doctor").
			OrderByDesc("completed_at").
			OrderByDesc("id").
			Limit(5).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		completedQueue, err = mapQueueRows(r, completedVisits)
		if err != nil {
			return web.Fail(err)
		}

		// 2. KPI Counts & Revenues
		stats.PatientsToday, err = model.Query[models.Visit]().
			Where("clinic_id", "=", clinicID).
			Where("visit_date", "=", today).
			Where("status", "!=", models.VisitStatusCancelled).
			Count(r)
		if err != nil {
			return web.Fail(err)
		}

		stats.PatientsLast90Days, err = model.Query[models.Visit]().
			Where("clinic_id", "=", clinicID).
			Where("visit_date", ">=", ninetyDaysAgo).
			Where("status", "!=", models.VisitStatusCancelled).
			Count(r)
		if err != nil {
			return web.Fail(err)
		}

		type sumRow struct {
			Total int64 `db:"total"`
		}

		revTodayRow, err := db.SelectOne[sumRow](r,
			"SELECT COALESCE(SUM(total), 0) AS total FROM invoices WHERE clinic_id = ? AND paid_at >= ?",
			clinicID, todayStart,
		)
		if err != nil {
			return web.Fail(err)
		}
		stats.RevenueToday = revTodayRow.Total

		revMonthRow, err := db.SelectOne[sumRow](r,
			"SELECT COALESCE(SUM(total), 0) AS total FROM invoices WHERE clinic_id = ? AND paid_at >= ?",
			clinicID, monthStart,
		)
		if err != nil {
			return web.Fail(err)
		}
		stats.RevenueMonth = revMonthRow.Total

		pharmTodayRow, err := db.SelectOne[sumRow](r,
			`SELECT COALESCE(SUM(ii.total_price), 0) AS total
			 FROM invoice_items ii
			 INNER JOIN invoices i ON i.id = ii.invoice_id
			 WHERE i.clinic_id = ? AND ii.item_type = ? AND i.paid_at >= ?`,
			clinicID, models.InvoiceItemMedication, todayStart,
		)
		if err != nil {
			return web.Fail(err)
		}
		stats.PharmacyToday = pharmTodayRow.Total

		pharmMonthRow, err := db.SelectOne[sumRow](r,
			`SELECT COALESCE(SUM(ii.total_price), 0) AS total
			 FROM invoice_items ii
			 INNER JOIN invoices i ON i.id = ii.invoice_id
			 WHERE i.clinic_id = ? AND ii.item_type = ? AND i.paid_at >= ?`,
			clinicID, models.InvoiceItemMedication, monthStart,
		)
		if err != nil {
			return web.Fail(err)
		}
		stats.PharmacyMonth = pharmMonthRow.Total

		procTodayRow, err := db.SelectOne[sumRow](r,
			`SELECT COALESCE(SUM(ii.total_price), 0) AS total
			 FROM invoice_items ii
			 INNER JOIN invoices i ON i.id = ii.invoice_id
			 WHERE i.clinic_id = ? AND ii.item_type = ? AND i.paid_at >= ?`,
			clinicID, models.InvoiceItemProcedure, todayStart,
		)
		if err != nil {
			return web.Fail(err)
		}
		stats.ProcedureToday = procTodayRow.Total

		procMonthRow, err := db.SelectOne[sumRow](r,
			`SELECT COALESCE(SUM(ii.total_price), 0) AS total
			 FROM invoice_items ii
			 INNER JOIN invoices i ON i.id = ii.invoice_id
			 WHERE i.clinic_id = ? AND ii.item_type = ? AND i.paid_at >= ?`,
			clinicID, models.InvoiceItemProcedure, monthStart,
		)
		if err != nil {
			return web.Fail(err)
		}
		stats.ProcedureMonth = procMonthRow.Total

		// 3. Diagnosis charts: the ten most frequent assessments
		type diagRow struct {
			Name  string `db:"name"`
			Count int    `db:"total"`
		}
		drRows, err := db.Select[diagRow](r,
			`SELECT assessment AS name, COUNT(*)::int AS total
			 FROM medical_records
			 WHERE doctor_id = ? AND assessment IS NOT NULL AND assessment NOT IN ('', '-')
			 GROUP BY assessment
			 ORDER BY total DESC, assessment ASC
			 LIMIT 10`,
			user.ID,
		)
		if err != nil {
			return web.Fail(err)
		}
		for _, row := range drRows {
			doctorDiagnoses = append(doctorDiagnoses, DiagnosisSlice{Name: chartLabel(row.Name), Count: row.Count})
		}

		clinicRows, err := db.Select[diagRow](r,
			`SELECT assessment AS name, COUNT(*)::int AS total
			 FROM medical_records
			 WHERE clinic_id = ? AND assessment IS NOT NULL AND assessment NOT IN ('', '-')
			 GROUP BY assessment
			 ORDER BY total DESC, assessment ASC
			 LIMIT 10`,
			clinicID,
		)
		if err != nil {
			return web.Fail(err)
		}
		for _, row := range clinicRows {
			clinicDiagnoses = append(clinicDiagnoses, DiagnosisSlice{Name: chartLabel(row.Name), Count: row.Count})
		}

		// 4. Monthly Patients (Last 12 Months)
		twelveMonthsStart := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, now.Location()).AddDate(0, -11, 0)
		type monthRow struct {
			YM    string `db:"ym"`
			Total int    `db:"total"`
		}
		monthRows, err := db.Select[monthRow](r,
			`SELECT TO_CHAR(visit_date, 'YYYY-MM') AS ym, COUNT(*)::int AS total
			 FROM visits
			 WHERE clinic_id = ? AND visit_date >= ? AND status != ?
			 GROUP BY ym
			 ORDER BY ym ASC`,
			clinicID, twelveMonthsStart.Format("2006-01-02"), models.VisitStatusCancelled,
		)
		if err != nil {
			return web.Fail(err)
		}
		monthMap := make(map[string]int, len(monthRows))
		for _, row := range monthRows {
			monthMap[row.YM] = row.Total
		}
		for i := range 12 {
			t := twelveMonthsStart.AddDate(0, i, 0)
			ym := t.Format("2006-01")
			label := monthShortID[int(t.Month())] + " " + t.Format("06")
			monthlyPatients = append(monthlyPatients, MonthlyPoint{
				Month: label,
				Count: monthMap[ym],
			})
		}

		// 5. Low Stock Medications (<= 30)
		meds, err := model.Query[models.Medication]().
			Where("clinic_id", "=", clinicID).
			Where("stock", "<=", 30).
			OrderBy("stock").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
		for _, m := range meds {
			lowStockMeds = append(lowStockMeds, LowStockPoint{
				ID:    m.ID,
				Name:  m.BrandName,
				Stock: m.Stock,
			})
		}

		// 6. Due Reminders for the signed-in user (legacy notif canvas)
		upcomingSchedules, err = model.Query[models.PatientSchedule]().
			Where("clinic_id", "=", clinicID).
			Where("created_by", "=", user.ID).
			Where("status", "=", models.ScheduleStatusScheduled).
			Where("next_visit", "<=", today).
			With("patient").
			OrderBy("next_visit").
			OrderBy("id").
			Limit(20).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		// 7. Sheet Lookup Data (Patients & Doctors)
		patients, err = model.Query[models.Patient]().
			Where("clinic_id", "=", clinicID).
			OrderBy("name").
			Limit(200).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}

		doctors, err = model.Query[models.ClinicMember]().
			Where("clinic_id", "=", clinicID).
			With("user").
			OrderBy("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	return inertia.Render("Dashboard", inertia.Props{
		"remainingRM":       remainingRM,
		"isRMFull":          isRMFull,
		"isObgyn":           isObgyn,
		"completeProfile":   completeProfile,
		"stats":             stats,
		"examQueue":         examQueue,
		"pharmacyQueue":     pharmacyQueue,
		"billingQueue":      billingQueue,
		"completedQueue":    completedQueue,
		"doctorDiagnoses":   doctorDiagnoses,
		"clinicDiagnoses":   clinicDiagnoses,
		"monthlyPatients":   monthlyPatients,
		"lowStockMeds":      lowStockMeds,
		"upcomingSchedules": upcomingSchedules,
		"patients":          patients,
		"doctors":           doctors,
	})
}

func isProfileComplete(dp models.DoctorProfile) bool {
	for _, value := range []*string{dp.Phone, dp.Address, dp.Gender, dp.Alumni, dp.Occupation} {
		if value == nil || strings.TrimSpace(*value) == "" {
			return false
		}
	}

	return dp.SpecialistID != nil && dp.BirthDate != nil
}

func chartLabel(assessment string) string {
	text := strings.Join(strings.Fields(tagPattern.ReplaceAllString(assessment, " ")), " ")
	if runes := []rune(text); len(runes) > 50 {
		return string(runes[:50]) + "...."
	}

	return text
}

func mapQueueRows(r *web.Request, visits []models.Visit) ([]QueueRow, error) {
	if len(visits) == 0 {
		return []QueueRow{}, nil
	}

	visitIDs := make([]any, 0, len(visits))
	for _, v := range visits {
		visitIDs = append(visitIDs, v.ID)
	}

	rmByVisit := make(map[int64]int64)
	rms, err := model.Query[models.MedicalRecord]().
		WhereIn("visit_id", visitIDs).
		Get(r)
	if err != nil {
		return nil, err
	}
	for _, rm := range rms {
		if rm.VisitID != nil {
			rmByVisit[*rm.VisitID] = rm.ID
		}
	}

	invByVisit := make(map[int64]int64)
	invs, err := model.Query[models.Invoice]().
		WhereIn("visit_id", visitIDs).
		Get(r)
	if err != nil {
		return nil, err
	}
	for _, inv := range invs {
		if inv.VisitID != nil {
			invByVisit[*inv.VisitID] = inv.ID
		}
	}

	rows := make([]QueueRow, 0, len(visits))
	for _, v := range visits {
		row := QueueRow{
			VisitID:     v.ID,
			QueueNumber: v.QueueNumber,
			Status:      v.Status,
			PatientID:   v.PatientID,
		}
		if v.Patient != nil {
			row.PatientMR = v.Patient.MR
			row.PatientName = v.Patient.Name
			if v.Patient.Address != nil {
				row.PatientAddress = *v.Patient.Address
			}
		}
		if v.Doctor != nil {
			name := v.Doctor.Name
			row.DoctorName = &name
		}
		if rmID, ok := rmByVisit[v.ID]; ok {
			row.MedicalRecordID = &rmID
		}
		if invID, ok := invByVisit[v.ID]; ok {
			row.InvoiceID = &invID
		}
		rows = append(rows, row)
	}

	return rows, nil
}
