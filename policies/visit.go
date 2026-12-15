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
	return ViewVisit(visit)
}

func DeleteVisit(visit *models.Visit) auth.Ability[models.User] {
	return ViewVisit(visit)
}
