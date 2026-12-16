package policies

import (
	"context"

	"go.laravel.com/auth"

	"app/models"
)

func ViewPatient(patient *models.Patient) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, patient.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}

func UpdatePatient(patient *models.Patient) auth.Ability[models.User] {
	return ViewPatient(patient)
}

func DeletePatient(patient *models.Patient) auth.Ability[models.User] {
	return ViewPatient(patient)
}

func ManagePatientSchedule(schedule *models.PatientSchedule) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, schedule.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}
		if schedule.CreatedBy != nil && *schedule.CreatedBy != user.ID {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}
