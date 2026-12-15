package policies

import (
	"context"

	"go.laravel.com/auth"

	"app/models"
)

func ManageMedication(med *models.Medication) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, med.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}

func ManageProcedure(proc *models.Procedure) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, proc.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}

func ViewInvoice(inv *models.Invoice) auth.Ability[models.User] {
	return orAdmin(func(ctx context.Context, user *models.User) error {
		member, err := findClinicMember(ctx, inv.ClinicID, user.ID)
		if err != nil {
			return err
		}
		if member == nil {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}

func ViewFeedback(fb *models.Feedback) auth.Ability[models.User] {
	return orAdmin(func(_ context.Context, user *models.User) error {
		if fb.UserID != user.ID {
			return auth.DenyAsNotFound()
		}

		return nil
	})
}
