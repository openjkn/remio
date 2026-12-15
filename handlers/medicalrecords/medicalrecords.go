package medicalrecords

import (
	"context"
	"math"
	"net/http"
	"strconv"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type Filter struct {
	Q string `query:"q"`
}

type DiagnosisInput struct {
	Code string `json:"code"`
	Name string `json:"name"`
	Type string `json:"type"`
}

type MedicalRecordForm struct {
	VisitID           *int64           `json:"visit_id"`
	PatientID         int64            `json:"patient_id"`
	BloodPressure     string           `json:"blood_pressure"`
	HeartRate         *int             `json:"heart_rate"`
	RespiratoryRate   *float64         `json:"respiratory_rate"`
	Temperature       *float64         `json:"temperature"`
	WeightKg          *float64         `json:"weight_kg"`
	HeightCm          *int             `json:"height_cm"`
	ChiefComplaint    string           `json:"chief_complaint"`
	Anamnesis         string           `json:"anamnesis"`
	PhysicalExam      string           `json:"physical_exam"`
	SupportingResults string           `json:"supporting_results"`
	Assessment        string           `json:"assessment"`
	Plan              string           `json:"plan"`
	ProcedureNotes    string           `json:"procedure_notes"`
	FollowUpAdvice    string           `json:"follow_up_advice"`
	DrugAllergies     string           `json:"drug_allergies"`
	SpecialtyType     string           `json:"specialty_type"`
	SpecialtyData     map[string]any   `json:"specialty_data"`
	DiagnosisCode     string           `json:"diagnosis_code"`
	DiagnosisName     string           `json:"diagnosis_name"`
	NextVisitStatus   string           `json:"next_visit_status"`
	SaveAsTemplate    bool             `json:"save_as_template"`
	TemplateName      string           `json:"template_name"`
	Diagnoses         []DiagnosisInput `json:"diagnoses"`
}

func (f *MedicalRecordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.PatientID, rule.Required),
		rule.Field(&f.BloodPressure, rule.Max(50)),
		rule.Field(&f.DrugAllergies, rule.Max(255)),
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

	records, err := model.Query[models.MedicalRecord]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		With("patient", "doctor").
		OrderByDesc("id").
		Limit(50).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	q := strings.ToLower(strings.TrimSpace(filters.Q))
	if q != "" {
		filtered := make([]models.MedicalRecord, 0, len(records))
		for _, rec := range records {
			if rec.Patient != nil && (strings.Contains(strings.ToLower(rec.Patient.Name), q) ||
				strings.Contains(strings.ToLower(rec.Patient.MR), q)) {
				filtered = append(filtered, rec)
			}
		}
		records = filtered
	}

	return inertia.Render("medical-records/Index", inertia.Props{
		"records": records,
		"filters": filters,
	})
}

