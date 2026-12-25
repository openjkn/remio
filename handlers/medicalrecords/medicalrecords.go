package medicalrecords

import (
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"go.laravel.com/auth"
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

type Filter struct {
	Q    string `json:"q"`
	Date string `json:"date"`
}

type MedicalRecordForm struct {
	VisitID           *int64                         `json:"visit_id"`
	PatientID         int64                          `json:"patient_id"`
	BloodPressure     string                         `json:"blood_pressure"`
	HeartRate         *int                           `json:"heart_rate"`
	RespiratoryRate   *float64                       `json:"respiratory_rate"`
	Temperature       *float64                       `json:"temperature"`
	WeightKg          *float64                       `json:"weight_kg"`
	HeightCm          *int                           `json:"height_cm"`
	ChiefComplaint    string                         `json:"chief_complaint"`
	Anamnesis         string                         `json:"anamnesis"`
	PhysicalExam      string                         `json:"physical_exam"`
	SupportingResults string                         `json:"supporting_results"`
	Assessment        string                         `json:"assessment"`
	Plan              string                         `json:"plan"`
	ProcedureNotes    string                         `json:"procedure_notes"`
	FollowUpAdvice    string                         `json:"follow_up_advice"`
	DrugAllergies     string                         `json:"drug_allergies"`
	Allergies         string                         `json:"allergies"`
	SpecialtyType     string                         `json:"specialty_type"`
	SpecialtyData     map[string]any                 `json:"specialty_data"`
	DiagnosisCode     string                         `json:"diagnosis_code"`
	DiagnosisName     string                         `json:"diagnosis_name"`
	Diagnoses         []actions.DiagnosisInput       `json:"diagnoses"`
	ProcedureIDs      []int64                        `json:"procedure_ids"`
	Procedures        []actions.ProcedureInput       `json:"procedures"`
	Medications       []actions.MedicationInput      `json:"medications"`
	Compounds         []actions.CompoundInput        `json:"compounds"`
	ChildMedications  []actions.ChildMedicationInput `json:"child_medications"`
	SaveAsTemplate    bool                           `json:"save_as_template"`
	TemplateName      string                         `json:"template_name"`
	Action            string                         `json:"action"`
	Advance           bool                           `json:"advance"`
	NextVisitStatus   string                         `json:"next_visit_status"`
	NextTab           string                         `json:"next_tab"`
}

func (f *MedicalRecordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.BloodPressure, rule.Max(50)),
		rule.Field(&f.DrugAllergies, rule.Max(5000)),
		rule.Field(&f.SpecialtyType, rule.Max(50)),
		rule.Field(&f.TemplateName, rule.Max(255)),
	)
}

