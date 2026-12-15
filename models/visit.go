package models

import "time"

const (
	VisitStatusQueued    = "queued"
	VisitStatusExamining = "examining"
	VisitStatusPharmacy  = "pharmacy"
	VisitStatusBilling   = "billing"
	VisitStatusCompleted = "completed"
	VisitStatusCancelled = "cancelled"
)

type Visit struct {
	ID          int64      `json:"id"`
	ClinicID    int64      `json:"clinic_id"`
	PatientID   int64      `json:"patient_id"`
	DoctorID    *int64     `json:"doctor_id"`
	QueueNumber int        `json:"queue_number"`
	VisitDate   time.Time  `json:"visit_date"`
	CheckedInAt *time.Time `json:"checked_in_at"`
	CompletedAt *time.Time `json:"completed_at"`
	Status      string     `json:"status" db:",default"`
	Notes       *string    `json:"notes"`
	CreatedBy   *int64     `json:"created_by"`
	LegacyID    *int64     `json:"-"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`

	Clinic  *Clinic  `json:"clinic,omitzero" model:"belongs_to"`
	Patient *Patient `json:"patient,omitzero" model:"belongs_to"`
	Doctor  *User    `json:"doctor,omitzero" model:"belongs_to"`
}
