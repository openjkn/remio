package policies

import (
	"context"

	"go.laravel.com/auth"

	"app/models"
)

func ViewMedicalRecord(record *models.MedicalRecord) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, record.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}
		if record.DoctorID != nil && *record.DoctorID != user.ID {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}

func UpdateMedicalRecord(record *models.MedicalRecord) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, record.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}
		if record.DoctorID != nil && *record.DoctorID != user.ID {
			return auth.DenyAsNotFound()
		}
		if record.Locked {
			return auth.Deny("Rekam medis sudah dikunci dan tidak dapat diubah.")
		}

		return nil
	})
}

func DeleteMedicalRecord(record *models.MedicalRecord) auth.Ability[models.User] {
	return UpdateMedicalRecord(record)
}

func LockMedicalRecord(record *models.MedicalRecord) auth.Ability[models.User] {
	return ViewMedicalRecord(record)
}

func ManageSoapTemplate(tpl *models.SoapTemplate) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, tpl.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}
		if tpl.UserID != nil && *tpl.UserID != user.ID {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}
