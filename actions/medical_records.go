package actions

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"maps"
	"math"
	"regexp"
	"strings"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

const (
	RecordActionNext   = "next"
	RecordActionFinish = "finish"
)

var htmlTagPattern = regexp.MustCompile(`<[^>]*>`)

type DiagnosisInput struct {
	Code string `json:"code"`
	Name string `json:"name"`
	Type string `json:"type"`
}

type ProcedureInput struct {
	ProcedureID *int64 `json:"procedure_id"`
	Name        string `json:"name"`
}

type MedicationInput struct {
	MedicationID *int64  `json:"medication_id"`
	Name         string  `json:"name"`
	Quantity     float64 `json:"quantity"`
	Signa        string  `json:"signa"`
}

type CompoundItemInput struct {
	MedicationID *int64  `json:"medication_id"`
	Name         string  `json:"name"`
	Quantity     float64 `json:"quantity"`
}

type CompoundInput struct {
	MFPulv *int                `json:"mf_pulv"`
	Signa  string              `json:"signa"`
	Items  []CompoundItemInput `json:"items"`
}

type ChildMedicationInput struct {
	MedicationID *int64  `json:"medication_id"`
	Name         string  `json:"name"`
	Dosage       float64 `json:"dosage"`
	Packaging    float64 `json:"packaging"`
	Quantity     int     `json:"quantity"`
}

type MedicalRecordInput struct {
	VisitID           *int64                 `json:"visit_id"`
	PatientID         int64                  `json:"patient_id"`
	BloodPressure     string                 `json:"blood_pressure"`
	HeartRate         *int                   `json:"heart_rate"`
	RespiratoryRate   *float64               `json:"respiratory_rate"`
	Temperature       *float64               `json:"temperature"`
	WeightKg          *float64               `json:"weight_kg"`
	HeightCm          *int                   `json:"height_cm"`
	ChiefComplaint    string                 `json:"chief_complaint"`
	Anamnesis         string                 `json:"anamnesis"`
	PhysicalExam      string                 `json:"physical_exam"`
	SupportingResults string                 `json:"supporting_results"`
	Assessment        string                 `json:"assessment"`
	Plan              string                 `json:"plan"`
	ProcedureNotes    string                 `json:"procedure_notes"`
	FollowUpAdvice    string                 `json:"follow_up_advice"`
	DrugAllergies     string                 `json:"drug_allergies"`
	Allergies         string                 `json:"allergies"`
	SpecialtyData     map[string]any         `json:"specialty_data"`
	DiagnosisCode     string                 `json:"diagnosis_code"`
	DiagnosisName     string                 `json:"diagnosis_name"`
	Diagnoses         []DiagnosisInput       `json:"diagnoses"`
	ProcedureIDs      []int64                `json:"procedure_ids"`
	Procedures        []ProcedureInput       `json:"procedures"`
	Medications       []MedicationInput      `json:"medications"`
	Compounds         []CompoundInput        `json:"compounds"`
	ChildMedications  []ChildMedicationInput `json:"child_medications"`
	SaveAsTemplate    bool                   `json:"save_as_template"`
	TemplateName      string                 `json:"template_name"`
	Action            string                 `json:"action"`
	Advance           bool                   `json:"advance"`
	NextVisitStatus   string                 `json:"next_visit_status"`
}

type PrescriptionInput struct {
	Medications []MedicationInput `json:"medications"`
	Compounds   []CompoundInput   `json:"compounds"`
	Action      string            `json:"action"`
}

