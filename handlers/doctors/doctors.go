package doctors

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
	"app/services"
)

// DoctorDetails holds the profile fields of a doctor, in the order the form shows them.
type DoctorDetails struct {
	Name             string      `json:"name"`
	BirthDate        string      `json:"birth_date"`
	Phone            string      `json:"phone"`
	PhoneAlt         string      `json:"phone_alt"`
	SpecialistID     *int64      `json:"specialist_id"`
	ProvinceID       *int64      `json:"province_id"`
	RegencyID        *int64      `json:"regency_id"`
	Address          string      `json:"address"`
	PracticeSchedule string      `json:"practice_schedule"`
	Alumni           string      `json:"alumni"`
	Occupation       string      `json:"occupation"`
	Gender           string      `json:"gender"`
	Photo            *web.Upload `json:"photo"`
}

type CreateDoctor struct {
	DoctorDetails
	Username string `json:"username" transform:"lowercase"`
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
	Role     string `json:"role"`
}

func (f *CreateDoctor) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Username, rule.Required, rule.Min(3), rule.Max(50), model.Unique[models.User]()),
		rule.Field(&f.Email, rule.Required, rule.Email, model.Unique[models.User]()),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
		rule.Field(&f.Role, rule.Required),
		rule.Field(&f.Phone, rule.Max(100)),
		rule.Field(&f.PhoneAlt, rule.Max(100)),
		rule.Field(&f.PracticeSchedule, rule.Max(500)),
		rule.Field(&f.Alumni, rule.Max(255)),
		rule.Field(&f.Occupation, rule.Max(255)),
		rule.Field(&f.Photo, rule.File, rule.Mimes("image/jpeg", "image/png", "image/webp"), rule.Max(5120)),
	)
}

type UpdateDoctor struct {
	DoctorDetails
}

