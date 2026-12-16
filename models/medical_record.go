package models

import "time"

const (
	DiagnosisTypePrimary      = "primary"
	DiagnosisTypeDifferential = "differential"

	SpecialtyGeneral   = "general"
	SpecialtyObgyn     = "obgyn"
	SpecialtyPediatric = "pediatric"
	SpecialtyDental    = "dental"
)

type Diagnosis struct {
	ID        int64     `json:"id"`
	Code      string    `json:"code"`
	RootCode  *string   `json:"root_code"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type SoapTemplate struct {
	ID         int64     `json:"id"`
	ClinicID   int64     `json:"clinic_id"`
	UserID     *int64    `json:"user_id"`
	Name       string    `json:"name"`
	Subjective *string   `json:"subjective"`
	Objective  *string   `json:"objective"`
	Assessment *string   `json:"assessment"`
	Plan       *string   `json:"plan"`
	LegacyID   *int64    `json:"-"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type MedicalRecord struct {
	ID                int64          `json:"id"`
	ClinicID          int64          `json:"clinic_id"`
	VisitID           *int64         `json:"visit_id"`
	PatientID         int64          `json:"patient_id"`
	DoctorID          *int64         `json:"doctor_id"`
	BloodPressure     *string        `json:"blood_pressure"`
	HeartRate         *int           `json:"heart_rate"`
	RespiratoryRate   *float64       `json:"respiratory_rate"`
	Temperature       *float64       `json:"temperature"`
	WeightKg          *float64       `json:"weight_kg"`
	HeightCm          *int           `json:"height_cm"`
	BMI               *float64       `json:"bmi"`
	ChiefComplaint    *string        `json:"chief_complaint"`
	Anamnesis         *string        `json:"anamnesis"`
	PhysicalExam      *string        `json:"physical_exam"`
	SupportingResults *string        `json:"supporting_results"`
	Assessment        *string        `json:"assessment"`
	Plan              *string        `json:"plan"`
	ProcedureNotes    *string        `json:"procedure_notes"`
	FollowUpAdvice    *string        `json:"follow_up_advice"`
	DrugAllergies     *string        `json:"drug_allergies"`
	SpecialtyType     string         `json:"specialty_type" db:",default"`
	SpecialtyData     map[string]any `json:"specialty_data"`
	Locked            bool           `json:"locked" db:",default"`
	LegacyID          *int64         `json:"-"`
	CreatedAt         time.Time      `json:"created_at"`
	UpdatedAt         time.Time      `json:"updated_at"`

	Clinic  *Clinic  `json:"clinic,omitzero" model:"belongs_to"`
	Visit   *Visit   `json:"visit,omitzero" model:"belongs_to"`
	Patient *Patient `json:"patient,omitzero" model:"belongs_to"`
	Doctor  *User    `json:"doctor,omitzero" model:"belongs_to"`

	Diagnoses        []MedicalRecordDiagnosis       `json:"diagnoses,omitzero" model:"has_many"`
	Procedures       []MedicalRecordProcedure       `json:"procedures,omitzero" model:"has_many"`
	Medications      []MedicalRecordMedication      `json:"medications,omitzero" model:"has_many"`
	Compounds        []MedicalRecordCompound        `json:"compounds,omitzero" model:"has_many"`
	ChildMedications []MedicalRecordChildMedication `json:"child_medications,omitzero" model:"has_many"`
	Attachments      []MedicalRecordAttachment      `json:"attachments,omitzero" model:"has_many"`
}

type MedicalRecordDiagnosis struct {
	ID              int64     `json:"id"`
	MedicalRecordID int64     `json:"medical_record_id"`
	Code            *string   `json:"code"`
	Name            string    `json:"name"`
	Type            string    `json:"type" db:",default"`
	LegacyID        *int64    `json:"-"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type MedicalRecordProcedure struct {
	ID              int64     `json:"id"`
	MedicalRecordID int64     `json:"medical_record_id"`
	ProcedureID     *int64    `json:"procedure_id"`
	Name            string    `json:"name"`
	LegacyID        *int64    `json:"-"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Procedure *Procedure `json:"procedure,omitzero" model:"belongs_to"`
}

type MedicalRecordMedication struct {
	ID              int64     `json:"id"`
	MedicalRecordID int64     `json:"medical_record_id"`
	MedicationID    *int64    `json:"medication_id"`
	Name            string    `json:"name"`
	Quantity        float64   `json:"quantity" db:",default"`
	Signa           *string   `json:"signa"`
	LegacyID        *int64    `json:"-"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Medication *Medication `json:"medication,omitzero" model:"belongs_to"`
}

type MedicalRecordCompound struct {
	ID              int64     `json:"id"`
	MedicalRecordID int64     `json:"medical_record_id"`
	MFPulv          *int      `json:"mf_pulv"`
	Signa           *string   `json:"signa"`
	LegacyID        *int64    `json:"-"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Items []MedicalRecordCompoundItem `json:"items,omitzero" model:"has_many,foreign_key=compound_id"`
}

type MedicalRecordCompoundItem struct {
	ID           int64     `json:"id"`
	CompoundID   int64     `json:"compound_id"`
	MedicationID *int64    `json:"medication_id"`
	Name         string    `json:"name"`
	Quantity     float64   `json:"quantity" db:",default"`
	LegacyID     *int64    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`

	Medication *Medication `json:"medication,omitzero" model:"belongs_to"`
}

type MedicalRecordChildMedication struct {
	ID              int64     `json:"id"`
	MedicalRecordID int64     `json:"medical_record_id"`
	MedicationID    *int64    `json:"medication_id"`
	Name            string    `json:"name"`
	Dosage          float64   `json:"dosage" db:",default"`
	Packaging       float64   `json:"packaging" db:",default"`
	Quantity        int       `json:"quantity" db:",default"`
	LegacyID        *int64    `json:"-"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Medication *Medication `json:"medication,omitzero" model:"belongs_to"`
}

type MedicalRecordAttachment struct {
	ID              int64     `json:"id"`
	MedicalRecordID int64     `json:"medical_record_id"`
	ClinicID        int64     `json:"clinic_id"`
	Path            string    `json:"path"`
	OriginalName    *string   `json:"original_name"`
	Mime            *string   `json:"mime"`
	Size            int64     `json:"size" db:",default"`
	UploadedBy      *int64    `json:"uploaded_by"`
	LegacyID        *int64    `json:"-"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}
