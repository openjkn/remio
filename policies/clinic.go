package policies

import (
	"context"
	"database/sql"
	"errors"

	"go.laravel.com/auth"
	"go.laravel.com/model"

	"app/models"
)

func ViewClinic(clinic *models.Clinic) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, clinic.ID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}

func UpdateClinic(clinic *models.Clinic) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, clinic.ID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}
		if member.Role != models.ClinicRoleOwner && member.Role != models.ClinicRoleAdmin {
			return auth.Deny("Hanya pemilik atau admin klinik yang dapat mengubah pengaturan klinik.")
		}

		return nil
	})
}

func DeleteClinic(clinic *models.Clinic) auth.Ability[models.User] {
	return orAdmin(func(_ context.Context, user *models.User) error {
		if clinic.OwnerID != user.ID {
			return auth.Deny("Hanya pemilik klinik yang dapat menghapus klinik ini.")
		}

		return nil
	})
}

func ManageClinicMembers(clinic *models.Clinic) auth.Ability[models.User] {
	return UpdateClinic(clinic)
}

func findClinicMember(ctx context.Context, clinicID, userID int64) (*models.ClinicMember, error) {
	member, err := model.Query[models.ClinicMember]().
		Where("clinic_id", "=", clinicID).
		Where("user_id", "=", userID).
		First(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &member, nil
}