func (f *MedicalRecordForm) toActionInput() actions.MedicalRecordInput {
	return actions.MedicalRecordInput{
		VisitID:           f.VisitID,
		PatientID:         f.PatientID,
		BloodPressure:     f.BloodPressure,
		HeartRate:         f.HeartRate,
		RespiratoryRate:   f.RespiratoryRate,
		Temperature:       f.Temperature,
		WeightKg:          f.WeightKg,
		HeightCm:          f.HeightCm,
		ChiefComplaint:    f.ChiefComplaint,
		Anamnesis:         f.Anamnesis,
		PhysicalExam:      f.PhysicalExam,
		SupportingResults: f.SupportingResults,
		Assessment:        f.Assessment,
		Plan:              f.Plan,
		ProcedureNotes:    f.ProcedureNotes,
		FollowUpAdvice:    f.FollowUpAdvice,
		DrugAllergies:     f.DrugAllergies,
		Allergies:         f.Allergies,
		SpecialtyData:     f.SpecialtyData,
		DiagnosisCode:     f.DiagnosisCode,
		DiagnosisName:     f.DiagnosisName,
		Diagnoses:         f.Diagnoses,
		ProcedureIDs:      f.ProcedureIDs,
		Procedures:        f.Procedures,
		Medications:       f.Medications,
		Compounds:         f.Compounds,
		ChildMedications:  f.ChildMedications,
		SaveAsTemplate:    f.SaveAsTemplate,
		TemplateName:      f.TemplateName,
		Action:            f.Action,
		Advance:           f.Advance,
		NextVisitStatus:   f.NextVisitStatus,
	}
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

	query := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", *user.CurrentClinicID)

	if !user.IsAdmin() {
		query = query.WhereRaw("(doctor_id = ? OR doctor_id IS NULL)", user.ID)
	}
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereHas("patient", func(b *model.Builder[models.Patient]) *model.Builder[models.Patient] {
			return b.WhereGroup(func(g *model.Builder[models.Patient]) *model.Builder[models.Patient] {
				return g.WhereLike("name", like, false).OrWhereLike("mr", like, false)
			})
		})
	}
	if raw := strings.TrimSpace(filters.Date); raw != "" {
		day, err := time.Parse("2006-01-02", raw)
		if err != nil {
			return web.Invalid("date", "Format tanggal tidak valid (YYYY-MM-DD).")
		}
		query = query.WhereHas("visit", func(b *model.Builder[models.Visit]) *model.Builder[models.Visit] {
			return b.Where("visit_date", "=", day.Format("2006-01-02"))
		})
	}

	records, err := query.
		With("patient", "doctor", "visit").
		OrderByDesc("id").
		Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Index", inertia.Props{
		"records": records.WithQueryString(),
		"filters": filters,
	})
}

func Create(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	quota, err := actions.ClinicRMQuota(r, *user.CurrentClinicID)
	if err != nil {
		return web.Fail(err)
	}
	if quota.Full {
		return web.Redirect("/medical-records/max-rm")
	}

	var selectedVisit *models.Visit
	var selectedPatient *models.Patient

	if rawVisitID := strings.TrimSpace(r.URL.Query().Get("visit_id")); rawVisitID != "" {
		if id, err := strconv.ParseInt(rawVisitID, 10, 64); err == nil {
			visit, err := model.Query[models.Visit]().
				Where("id", "=", id).
				Where("clinic_id", "=", *user.CurrentClinicID).
				With("patient").
				First(r)
			if err == nil {
				if err := auth.Authorize(r, policies.UpdateVisit(&visit)); err != nil {
					return web.Fail(err)
				}
				existing, findErr := model.Query[models.MedicalRecord]().
					Where("visit_id", "=", visit.ID).
					Where("clinic_id", "=", *user.CurrentClinicID).
					First(r)
				if findErr == nil {
					return web.Redirect(fmt.Sprintf("/medical-records/%d/edit", existing.ID))
				}
				if !errors.Is(findErr, sql.ErrNoRows) {
					return web.Fail(findErr)
				}
				selectedVisit = &visit
				selectedPatient = visit.Patient
			}
		}
	}

	if selectedPatient == nil {
		if rawPatientID := strings.TrimSpace(r.URL.Query().Get("patient_id")); rawPatientID != "" {
			if id, err := strconv.ParseInt(rawPatientID, 10, 64); err == nil {
				p, err := model.Find[models.Patient](r, id)
				if err == nil {
					if err := auth.Authorize(r, policies.ViewPatient(&p)); err != nil {
						return web.Fail(err)
					}
					selectedPatient = &p
				}
			}
		}
	}

	props, err := formProps(r, user, selectedPatient)
	if err != nil {
		return web.Fail(err)
	}
	props["visit"] = selectedVisit
	props["patient"] = selectedPatient

	return inertia.Render("medical-records/Create", props)
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	quota, err := actions.ClinicRMQuota(r, *user.CurrentClinicID)
	if err != nil {
		return web.Fail(err)
	}
	if quota.Full {
		return web.Redirect("/medical-records/max-rm")
	}

	form, err := r.Validate[MedicalRecordForm]()
	if err != nil {
		return web.Fail(err)
	}
	if form.VisitID == nil && form.PatientID == 0 {
		return web.Invalid("patient_id", "Pilih pasien atau kunjungan terlebih dahulu.")
	}

	if form.VisitID != nil {
		visit, err := model.Find[models.Visit](r, *form.VisitID)
		if err != nil {
			return web.Fail(err)
		}
		if visit.ClinicID != *user.CurrentClinicID {
			return web.Abort(http.StatusNotFound)
		}
		if err := auth.Authorize(r, policies.UpdateVisit(&visit)); err != nil {
			return web.Fail(err)
		}
		if form.PatientID == 0 {
			form.PatientID = visit.PatientID
		}
	}

	patient, err := model.Find[models.Patient](r, form.PatientID)
	if err != nil {
		return web.Fail(err)
	}
	if patient.ClinicID != *user.CurrentClinicID {
		return web.Abort(http.StatusNotFound)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}

	record, err := actions.CreateMedicalRecord(r, user, form.toActionInput())
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Rekam medis berhasil disimpan.")

	if form.Action == actions.RecordActionNext {
		return web.Redirect(fmt.Sprintf("/medical-records/%d/edit%s", record.ID, tabHash(form.NextTab)))
	}
	return web.RedirectRoute("medical-records.show", "record", &record)
}