func CreateMedicalRecord(ctx context.Context, user *models.User, input MedicalRecordInput) (models.MedicalRecord, error) {
	if user.CurrentClinicID == nil {
		return models.MedicalRecord{}, fmt.Errorf("user has no current clinic")
	}
	clinicID := *user.CurrentClinicID
	patientID, err := resolveRecordPatient(ctx, clinicID, input.PatientID, input.VisitID)
	if err != nil {
		return models.MedicalRecord{}, err
	}

	specialty, err := SpecialtyForUser(ctx, user.ID)
	if err != nil {
		return models.MedicalRecord{}, err
	}

	record := models.MedicalRecord{
		ClinicID:          clinicID,
		VisitID:           input.VisitID,
		PatientID:         patientID,
		DoctorID:          &user.ID,
		BloodPressure:     optString(input.BloodPressure),
		HeartRate:         input.HeartRate,
		RespiratoryRate:   input.RespiratoryRate,
		Temperature:       input.Temperature,
		WeightKg:          input.WeightKg,
		HeightCm:          input.HeightCm,
		BMI:               computeBMI(input.WeightKg, input.HeightCm),
		ChiefComplaint:    optString(input.ChiefComplaint),
		Anamnesis:         optString(input.Anamnesis),
		PhysicalExam:      optString(input.PhysicalExam),
		SupportingResults: optString(input.SupportingResults),
		Assessment:        optString(input.Assessment),
		Plan:              optString(input.Plan),
		ProcedureNotes:    optString(input.ProcedureNotes),
		FollowUpAdvice:    optString(input.FollowUpAdvice),
		DrugAllergies:     optString(recordAllergies(input)),
		SpecialtyType:     specialty,
		SpecialtyData:     normalizeSpecialtyData(specialty, input.SpecialtyData),
	}

	err = db.Transaction(ctx, func(ctx context.Context) error {
		if err := updatePatientAllergies(ctx, patientID, input); err != nil {
			return err
		}
		if err := model.Create(ctx, &record); err != nil {
			return fmt.Errorf("create medical record: %w", err)
		}
		if err := replaceMedicalRecordChildren(ctx, clinicID, record.ID, input); err != nil {
			return err
		}
		if input.SaveAsTemplate {
			if err := saveRecordTemplate(ctx, user, clinicID, input); err != nil {
				return err
			}
		}
		if input.VisitID != nil {
			if err := transitionVisit(ctx, *input.VisitID, clinicID, input.Action, input.Advance, input.NextVisitStatus, true); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return models.MedicalRecord{}, err
	}

	return record, nil
}

func UpdateMedicalRecord(ctx context.Context, user *models.User, record *models.MedicalRecord, input MedicalRecordInput) error {
	if user.CurrentClinicID == nil {
		return fmt.Errorf("user has no current clinic")
	}
	clinicID := *user.CurrentClinicID
	if record.ClinicID != clinicID {
		return fmt.Errorf("medical record does not belong to clinic")
	}
	if record.Locked {
		return fmt.Errorf("rekam medis sudah dikunci dan tidak dapat diubah")
	}

	patientID := input.PatientID
	if patientID == 0 {
		patientID = record.PatientID
	}
	resolvedPatientID, err := resolveRecordPatient(ctx, clinicID, patientID, record.VisitID)
	if err != nil {
		return err
	}

	specialty, err := SpecialtyForUser(ctx, user.ID)
	if err != nil {
		return err
	}

	specialtyData := mergeSpecialtyData(record.SpecialtyData, specialty, input.SpecialtyData)
	if normalizeSpecialtyData(specialty, input.SpecialtyData) == nil && specialtyData != nil {
		specialty = record.SpecialtyType
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		if err := updatePatientAllergies(ctx, resolvedPatientID, input); err != nil {
			return err
		}
		if err := model.Update(ctx, record, db.Values{
			"blood_pressure":     optString(input.BloodPressure),
			"heart_rate":         input.HeartRate,
			"respiratory_rate":   input.RespiratoryRate,
			"temperature":        input.Temperature,
			"weight_kg":          input.WeightKg,
			"height_cm":          input.HeightCm,
			"bmi":                computeBMI(input.WeightKg, input.HeightCm),
			"chief_complaint":    optString(input.ChiefComplaint),
			"anamnesis":          optString(input.Anamnesis),
			"physical_exam":      optString(input.PhysicalExam),
			"supporting_results": optString(input.SupportingResults),
			"assessment":         optString(input.Assessment),
			"plan":               optString(input.Plan),
			"procedure_notes":    optString(input.ProcedureNotes),
			"follow_up_advice":   optString(input.FollowUpAdvice),
			"drug_allergies":     optString(recordAllergies(input)),
			"specialty_type":     specialty,
			"specialty_data":     specialtyData,
		}); err != nil {
			return fmt.Errorf("update medical record: %w", err)
		}

		if err := replaceMedicalRecordChildren(ctx, clinicID, record.ID, input); err != nil {
			return err
		}
		if input.SaveAsTemplate {
			if err := saveRecordTemplate(ctx, user, clinicID, input); err != nil {
				return err
			}
		}
		if input.Action != "" && record.VisitID != nil {
			if err := transitionVisit(ctx, *record.VisitID, clinicID, input.Action, input.Advance, input.NextVisitStatus, false); err != nil {
				return err
			}
		}
		return nil
	})
}

func SavePrescription(ctx context.Context, user *models.User, record *models.MedicalRecord, input PrescriptionInput) error {
	if user.CurrentClinicID == nil {
		return fmt.Errorf("user has no current clinic")
	}
	clinicID := *user.CurrentClinicID
	if record.ClinicID != clinicID {
		return fmt.Errorf("medical record does not belong to clinic")
	}
	if record.Locked {
		return fmt.Errorf("rekam medis sudah dikunci dan tidak dapat diubah")
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		if err := replacePrescriptionChildren(ctx, clinicID, record.ID, input.Medications, input.Compounds); err != nil {
			return err
		}
		if input.Action == RecordActionFinish && record.VisitID != nil {
			visit, err := model.Find[models.Visit](ctx, *record.VisitID)
			if err != nil {
				return err
			}
			if visit.ClinicID != clinicID {
				return fmt.Errorf("visit does not belong to clinic")
			}
			if err := model.Update(ctx, &visit, db.Values{"status": models.VisitStatusBilling}); err != nil {
				return fmt.Errorf("update visit to billing: %w", err)
			}
		}
		return nil
	})
}

