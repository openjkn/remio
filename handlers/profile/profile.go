package profile

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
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
	"app/services"
)

type UpdateAvatar struct {
	Avatar *web.Upload `json:"avatar"`
}

func (f *UpdateAvatar) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Avatar, rule.Required, rule.File, rule.Mimes("image/jpeg", "image/png", "image/webp"), rule.Max(5120)),
	)
}

type UpdateProfile struct {
	Name             string `json:"name"`
	Email            string `json:"email" transform:"lowercase"`
	Gender           string `json:"gender"`
	BirthDate        string `json:"birth_date"`
	SpecialistID     *int64 `json:"specialist_id"`
	Phone            string `json:"phone"`
	PhoneAlt         string `json:"phone_alt"`
	PracticeSchedule string `json:"practice_schedule"`
	Alumni           string `json:"alumni"`
	Occupation       string `json:"occupation"`
	Address          string `json:"address"`
	ProvinceID       *int64 `json:"province_id"`
	RegencyID        *int64 `json:"regency_id"`
}

func (f *UpdateProfile) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Phone, rule.Max(100)),
		rule.Field(&f.PhoneAlt, rule.Max(100)),
		rule.Field(&f.PracticeSchedule, rule.Max(500)),
		rule.Field(&f.Alumni, rule.Max(255)),
		rule.Field(&f.Occupation, rule.Max(255)),
	)
}

type DeleteAccount struct {
	Password string `json:"password"`
}

func (f *DeleteAccount) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password, rule.Max(255)),
	)
}

func Edit(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	var doctorProfile *models.DoctorProfile
	dp, err := model.Query[models.DoctorProfile]().
		Where("user_id", "=", user.ID).
		With("specialist").
		First(r)
	if err == nil {
		doctorProfile = &dp
	} else if !errors.Is(err, sql.ErrNoRows) {
		return web.Fail(err)
	}

	specialists, err := model.Query[models.Specialist]().
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	provinces, regencies, err := actions.Regions(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("settings/Profile", inertia.Props{
		"provinces":     provinces,
		"regencies":     regencies,
		"doctorProfile": doctorProfile,
		"specialists":   specialists,
	})
}

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateProfile]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if form.Email != user.Email {
		exists, err := model.Query[models.User]().
			Where("email", "=", form.Email).
			Where("id", "!=", user.ID).
			Exists(r)
		if err != nil {
			return web.Fail(err)
		}
		if exists {
			return web.Invalid("email", "Email ini sudah digunakan.")
		}
	}

	var birthDate *time.Time
	if raw := strings.TrimSpace(form.BirthDate); raw != "" {
		t, err := time.Parse("2006-01-02", raw)
		if err != nil {
			return web.Invalid("birth_date", "Format tanggal lahir tidak valid (YYYY-MM-DD).")
		}
		birthDate = &t
	}

	provinceID, regencyID, err := actions.ResolveRegion(r, form.ProvinceID, form.RegencyID)
	if err != nil {
		return web.Fail(err)
	}

	emailChanged := form.Email != user.Email

	err = db.Transaction(r, func(ctx context.Context) error {
		values := db.Values{
			"name":  strings.TrimSpace(form.Name),
			"email": form.Email,
		}
		if emailChanged {
			values["email_verified_at"] = nil
		}
		if err := model.Update(ctx, user, values); err != nil {
			return err
		}

		dp, err := model.Query[models.DoctorProfile]().Where("user_id", "=", user.ID).First(ctx)
		if errors.Is(err, sql.ErrNoRows) {
			dp = models.DoctorProfile{
				UserID:           user.ID,
				SpecialistID:     form.SpecialistID,
				Gender:           optStr(form.Gender),
				BirthDate:        birthDate,
				Phone:            optStr(form.Phone),
				PhoneAlt:         optStr(form.PhoneAlt),
				PracticeSchedule: optStr(form.PracticeSchedule),
				Alumni:           optStr(form.Alumni),
				Occupation:       optStr(form.Occupation),
				Address:          optStr(form.Address),
				ProvinceID:       provinceID,
				RegencyID:        regencyID,
			}
			return model.Create(ctx, &dp)
		}
		if err != nil {
			return err
		}

		return model.Update(ctx, &dp, db.Values{
			"specialist_id":     form.SpecialistID,
			"gender":            optStr(form.Gender),
			"birth_date":        birthDate,
			"phone":             optStr(form.Phone),
			"phone_alt":         optStr(form.PhoneAlt),
			"practice_schedule": optStr(form.PracticeSchedule),
			"alumni":            optStr(form.Alumni),
			"occupation":        optStr(form.Occupation),
			"address":           optStr(form.Address),
			"province_id":       provinceID,
			"regency_id":        regencyID,
		})
	})
	if err != nil {
		return web.Fail(err)
	}

	if emailChanged {
		if err := auth.SendVerificationLink(r, user); err != nil {
			return web.Fail(err)
		}
	}

	inertia.Flash(r, "status", "Profil dokter dan akun berhasil diperbarui.")

	return web.Back()
}

func UploadAvatar(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateAvatar]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	oldURL := ""
	if user.Avatar != nil {
		oldURL = *user.Avatar
	}

	url, err := services.StorePrivateSquareJPEG(r, form.Avatar, "avatars", fmt.Sprintf("user_%d", user.ID), oldURL)
	if err != nil {
		return web.Invalid("avatar", "Gagal memproses gambar. Pastikan format JPG atau PNG valid.")
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Update(ctx, user, db.Values{"avatar": url}); err != nil {
			return err
		}

		dp, err := model.Query[models.DoctorProfile]().Where("user_id", "=", user.ID).First(ctx)
		if err == nil {
			return model.Update(ctx, &dp, db.Values{"photo_path": url})
		}
		if errors.Is(err, sql.ErrNoRows) {
			return nil
		}
		return err
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Foto profil berhasil diperbarui.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	form, err := r.Validate[DeleteAccount]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if user.AuthPassword() != "" {
		if form.Password == "" || !hash.Check(form.Password, user.AuthPassword()) {
			return web.Invalid("password", "Kata sandi yang Anda masukkan tidak sesuai.")
		}
	}

	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, user); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)

	return web.Redirect("/")
}

func optStr(s string) *string {
	t := strings.TrimSpace(s)
	if t == "" {
		return nil
	}
	return &t
}
