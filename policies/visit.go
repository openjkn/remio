package policies

import (
	"context"

	"go.laravel.com/auth"

	"app/models"
)

func ViewVisit(visit *models.Visit) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, visit.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}

func UpdateVisit(visit *models.Visit) auth.Ability[models.User] {
	return assigneeOnly(visit.ClinicID, visit.DoctorID)
}

func DeleteVisit(visit *models.Visit) auth.Ability[models.User] {
	return assigneeOnly(visit.ClinicID, visit.DoctorID)
}

func assigneeOnly(clinicID int64, doctorID *int64) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, clinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}
		if doctorID != nil && *doctorID != user.ID {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}