func MaxRM(r *web.Request) *web.Response {
	return inertia.Render("medical-records/MaxRm", inertia.Props{})
}

func Show(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := loadRecordRelations(r, &record); err != nil {
		return web.Fail(err)
	}

	patientHistory, err := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", record.ClinicID).
		Where("patient_id", "=", record.PatientID).
		With("diagnoses").
		OrderByDesc("id").
		Limit(50).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Show", inertia.Props{
		"record":         record,
		"patientHistory": redactOthersRecords(models.CurrentUser(r), patientHistory),
	})
}

func Edit(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.UpdateMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}
	if err := loadRecordRelations(r, &record); err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	props, err := formProps(r, user, record.Patient)
	if err != nil {
		return web.Fail(err)
	}
	props["record"] = record
	props["patient"] = record.Patient
	props["visit"] = record.Visit

	return inertia.Render("medical-records/Edit", props)
}

func Update(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.UpdateMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[MedicalRecordForm]()
	if err != nil {
		return web.Fail(err)
	}
	if form.PatientID == 0 {
		form.PatientID = record.PatientID
	}

	user := models.CurrentUser(r)
	if err := actions.UpdateMedicalRecord(r, user, &record, form.toActionInput()); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Rekam medis berhasil diperbarui.")

	if form.Action == actions.RecordActionNext {
		return web.Redirect(fmt.Sprintf("/medical-records/%d/edit%s", record.ID, tabHash(form.NextTab)))
	}
	return web.RedirectRoute("medical-records.show", "record", &record)
}

func Destroy(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.DeleteMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := actions.DeleteMedicalRecords(r, record.ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Rekam medis berhasil dihapus.")

	return web.RedirectRoute("medical-records.index")
}

type AutocompleteQuery struct {
	Field string `json:"field"`
	Q     string `json:"q"`
}

func Autocomplete(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.JSON([]string{})
	}

	query, err := r.Query[AutocompleteQuery]()
	if err != nil {
		return web.Fail(err)
	}
	column := map[string]string{
		"s": "anamnesis",
		"o": "physical_exam",
		"a": "assessment",
		"p": "plan",
	}[strings.ToLower(strings.TrimSpace(query.Field))]
	if column == "" {
		return web.JSON([]string{})
	}

	type row struct {
		Value *string `db:"value"`
	}
	q := strings.TrimSpace(query.Q)
	rows, err := db.Select[row](r,
		"SELECT DISTINCT "+column+" AS value FROM medical_records WHERE clinic_id = ? AND "+column+" ILIKE ? ORDER BY value LIMIT 20",
		*user.CurrentClinicID, "%"+q+"%",
	)
	if err != nil {
		return web.Fail(err)
	}

	results := make([]string, 0, len(rows))
	for _, item := range rows {
		if item.Value != nil && strings.TrimSpace(*item.Value) != "" {
			results = append(results, *item.Value)
		}
	}

	return web.JSON(results)
}