func SpecialtyForUser(ctx context.Context, userID int64) (string, error) {
	profile, err := model.Query[models.DoctorProfile]().
		Where("user_id", "=", userID).
		With("specialist").
		First(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		return models.SpecialtyGeneral, nil
	}
	if err != nil {
		return "", err
	}
	if profile.Specialist == nil {
		return models.SpecialtyGeneral, nil
	}

	return specialtyFromSpecialist(*profile.Specialist), nil
}

func specialtyFromSpecialist(specialist models.Specialist) string {
	if specialist.LegacyID != nil {
		switch *specialist.LegacyID {
		case 2:
			return models.SpecialtyDental
		case 3:
			return models.SpecialtyPediatric
		case 28:
			return models.SpecialtyObgyn
		}
	}
	name := strings.ToLower(specialist.Name)
	switch {
	case strings.Contains(name, "gigi"):
		return models.SpecialtyDental
	case strings.Contains(name, "anak"):
		return models.SpecialtyPediatric
	case strings.Contains(name, "obstetri"), strings.Contains(name, "ginekologi"), strings.Contains(name, "spog"):
		return models.SpecialtyObgyn
	default:
		return models.SpecialtyGeneral
	}
}

func resolveRecordPatient(ctx context.Context, clinicID int64, patientID int64, visitID *int64) (int64, error) {
	if visitID != nil {
		visit, err := model.Find[models.Visit](ctx, *visitID)
		if err != nil {
			return 0, err
		}
		if visit.ClinicID != clinicID {
			return 0, fmt.Errorf("visit does not belong to clinic")
		}
		if patientID == 0 {
			patientID = visit.PatientID
		} else if patientID != visit.PatientID {
			return 0, fmt.Errorf("visit does not belong to patient")
		}
	}
	patient, err := model.Find[models.Patient](ctx, patientID)
	if err != nil {
		return 0, err
	}
	if patient.ClinicID != clinicID {
		return 0, fmt.Errorf("patient does not belong to clinic")
	}
	return patient.ID, nil
}

func updatePatientAllergies(ctx context.Context, patientID int64, input MedicalRecordInput) error {
	allergies := strings.TrimSpace(input.Allergies)
	if allergies == "" {
		allergies = strings.TrimSpace(input.DrugAllergies)
	}
	if allergies == "" {
		return nil
	}
	_, err := db.Table("patients").Where("id", "=", patientID).Update(ctx, db.Values{"allergies": allergies})
	return err
}

