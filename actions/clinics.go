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
		trimmed = "Klinik " + user.Name
		if user.Username != nil && *user.Username != "" {
			trimmed = "Klinik " + *user.Username
		}
	}

	baseSlug := str.Slug(trimmed)
	if baseSlug == "" {
		baseSlug = "klinik"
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

		if err := ensureDoctorProfile(ctx, user.ID); err != nil {
			return fmt.Errorf("create doctor profile: %w", err)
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

func ensureDoctorProfile(ctx context.Context, userID int64) error {
	exists, err := model.Query[models.DoctorProfile]().Where("user_id", "=", userID).Exists(ctx)
	if err != nil || exists {
		return err
	}

	return model.Create(ctx, &models.DoctorProfile{UserID: userID})
}
