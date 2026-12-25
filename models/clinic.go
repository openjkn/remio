package models

import "time"

const (
	ClinicRoleOwner  = "owner"
	ClinicRoleAdmin  = "admin"
	ClinicRoleDoctor = "doctor"
	ClinicRoleStaff  = "staff"
)

type Clinic struct {
	ID           int64     `json:"id"`
	OwnerID      int64     `json:"owner_id"`
	Name         string    `json:"name"`
	Slug         string    `json:"slug"`
	Phone        *string   `json:"phone"`
	Address      *string   `json:"address"`
	HeadOfClinic *string   `json:"head_of_clinic"`
	LogoPath     *string   `json:"logo_path"`
	MaxRM        int64     `json:"max_rm" db:",default"`
	Plan         string    `json:"plan" db:",default"`
	LegacyID     *int64    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`

	Owner   *User          `json:"owner,omitzero" model:"belongs_to"`
	Members []ClinicMember `json:"members,omitzero" model:"has_many"`
}

type ClinicMember struct {
	ID        int64     `json:"id"`
	ClinicID  int64     `json:"clinic_id"`
	UserID    int64     `json:"user_id"`
	Role      string    `json:"role" db:",default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	Clinic *Clinic `json:"clinic,omitzero" model:"belongs_to"`
	User   *User   `json:"user,omitzero" model:"belongs_to"`
}

type ClinicCredit struct {
	ID        int64     `json:"id"`
	ClinicID  int64     `json:"clinic_id"`
	UserID    *int64    `json:"user_id"`
	Amount    int64     `json:"amount"`
	Cost      int64     `json:"cost" db:",default"`
	LegacyID  *int64    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type DoctorProfile struct {
	ID               int64      `json:"id"`
	UserID           int64      `json:"user_id"`
	SpecialistID     *int64     `json:"specialist_id"`
	Phone            *string    `json:"phone"`
	PhoneAlt         *string    `json:"phone_alt"`
	PracticeSchedule *string    `json:"practice_schedule"`
	Alumni           *string    `json:"alumni"`
	Occupation       *string    `json:"occupation"`
	Gender           *string    `json:"gender"`
	BirthDate        *time.Time `json:"birth_date"`
	Address          *string    `json:"address"`
	ProvinceID       *int64     `json:"province_id"`
	RegencyID        *int64     `json:"regency_id"`
	PhotoPath        *string    `json:"photo_path"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`

	User       *User       `json:"user,omitzero" model:"belongs_to"`
	Specialist *Specialist `json:"specialist,omitzero" model:"belongs_to"`
}