func recordAllergies(input MedicalRecordInput) string {
	if trimmed := strings.TrimSpace(input.Allergies); trimmed != "" {
		return trimmed
	}
	return input.DrugAllergies
}

var specialtyFields = map[string][]string{
	models.SpecialtyDental: {"oklusi", "torus_palatinus", "torus_mandibularis", "palatum", "supernumerary_teeth", "diastema", "gigi_anomali", "lain_lain"},
	models.SpecialtyObgyn:  {"hpth", "hpl", "mens_hari_ke", "usia_kehamilan"},
}

// mergeSpecialtyData keeps what another specialty recorded, since the editor's
// form only shows the fields of their own.
func mergeSpecialtyData(existing map[string]any, specialty string, data map[string]any) map[string]any {
	merged := maps.Clone(existing)
	if merged == nil {
		merged = map[string]any{}
	}
	for _, key := range specialtyFields[specialty] {
		delete(merged, key)
	}
	maps.Copy(merged, normalizeSpecialtyData(specialty, data))
	if len(merged) == 0 {
		return nil
	}
	return merged
}

func normalizeSpecialtyData(specialty string, data map[string]any) map[string]any {
	if len(data) == 0 {
		return nil
	}
	filtered := make(map[string]any)
	for _, key := range specialtyFields[specialty] {
		if value, ok := data[key]; ok {
			if str, ok := value.(string); ok {
				str = strings.TrimSpace(str)
				if str == "" {
					continue
				}
				filtered[key] = str
				continue
			}
			filtered[key] = value
		}
	}
	if len(filtered) == 0 {
		return nil
	}
	return filtered
}

func replaceMedicalRecordChildren(ctx context.Context, clinicID, recordID int64, input MedicalRecordInput) error {
	if err := deleteMedicalRecordClinicalChildren(ctx, recordID, true); err != nil {
		return err
	}
	if err := insertDiagnoses(ctx, recordID, input); err != nil {
		return err
	}
	if err := insertProcedures(ctx, clinicID, recordID, input.ProcedureIDs, input.Procedures); err != nil {
		return err
	}
	if err := replacePrescriptionChildren(ctx, clinicID, recordID, input.Medications, input.Compounds); err != nil {
		return err
	}
	return insertChildMedications(ctx, clinicID, recordID, input.ChildMedications)
}

func replacePrescriptionChildren(ctx context.Context, clinicID, recordID int64, medications []MedicationInput, compounds []CompoundInput) error {
	if err := deleteCompounds(ctx, recordID); err != nil {
		return err
	}
	if _, err := db.Table("medical_record_medications").Where("medical_record_id", "=", recordID).Delete(ctx); err != nil {
		return err
	}
	if err := insertMedications(ctx, clinicID, recordID, medications); err != nil {
		return err
	}
	return insertCompounds(ctx, clinicID, recordID, compounds)
}

func deleteMedicalRecordClinicalChildren(ctx context.Context, recordID int64, includeClinical bool) error {
	if includeClinical {
		for _, table := range []string{"medical_record_diagnoses", "medical_record_procedures", "medical_record_child_medications"} {
			if _, err := db.Table(table).Where("medical_record_id", "=", recordID).Delete(ctx); err != nil {
				return err
			}
		}
	}
	return nil
}

func deleteCompounds(ctx context.Context, recordID int64) error {
	compounds, err := model.Query[models.MedicalRecordCompound]().
		Where("medical_record_id", "=", recordID).
		Get(ctx)
	if err != nil {
		return err
	}
	for _, compound := range compounds {
		if _, err := db.Table("medical_record_compound_items").Where("compound_id", "=", compound.ID).Delete(ctx); err != nil {
			return err
		}
	}
	if _, err := db.Table("medical_record_compounds").Where("medical_record_id", "=", recordID).Delete(ctx); err != nil {
		return err
	}
	return nil
}

