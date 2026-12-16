package actions

import (
	"context"
	"fmt"
	"strconv"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

type PatientRegistration struct {
	MR           string
	Name         string
	NIK          string
	BirthDate    *time.Time
	Gender       string
	Email        string
	Address      string
	Phone        string
	Occupation   string
	GuardianName string
	Allergies    string
	PhotoPath    string
	AddToQueue   bool
	DoctorID     *int64
	VisitDate    time.Time
	Notes        string
	CreatedBy    int64
}

func RegisterPatient(ctx context.Context, clinicID int64, in PatientRegistration) (models.Patient, *models.Visit, error) {
	var patient models.Patient
	var visit *models.Visit

	err := db.Transaction(ctx, func(ctx context.Context) error {
		mr := strings.TrimSpace(in.MR)
		if mr == "" {
			next, err := NextMedicalRecordNumber(ctx, clinicID)
			if err != nil {
				return err
			}
			mr = next
		}

		patient = models.Patient{
			ClinicID:     clinicID,
			MR:           mr,
			Name:         strings.TrimSpace(in.Name),
			NIK:          optString(in.NIK),
			BirthDate:    in.BirthDate,
			Gender:       optString(in.Gender),
			Email:        optString(strings.ToLower(in.Email)),
			Address:      optString(in.Address),
			Phone:        optString(in.Phone),
			Occupation:   optString(in.Occupation),
			GuardianName: optString(in.GuardianName),
			Allergies:    optString(in.Allergies),
			PhotoPath:    optString(in.PhotoPath),
		}
		if in.CreatedBy > 0 {
			patient.CreatedBy = &in.CreatedBy
		}
		if err := model.Create(ctx, &patient); err != nil {
			return fmt.Errorf("create patient: %w", err)
		}

		if in.AddToQueue {
			created, err := queueVisit(ctx, clinicID, patient.ID, in.DoctorID, in.VisitDate, in.Notes, in.CreatedBy)
			if err != nil {
				return err
			}
			visit = &created
		}

		return nil
	})
	if err != nil {
		return models.Patient{}, nil, err
	}

	return patient, visit, nil
}

func QueueVisit(ctx context.Context, clinicID, patientID int64, doctorID *int64, visitDate time.Time, notes string, createdBy int64) (models.Visit, error) {
	var visit models.Visit
	err := db.Transaction(ctx, func(ctx context.Context) error {
		created, err := queueVisit(ctx, clinicID, patientID, doctorID, visitDate, notes, createdBy)
		if err != nil {
			return err
		}
		visit = created
		return nil
	})
	return visit, err
}

func queueVisit(ctx context.Context, clinicID, patientID int64, doctorID *int64, visitDate time.Time, notes string, createdBy int64) (models.Visit, error) {
	now := date.Now(ctx)
	if visitDate.IsZero() {
		visitDate = now
	}
	day := visitDate.Format("2006-01-02")

	count, err := model.Query[models.Visit]().
		Where("clinic_id", "=", clinicID).
		Where("visit_date", "=", day).
		Count(ctx)
	if err != nil {
		return models.Visit{}, fmt.Errorf("count visits for queue: %w", err)
	}

	visit := models.Visit{
		ClinicID:    clinicID,
		PatientID:   patientID,
		DoctorID:    doctorID,
		QueueNumber: count + 1,
		VisitDate:   visitDate,
		CheckedInAt: &now,
		Status:      models.VisitStatusQueued,
		Notes:       optString(notes),
	}
	if createdBy > 0 {
		visit.CreatedBy = &createdBy
	}
	if err := model.Create(ctx, &visit); err != nil {
		return models.Visit{}, fmt.Errorf("create visit: %w", err)
	}

	return visit, nil
}

func NextMedicalRecordNumber(ctx context.Context, clinicID int64) (string, error) {
	type row struct {
		MR string `db:"mr"`
	}
	rows, err := db.Select[row](ctx, "SELECT mr FROM patients WHERE clinic_id = ?", clinicID)
	if err != nil {
		return "", fmt.Errorf("list patient numbers: %w", err)
	}

	maxSeq := 0
	for _, item := range rows {
		if seq := trailingSequence(item.MR); seq > maxSeq {
			maxSeq = seq
		}
	}

	return fmt.Sprintf("%d%06d", clinicID, maxSeq+1), nil
}

func trailingSequence(value string) int {
	trimmed := strings.TrimSpace(value)
	if len(trimmed) < 6 {
		return 0
	}
	seq, err := strconv.Atoi(trimmed[len(trimmed)-6:])
	if err != nil || seq < 0 {
		return 0
	}
	return seq
}
