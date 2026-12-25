package models

import "time"

const (
	ScheduleStatusScheduled = "scheduled"
	ScheduleStatusCompleted = "completed"
	ScheduleStatusCancelled = "cancelled"
)

type Patient struct {
	ID           int64      `json:"id"`
	ClinicID     int64      `json:"clinic_id"`
	MR           string     `json:"mr"`
	Name         string     `json:"name"`
	NIK          *string    `json:"nik"`
	BirthDate    *time.Time `json:"birth_date"`
	Gender       *string    `json:"gender"`
	Email        *string    `json:"email"`
	Address      *string    `json:"address"`
	Phone        *string    `json:"phone"`
	Occupation   *string    `json:"occupation"`
	GuardianName *string    `json:"guardian_name"`
	Allergies    *string    `json:"allergies"`
	PhotoPath    *string    `json:"photo_path"`
	CreatedBy    *int64     `json:"created_by"`
	LegacyMR     *string    `json:"-"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`

	Clinic    *Clinic           `json:"clinic,omitzero" model:"belongs_to"`
	Schedules []PatientSchedule `json:"schedules,omitzero" model:"has_many"`
}

// PatientDiary is a note the patient wrote in the legacy companion app.
type PatientDiary struct {
	ID        int64     `json:"id"`
	PatientID int64     `json:"patient_id"`
	Title     *string   `json:"title"`
	Content   *string   `json:"content"`
	LegacyID  *int64    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type PatientSchedule struct {
	ID        int64     `json:"id"`
	ClinicID  int64     `json:"clinic_id"`
	PatientID int64     `json:"patient_id"`
	Agenda    string    `json:"agenda"`
	Notes     *string   `json:"notes"`
	NextVisit time.Time `json:"next_visit"`
	Status    string    `json:"status" db:",default"`
	CreatedBy *int64    `json:"created_by"`
	LegacyID  *int64    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	Patient *Patient `json:"patient,omitzero" model:"belongs_to"`
}