func insertDiagnoses(ctx context.Context, recordID int64, input MedicalRecordInput) error {
	seen := make(map[string]bool)
	add := func(code, name, typ string) error {
		name = strings.TrimSpace(name)
		if name == "" {
			return nil
		}
		code = strings.TrimSpace(code)
		key := code + "|" + strings.ToLower(name) + "|" + typ
		if seen[key] {
			return nil
		}
		seen[key] = true
		if typ != models.DiagnosisTypeDifferential {
			typ = models.DiagnosisTypePrimary
		}
		item := models.MedicalRecordDiagnosis{
			MedicalRecordID: recordID,
			Code:            optString(code),
			Name:            name,
			Type:            typ,
		}
		return model.Create(ctx, &item)
	}

	for _, d := range input.Diagnoses {
		typ := models.DiagnosisTypePrimary
		if d.Type == models.DiagnosisTypeDifferential {
			typ = models.DiagnosisTypeDifferential
		}
		if err := add(d.Code, d.Name, typ); err != nil {
			return err
		}
	}
	if strings.TrimSpace(input.DiagnosisName) != "" {
		if err := add(input.DiagnosisCode, input.DiagnosisName, models.DiagnosisTypePrimary); err != nil {
			return err
		}
	}
	return nil
}

func insertProcedures(ctx context.Context, clinicID, recordID int64, procedureIDs []int64, inputs []ProcedureInput) error {
	seen := make(map[int64]bool)
	add := func(id *int64, name string) error {
		var proc *models.Procedure
		if id != nil && *id > 0 {
			if seen[*id] {
				return nil
			}
			found, err := resolveProcedure(ctx, clinicID, *id)
			if err != nil {
				return err
			}
			seen[*id] = true
			proc = found
		}
		name = strings.TrimSpace(name)
		if proc != nil {
			name = proc.Name
		}
		if name == "" {
			return nil
		}
		item := models.MedicalRecordProcedure{
			MedicalRecordID: recordID,
			ProcedureID:     id,
			Name:            name,
		}
		return model.Create(ctx, &item)
	}

	for _, id := range procedureIDs {
		idCopy := id
		if err := add(&idCopy, ""); err != nil {
			return err
		}
	}
	for _, p := range inputs {
		if err := add(p.ProcedureID, p.Name); err != nil {
			return err
		}
	}
	return nil
}

func insertMedications(ctx context.Context, clinicID, recordID int64, inputs []MedicationInput) error {
	for _, in := range inputs {
		name := strings.TrimSpace(in.Name)
		var med *models.Medication
		if in.MedicationID != nil && *in.MedicationID > 0 {
			found, err := resolveMedication(ctx, clinicID, *in.MedicationID)
			if err != nil {
				return err
			}
			med = found
			name = med.BrandName
		}
		if name == "" {
			continue
		}
		var medID *int64
		if med != nil {
			id := med.ID
			medID = &id
		}
		item := models.MedicalRecordMedication{
			MedicalRecordID: recordID,
			MedicationID:    medID,
			Name:            name,
			Quantity:        in.Quantity,
			Signa:           optString(in.Signa),
		}
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
	}
	return nil
}

func insertCompounds(ctx context.Context, clinicID, recordID int64, inputs []CompoundInput) error {
	for _, c := range inputs {
		hasItem := false
		for _, it := range c.Items {
			name := strings.TrimSpace(it.Name)
			if it.MedicationID != nil && *it.MedicationID > 0 {
				hasItem = true
				break
			}
			if name != "" {
				hasItem = true
				break
			}
		}
		if !hasItem {
			continue
		}
		compound := models.MedicalRecordCompound{
			MedicalRecordID: recordID,
			MFPulv:          c.MFPulv,
			Signa:           optString(c.Signa),
		}
		if err := model.Create(ctx, &compound); err != nil {
			return err
		}
		for _, it := range c.Items {
			name := strings.TrimSpace(it.Name)
			var medID *int64
			if it.MedicationID != nil && *it.MedicationID > 0 {
				med, err := resolveMedication(ctx, clinicID, *it.MedicationID)
				if err != nil {
					return err
				}
				id := med.ID
				medID = &id
				name = med.BrandName
			}
			if name == "" {
				continue
			}
			item := models.MedicalRecordCompoundItem{
				CompoundID:   compound.ID,
				MedicationID: medID,
				Name:         name,
				Quantity:     it.Quantity,
			}
			if err := model.Create(ctx, &item); err != nil {
				return err
			}
		}
	}
	return nil
}