func formProps(r *web.Request, user *models.User, patient *models.Patient) (inertia.Props, error) {
	clinicID := *user.CurrentClinicID

	templates, err := model.Query[models.SoapTemplate]().
		Where("clinic_id", "=", clinicID).
		WhereRaw("(user_id = ? OR user_id IS NULL)", user.ID).
		OrderBy("name").
		Get(r)
	if err != nil {
		return nil, err
	}

	patientHistory := []models.MedicalRecord{}
	if patient != nil {
		patientHistory, err = model.Query[models.MedicalRecord]().
			Where("clinic_id", "=", clinicID).
			Where("patient_id", "=", patient.ID).
			With("diagnoses").
			OrderByDesc("id").
			Limit(50).
			Get(r)
		if err != nil {
			return nil, err
		}
	}

	var latestRecord *models.MedicalRecord
	if len(patientHistory) > 0 {
		latestRecord = &models.MedicalRecord{
			ID:       patientHistory[0].ID,
			WeightKg: patientHistory[0].WeightKg,
			HeightCm: patientHistory[0].HeightCm,
		}
	}
	patientHistory = redactOthersRecords(user, patientHistory)

	medications, err := model.Query[models.Medication]().
		Where("clinic_id", "=", clinicID).
		OrderBy("brand_name").
		Limit(5000).
		Get(r)
	if err != nil {
		return nil, err
	}

	procedures, err := model.Query[models.Procedure]().
		Where("clinic_id", "=", clinicID).
		Where("is_mandatory", "=", false).
		OrderBy("name").
		Limit(5000).
		Get(r)
	if err != nil {
		return nil, err
	}

	type packagingRow struct {
		Packaging float64 `db:"packaging"`
	}
	packagingRows, err := db.Select[packagingRow](r,
		"SELECT DISTINCT packaging FROM medications WHERE clinic_id = ? AND packaging > 0 ORDER BY packaging",
		clinicID,
	)
	if err != nil {
		return nil, err
	}
	packagings := make([]float64, 0, len(packagingRows))
	for _, row := range packagingRows {
		packagings = append(packagings, row.Packaging)
	}

	specialtyType, err := actions.SpecialtyForUser(r, user.ID)
	if err != nil {
		return nil, err
	}

	return inertia.Props{
		"templates":      templates,
		"patientHistory": patientHistory,
		"latestRecord":   latestRecord,
		"medications":    medications,
		"procedures":     procedures,
		"packagings":     packagings,
		"specialtyType":  specialtyType,
	}, nil
}

// redactOthersRecords keeps the history timeline complete while hiding what
// colleagues wrote, since only the examining doctor may open a record.
func redactOthersRecords(user *models.User, history []models.MedicalRecord) []models.MedicalRecord {
	if user.IsAdmin() {
		return history
	}
	visible := make([]models.MedicalRecord, len(history))
	for i, record := range history {
		if record.DoctorID != nil && *record.DoctorID != user.ID {
			record = models.MedicalRecord{
				ID:            record.ID,
				ClinicID:      record.ClinicID,
				PatientID:     record.PatientID,
				DoctorID:      record.DoctorID,
				SpecialtyType: record.SpecialtyType,
				Locked:        record.Locked,
				CreatedAt:     record.CreatedAt,
			}
		}
		visible[i] = record
	}
	return visible
}

func loadRecordRelations(ctxContext *web.Request, record *models.MedicalRecord) error {
	return model.Load(ctxContext, record,
		"clinic",
		"visit",
		"patient",
		"doctor",
		"diagnoses",
		"procedures.procedure",
		"medications.medication",
		"compounds.items.medication",
		"child_medications.medication",
		"attachments",
	)
}

func tabHash(tab string) string {
	tab = strings.TrimSpace(tab)
	for _, ch := range tab {
		if !(ch == '-' || ch == '_' || (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9')) {
			return ""
		}
	}
	if tab == "" {
		return ""
	}
	return "#" + tab
}