func Create(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	var selectedVisit *models.Visit
	var selectedPatient *models.Patient

	if rawVisitID := strings.TrimSpace(r.URL.Query().Get("visit_id")); rawVisitID != "" {
		if id, err := strconv.ParseInt(rawVisitID, 10, 64); err == nil {
			visit, err := model.Query[models.Visit]().
				Where("id", "=", id).
				With("patient").
				First(r)
			if err == nil {
				if err := auth.Authorize(r, policies.ViewVisit(&visit)); err != nil {
					return web.Fail(err)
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

	patients, err := model.Query[models.Patient]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Limit(100).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	templates, err := model.Query[models.SoapTemplate]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	patientHistory := []models.MedicalRecord{}
	if selectedPatient != nil {
		patientHistory, err = model.Query[models.MedicalRecord]().
			Where("clinic_id", "=", *user.CurrentClinicID).
			Where("patient_id", "=", selectedPatient.ID).
			OrderByDesc("id").
			Limit(20).
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	medications, err := model.Query[models.Medication]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("brand_name").
		Limit(200).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	procedures, err := model.Query[models.Procedure]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Limit(200).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	diagnoses, err := model.Query[models.Diagnosis]().
		OrderBy("code").
		Limit(500).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Create", inertia.Props{
		"visit":          selectedVisit,
		"patient":        selectedPatient,
		"patients":       patients,
		"templates":      templates,
		"patientHistory": patientHistory,
		"medications":    medications,
		"procedures":     procedures,
		"diagnoses":      diagnoses,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	form, err := r.Validate[MedicalRecordForm]()
	if err != nil {
		return web.Fail(err)
	}

	patient, err := model.Find[models.Patient](r, form.PatientID)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}

	specialty := normalizeSpecialty(form.SpecialtyType)
	bmi := computeBMI(form.WeightKg, form.HeightCm)

	record := models.MedicalRecord{
		ClinicID:          *user.CurrentClinicID,
		VisitID:           form.VisitID,
		PatientID:         patient.ID,
		DoctorID:          &user.ID,
		BloodPressure:     optStr(form.BloodPressure),
		HeartRate:         form.HeartRate,
		RespiratoryRate:   form.RespiratoryRate,
		Temperature:       form.Temperature,
		WeightKg:          form.WeightKg,
		HeightCm:          form.HeightCm,
		BMI:               bmi,
		ChiefComplaint:    optStr(form.ChiefComplaint),
		Anamnesis:         optStr(form.Anamnesis),
		PhysicalExam:      optStr(form.PhysicalExam),
		SupportingResults: optStr(form.SupportingResults),
		Assessment:        optStr(form.Assessment),
		Plan:              optStr(form.Plan),
		ProcedureNotes:    optStr(form.ProcedureNotes),
		FollowUpAdvice:    optStr(form.FollowUpAdvice),
		DrugAllergies:     optStr(form.DrugAllergies),
		SpecialtyType:     specialty,
		SpecialtyData:     form.SpecialtyData,
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &record); err != nil {
			return err
		}

		if err := syncDiagnoses(ctx, record.ID, form); err != nil {
			return err
		}

		if form.VisitID != nil {
			nextStatus := models.VisitStatusExamining
			if form.NextVisitStatus == models.VisitStatusPharmacy || form.NextVisitStatus == models.VisitStatusBilling {
				nextStatus = form.NextVisitStatus
			}
			_, err := db.Table("visits").
				Where("id", "=", *form.VisitID).
				Where("clinic_id", "=", *user.CurrentClinicID).
				Update(ctx, db.Values{"status": nextStatus})
			if err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	if form.SaveAsTemplate && strings.TrimSpace(form.TemplateName) != "" {
		tpl := models.SoapTemplate{
			ClinicID:   *user.CurrentClinicID,
			UserID:     &user.ID,
			Name:       strings.TrimSpace(form.TemplateName),
			Subjective: optStr(form.Anamnesis),
			Objective:  optStr(form.PhysicalExam),
			Assessment: optStr(form.Assessment),
			Plan:       optStr(form.Plan),
		}
		_ = model.Create(r, &tpl)
	}

	inertia.Flash(r, "status", "Rekam medis berhasil disimpan.")

	return web.RedirectRoute("medical-records.show", "record", &record)
}

func Show(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := model.Load(r, &record, "patient", "doctor", "diagnoses"); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Show", inertia.Props{
		"record": record,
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

	if err := model.Load(r, &record, "patient", "diagnoses"); err != nil {
		return web.Fail(err)
	}

	templates, err := model.Query[models.SoapTemplate]().
		Where("clinic_id", "=", record.ClinicID).
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Edit", inertia.Props{
		"record":    record,
		"templates": templates,
	})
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

	bmi := computeBMI(form.WeightKg, form.HeightCm)

	err = db.Transaction(r, func(ctx context.Context) error {
		err := model.Update(ctx, &record, db.Values{
			"blood_pressure":     optStr(form.BloodPressure),
			"heart_rate":         form.HeartRate,
			"respiratory_rate":   form.RespiratoryRate,
			"temperature":        form.Temperature,
			"weight_kg":          form.WeightKg,
			"height_cm":          form.HeightCm,
			"bmi":                bmi,
			"chief_complaint":    optStr(form.ChiefComplaint),
			"anamnesis":          optStr(form.Anamnesis),
			"physical_exam":      optStr(form.PhysicalExam),
			"supporting_results": optStr(form.SupportingResults),
			"assessment":         optStr(form.Assessment),
			"plan":               optStr(form.Plan),
			"procedure_notes":    optStr(form.ProcedureNotes),
			"follow_up_advice":   optStr(form.FollowUpAdvice),
			"drug_allergies":     optStr(form.DrugAllergies),
			"specialty_type":     normalizeSpecialty(form.SpecialtyType),
			"specialty_data":     form.SpecialtyData,
		})
		if err != nil {
			return err
		}

		if len(form.Diagnoses) > 0 || strings.TrimSpace(form.DiagnosisName) != "" {
			if _, err := db.Table("medical_record_diagnoses").Where("medical_record_id", "=", record.ID).Delete(ctx); err != nil {
				return err
			}
			if err := syncDiagnoses(ctx, record.ID, form); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Rekam medis berhasil diperbarui.")

	return web.RedirectRoute("medical-records.show", "record", &record)
}

func syncDiagnoses(ctx context.Context, recordID int64, form MedicalRecordForm) error {
	for _, d := range form.Diagnoses {
		name := strings.TrimSpace(d.Name)
		if name == "" {
			continue
		}
		typ := models.DiagnosisTypePrimary
		if d.Type == models.DiagnosisTypeDifferential {
			typ = models.DiagnosisTypeDifferential
		}
		item := models.MedicalRecordDiagnosis{
			MedicalRecordID: recordID,
			Code:            optStr(d.Code),
			Name:            name,
			Type:            typ,
		}
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
	}

	if name := strings.TrimSpace(form.DiagnosisName); name != "" {
		item := models.MedicalRecordDiagnosis{
			MedicalRecordID: recordID,
			Code:            optStr(form.DiagnosisCode),
			Name:            name,
			Type:            models.DiagnosisTypePrimary,
		}
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
	}

	return nil
}

func computeBMI(weight *float64, height *int) *float64 {
	if weight == nil || height == nil || *weight <= 0 || *height <= 0 {
		return nil
	}
	hm := float64(*height) / 100.0
	val := math.Round((*weight/(hm*hm))*100) / 100
	return &val
}

func normalizeSpecialty(s string) string {
	switch s {
	case models.SpecialtyObgyn, models.SpecialtyPediatric, models.SpecialtyDental:
		return s
	default:
		return models.SpecialtyGeneral
	}
}

func optStr(s string) *string {
	trimmed := strings.TrimSpace(s)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}