func insertChildMedications(ctx context.Context, clinicID, recordID int64, inputs []ChildMedicationInput) error {
	for _, in := range inputs {
		name := strings.TrimSpace(in.Name)
		var medID *int64
		if in.MedicationID != nil && *in.MedicationID > 0 {
			med, err := resolveMedication(ctx, clinicID, *in.MedicationID)
			if err != nil {
				return err
			}
			id := med.ID
			medID = &id
			name = med.BrandName
		}
		if name == "" {
			continue
		}
		item := models.MedicalRecordChildMedication{
			MedicalRecordID: recordID,
			MedicationID:    medID,
			Name:            name,
			Dosage:          in.Dosage,
			Packaging:       in.Packaging,
			Quantity:        in.Quantity,
		}
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
	}
	return nil
}

func resolveMedication(ctx context.Context, clinicID, medicationID int64) (*models.Medication, error) {
	med, err := model.Find[models.Medication](ctx, medicationID)
	if err != nil {
		return nil, fmt.Errorf("medication %d: %w", medicationID, err)
	}
	if med.ClinicID != clinicID {
		return nil, fmt.Errorf("medication %d does not belong to clinic", medicationID)
	}
	return &med, nil
}

func resolveProcedure(ctx context.Context, clinicID, procedureID int64) (*models.Procedure, error) {
	proc, err := model.Find[models.Procedure](ctx, procedureID)
	if err != nil {
		return nil, fmt.Errorf("procedure %d: %w", procedureID, err)
	}
	if proc.ClinicID != clinicID {
		return nil, fmt.Errorf("procedure %d does not belong to clinic", procedureID)
	}
	return &proc, nil
}

func saveRecordTemplate(ctx context.Context, user *models.User, clinicID int64, input MedicalRecordInput) error {
	name := strings.TrimSpace(input.TemplateName)
	if name == "" {
		name = strings.TrimSpace(htmlTagPattern.ReplaceAllString(input.Assessment, ""))
	}
	if name == "" {
		name = "Template SOAP"
	}
	if len(name) > 255 {
		name = name[:255]
	}

	tpl := models.SoapTemplate{
		ClinicID:   clinicID,
		UserID:     &user.ID,
		Name:       name,
		Subjective: optString(input.Anamnesis),
		Objective:  optString(input.PhysicalExam),
		Assessment: optString(input.Assessment),
		Plan:       optString(input.Plan),
	}
	return model.Create(ctx, &tpl)
}

func transitionVisit(ctx context.Context, visitID, clinicID int64, action string, advance bool, nextStatus string, isCreate bool) error {
	visit, err := model.Find[models.Visit](ctx, visitID)
	if err != nil {
		return err
	}
	if visit.ClinicID != clinicID {
		return fmt.Errorf("visit does not belong to clinic")
	}
	now := date.Now(ctx)
	values := db.Values{}
	next := ""

	switch action {
	case RecordActionNext:
		if visit.Status == models.VisitStatusQueued {
			next = models.VisitStatusExamining
		}
	case RecordActionFinish:
		if advance {
			next = models.VisitStatusPharmacy
		} else {
			next = models.VisitStatusCompleted
		}
		values["completed_at"] = now
	default:
		if status := strings.TrimSpace(nextStatus); status != "" {
			switch status {
			case models.VisitStatusExamining, models.VisitStatusPharmacy, models.VisitStatusBilling, models.VisitStatusCompleted:
				next = status
				if status == models.VisitStatusPharmacy || status == models.VisitStatusCompleted {
					values["completed_at"] = now
				}
			}
		} else if isCreate && visit.Status == models.VisitStatusQueued {
			next = models.VisitStatusExamining
		}
	}

	if next != "" {
		values["status"] = next
	}
	if len(values) == 0 {
		return nil
	}
	return model.Update(ctx, &visit, values)
}

func computeBMI(weight *float64, height *int) *float64 {
	if weight == nil || height == nil || *weight <= 0 || *height <= 0 {
		return nil
	}
	hm := float64(*height) / 100.0
	val := math.Round((*weight/(hm*hm))*100) / 100
	return &val
}

func optString(s string) *string {
	trimmed := strings.TrimSpace(s)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}