func (f *UpdateDoctor) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Phone, rule.Max(100)),
		rule.Field(&f.PhoneAlt, rule.Max(100)),
		rule.Field(&f.PracticeSchedule, rule.Max(500)),
		rule.Field(&f.Alumni, rule.Max(255)),
		rule.Field(&f.Occupation, rule.Max(255)),
		rule.Field(&f.Photo, rule.File, rule.Mimes("image/jpeg", "image/png", "image/webp"), rule.Max(5120)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	doctorOnly, err := policies.IsDoctorOnly(r, user)
	if err != nil {
		return web.Fail(err)
	}
	if doctorOnly {
		return web.Abort(http.StatusForbidden)
	}

	clinic, err := model.Find[models.Clinic](r, *user.CurrentClinicID)
	if err != nil {
		return web.Fail(err)
	}

	canManage, err := auth.Can(r, policies.ManageClinicMembers(&clinic))
	if err != nil {
		return web.Fail(err)
	}

	members, err := model.Query[models.ClinicMember]().
		Where("clinic_id", "=", clinic.ID).
		With("user").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	props := inertia.Props{
		"members":   members,
		"canManage": canManage,
	}
	if canManage {
		userIDs := make([]any, len(members))
		for i, member := range members {
			userIDs[i] = member.UserID
		}
		profiles, err := model.Query[models.DoctorProfile]().WhereIn("user_id", userIDs).Get(r)
		if err != nil {
			return web.Fail(err)
		}
		specialists, err := model.Query[models.Specialist]().OrderBy("name").Get(r)
		if err != nil {
			return web.Fail(err)
		}
		provinces, regencies, err := actions.Regions(r)
		if err != nil {
			return web.Fail(err)
		}
		props["profiles"] = profiles
		props["specialists"] = specialists
		props["provinces"] = provinces
		props["regencies"] = regencies
	}

	return inertia.Render("doctors/Index", props)
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	clinic, err := model.Find[models.Clinic](r, *user.CurrentClinicID)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageClinicMembers(&clinic)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[CreateDoctor]()
	if err != nil {
		return web.Fail(err)
	}

	switch form.Role {
	case models.ClinicRoleDoctor, models.ClinicRoleAdmin, models.ClinicRoleStaff:
	default:
		return web.Invalid("role", "Peran anggota tidak valid.")
	}

	profile, err := profileValues(r, form.DoctorDetails)
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	var newUser models.User
	err = db.Transaction(r, func(ctx context.Context) error {
		newUser = models.User{
			Username:        &form.Username,
			Name:            form.Name,
			Email:           form.Email,
			Password:        &hashed,
			Role:            models.UserRoleMember,
			CurrentClinicID: &clinic.ID,
		}
		if err := model.Create(ctx, &newUser); err != nil {
			return err
		}

		member := models.ClinicMember{
			ClinicID: clinic.ID,
			UserID:   newUser.ID,
			Role:     form.Role,
		}
		if err := model.Create(ctx, &member); err != nil {
			return err
		}

		if form.Role == models.ClinicRoleDoctor || form.Role == models.ClinicRoleAdmin {
			profile.UserID = newUser.ID
			if err := model.Create(ctx, &profile); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	if err := storePhoto(r, &newUser, form.Photo); err != nil {
		return web.Invalid("photo", "Gagal memproses gambar. Pastikan format JPG atau PNG valid.")
	}

	inertia.Flash(r, "status", "Anggota klinik berhasil ditambahkan.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	member, err := model.FromRoute[models.ClinicMember](r, "member")
	if err != nil {
		return web.Fail(err)
	}
	if member.ClinicID != *user.CurrentClinicID {
		return web.Abort(http.StatusNotFound)
	}

	clinic, err := model.Find[models.Clinic](r, member.ClinicID)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageClinicMembers(&clinic)); err != nil {
		return web.Fail(err)
	}

	target, err := model.Find[models.User](r, member.UserID)
	if err != nil {
		return web.Fail(err)
	}
	if target.ID != user.ID && (member.Role == models.ClinicRoleOwner || target.IsAdmin()) {
		return web.Abort(http.StatusForbidden)
	}

	form, err := r.Validate[UpdateDoctor]()
	if err != nil {
		return web.Fail(err)
	}
	profile, err := profileValues(r, form.DoctorDetails)
	if err != nil {
		return web.Fail(err)
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, &target, db.Values{"name": strings.TrimSpace(form.Name)}); err != nil {
			return err
		}
		if member.Role == models.ClinicRoleStaff {
			return nil
		}

		existing, err := model.Query[models.DoctorProfile]().Where("user_id", "=", target.ID).First(ctx)
		if errors.Is(err, sql.ErrNoRows) {
			profile.UserID = target.ID
			return model.Create(ctx, &profile)
		}
		if err != nil {
			return err
		}

		return model.Update(ctx, &existing, db.Values{
			"specialist_id":     profile.SpecialistID,
			"gender":            profile.Gender,
			"birth_date":        profile.BirthDate,
			"phone":             profile.Phone,
			"phone_alt":         profile.PhoneAlt,
			"practice_schedule": profile.PracticeSchedule,
			"alumni":            profile.Alumni,
			"occupation":        profile.Occupation,
			"address":           profile.Address,
			"province_id":       profile.ProvinceID,
			"regency_id":        profile.RegencyID,
		})
	})
	if err != nil {
		return web.Fail(err)
	}

	if err := storePhoto(r, &target, form.Photo); err != nil {
		return web.Invalid("photo", "Gagal memproses gambar. Pastikan format JPG atau PNG valid.")
	}

	inertia.Flash(r, "status", "Data anggota klinik berhasil diperbarui.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	member, err := model.FromRoute[models.ClinicMember](r, "member")
	if err != nil {
		return web.Fail(err)
	}
	if member.ClinicID != *user.CurrentClinicID {
		return web.Abort(http.StatusNotFound)
	}

	clinic, err := model.Find[models.Clinic](r, member.ClinicID)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageClinicMembers(&clinic)); err != nil {
		return web.Fail(err)
	}
	if member.UserID == user.ID || member.Role == models.ClinicRoleOwner {
		return web.Abort(http.StatusForbidden)
	}

	if err := model.Delete(r, &member); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Anggota klinik berhasil dihapus.")

	return web.Back()
}

func profileValues(ctx context.Context, details DoctorDetails) (models.DoctorProfile, error) {
	profile := models.DoctorProfile{
		Gender:           optional(details.Gender),
		Phone:            optional(details.Phone),
		PhoneAlt:         optional(details.PhoneAlt),
		PracticeSchedule: optional(details.PracticeSchedule),
		Alumni:           optional(details.Alumni),
		Occupation:       optional(details.Occupation),
		Address:          optional(details.Address),
	}

	if raw := strings.TrimSpace(details.BirthDate); raw != "" {
		birthDate, err := time.Parse(time.DateOnly, raw)
		if err != nil {
			return profile, invalid("birth_date", "Format tanggal lahir tidak valid.")
		}
		profile.BirthDate = &birthDate
	}

	if details.SpecialistID != nil && *details.SpecialistID > 0 {
		specialist, err := model.Find[models.Specialist](ctx, *details.SpecialistID)
		if err != nil {
			return profile, invalid("specialist_id", "Spesialisasi tidak ditemukan.")
		}
		profile.SpecialistID = &specialist.ID
	}

	var err error
	profile.ProvinceID, profile.RegencyID, err = actions.ResolveRegion(ctx, details.ProvinceID, details.RegencyID)

	return profile, err
}

func storePhoto(ctx context.Context, user *models.User, photo *web.Upload) error {
	if photo == nil {
		return nil
	}

	oldURL := ""
	if user.Avatar != nil {
		oldURL = *user.Avatar
	}
	url, err := services.StorePrivateSquareJPEG(ctx, photo, "avatars", fmt.Sprintf("user_%d", user.ID), oldURL)
	if err != nil {
		return err
	}
	if err := model.Update(ctx, user, db.Values{"avatar": url}); err != nil {
		return err
	}

	profile, err := model.Query[models.DoctorProfile]().Where("user_id", "=", user.ID).First(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}

	return model.Update(ctx, &profile, db.Values{"photo_path": url})
}

func invalid(field, message string) error {
	return &web.InputError{Fields: validation.Errors{{Field: field, Messages: []string{message}}}}
}

func optional(value string) *string {
	value = strings.TrimSpace(value)
	if value == "" {
		return nil
	}

	return &value
}
