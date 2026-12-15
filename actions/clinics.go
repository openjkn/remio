package actions

import (
	"context"
	"fmt"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/str"

	"app/models"
)

func CreateClinicForUser(ctx context.Context, user *models.User, name string) (models.Clinic, error) {
	trimmed := strings.TrimSpace(name)
	if trimmed == "" {
		trimmed = user.Name + "'s Clinic"
	}

	baseSlug := str.Slug(trimmed)
	if baseSlug == "" {
		baseSlug = "clinic"
	}
	slug := fmt.Sprintf("%s-%s", baseSlug, strings.ToLower(str.Random(6)))

	clinic := models.Clinic{
		OwnerID: user.ID,
		Name:    trimmed,
		Slug:    slug,
		Plan:    "free",
	}

	err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Create(ctx, &clinic); err != nil {
			return fmt.Errorf("create clinic: %w", err)
		}

		member := models.ClinicMember{
			ClinicID: clinic.ID,
			UserID:   user.ID,
			Role:     models.ClinicRoleOwner,
		}
		if err := model.Create(ctx, &member); err != nil {
			return fmt.Errorf("create clinic owner membership: %w", err)
		}

		if err := model.Update(ctx, user, db.Values{"current_clinic_id": clinic.ID}); err != nil {
			return fmt.Errorf("set user current clinic: %w", err)
		}

		return nil
	})
	if err != nil {
		return models.Clinic{}, err
	}

	return clinic, nil
}
