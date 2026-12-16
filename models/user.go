package models

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/auth/social"
	"go.laravel.com/mail"
)

const (
	UserRoleAdmin  = "admin"
	UserRoleMember = "member"
)

type User struct {
	ID              int64            `json:"id"`
	Username        *string          `json:"username"`
	Name            string           `json:"name"`
	Email           string           `json:"email"`
	EmailVerifiedAt *time.Time       `json:"email_verified_at"`
	Password        *string          `json:"-"`
	RememberToken   *string          `json:"-"`
	Provider        *social.Provider `json:"provider"`
	ProviderID      *string          `json:"-"`
	Avatar          *string          `json:"avatar"`
	Role            string           `json:"role" db:",default"`
	CurrentClinicID *int64           `json:"current_clinic_id"`
	SuspendedAt     *time.Time       `json:"suspended_at"`
	LegacyID        *int64           `json:"-"`
	CreatedAt       time.Time        `json:"created_at"`
	UpdatedAt       time.Time        `json:"updated_at"`

	HasPassword   bool    `json:"has_password" db:"-"`
	ClinicRole    string  `json:"clinic_role,omitempty" db:"-"`
	CurrentClinic *Clinic `json:"current_clinic,omitzero" model:"belongs_to"`
}

func (u User) AuthIdentifier() string {
	return strconv.FormatInt(u.ID, 10)
}

func (u User) AuthPassword() string {
	if u.Password == nil {
		return ""
	}

	return *u.Password
}

func (u User) AuthRememberToken() string {
	if u.RememberToken == nil {
		return ""
	}

	return *u.RememberToken
}

func (u User) HasVerifiedEmail() bool {
	return u.EmailVerifiedAt != nil
}

func (u User) EmailForVerification() string {
	return u.Email
}

func (u User) MailAddress() mail.Address {
	return mail.Address{Name: u.Name, Email: u.Email}
}

func (u User) IsAdmin() bool {
	return u.Role == UserRoleAdmin
}

func (u User) IsSuspended() bool {
	return u.SuspendedAt != nil
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}
