package policies

import (
	"context"
	"database/sql"
	"errors"

	"go.laravel.com/model"

	"app/models"
)

// IsDoctorOnly reports whether the user acts as a regular doctor in the
// current clinic (legacy role 25), whose queues are limited to visits assigned
// to them. Clinic owners, staff, and platform admins see the whole clinic.
func IsDoctorOnly(ctx context.Context, user *models.User) (bool, error) {
	if user == nil || user.CurrentClinicID == nil || user.IsAdmin() {
		return false, nil
	}

	member, err := model.Query[models.ClinicMember]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		Where("user_id", "=", user.ID).
		First(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}

	return member.Role == models.ClinicRoleDoctor, nil
}
