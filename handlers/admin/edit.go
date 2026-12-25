package admin

import (
	"context"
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
)

type UpdateDiagnosisForm struct {
	Code     string `json:"code"`
	RootCode string `json:"root_code"`
	Name     string `json:"name"`
}

func (f *UpdateDiagnosisForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Required, rule.Max(15)),
		rule.Field(&f.RootCode, rule.Max(15)),
		rule.Field(&f.Name, rule.Required, rule.Max(500)),
	)
}

func UpdateDiagnosis(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}
	diagnosis, err := model.FromRoute[models.Diagnosis](r, "diagnosis")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[UpdateDiagnosisForm]()
	if err != nil {
		return web.Fail(err)
	}

	code := strings.ToUpper(strings.TrimSpace(form.Code))
	duplicate, err := model.Query[models.Diagnosis]().
		Where("code", "=", code).
		Where("id", "!=", diagnosis.ID).
		Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if duplicate {
		return web.Invalid("code", "Kode diagnosis sudah digunakan.")
	}

	if err := model.Update(r, &diagnosis, db.Values{
		"code":      code,
		"root_code": cleanOpt(&form.RootCode),
		"name":      strings.TrimSpace(form.Name),
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Master diagnosis ICD-10 berhasil diperbarui.")

	return web.Back()
}

type UpdateUserForm struct {
	Username string `json:"username" transform:"lowercase"`
	Name     string `json:"name"`
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
	Role     string `json:"role"`
	ClinicID *int64 `json:"clinic_id"`
}

func (f *UpdateUserForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Username, rule.Required, rule.Min(3), rule.Max(50)),
		rule.Field(&f.Name, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255)),
		rule.Field(&f.Role, rule.Required),
	)
}

func UpdateUser(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}
	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[UpdateUserForm]()
	if err != nil {
		return web.Fail(err)
	}

	username := strings.TrimSpace(form.Username)
	email := strings.TrimSpace(form.Email)
	dupUsername, err := model.Query[models.User]().
		Where("username", "=", username).Where("id", "!=", target.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if dupUsername {
		return web.Invalid("username", "Username sudah digunakan.")
	}
	dupEmail, err := model.Query[models.User]().
		Where("email", "=", email).Where("id", "!=", target.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if dupEmail {
		return web.Invalid("email", "Email sudah digunakan.")
	}

	switch form.Role {
	case "admin", "owner", "clinic_admin", "doctor", "staff":
	default:
		return web.Invalid("role", "Peran pengguna tidak valid.")
	}

	var clinic *models.Clinic
	if form.ClinicID != nil && *form.ClinicID > 0 {
		c, err := model.Find[models.Clinic](r, *form.ClinicID)
		if err != nil {
			return web.Invalid("clinic_id", "Klinik yang dipilih tidak ditemukan.")
		}
		clinic = &c
	}
	if form.Role != "admin" && clinic == nil {
		return web.Invalid("clinic_id", "Pilih klinik untuk pengguna dengan peran ini.")
	}

	var hashed string
	if strings.TrimSpace(form.Password) != "" {
		if len(strings.TrimSpace(form.Password)) < 8 {
			return web.Invalid("password", "Kata sandi minimal 8 karakter.")
		}
		hashed, err = hash.Make(r, form.Password)
		if err != nil {
			return web.Fail(err)
		}
	}

	name := strings.TrimSpace(form.Name)
	if name == "" {
		name = username
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		userRole := models.UserRoleMember
		if form.Role == "admin" {
			userRole = models.UserRoleAdmin
		}
		values := db.Values{
			"username": username,
			"name":     name,
			"email":    email,
			"role":     userRole,
		}
		if hashed != "" {
			values["password"] = hashed
		}
		if clinic != nil {
			values["current_clinic_id"] = clinic.ID
		} else {
			values["current_clinic_id"] = nil
		}
		if err := model.Update(ctx, &target, values); err != nil {
			return err
		}

		if clinic == nil {
			return nil
		}

		memberRole := models.ClinicRoleStaff
		switch form.Role {
		case "owner":
			memberRole = models.ClinicRoleOwner
		case "clinic_admin":
			memberRole = models.ClinicRoleAdmin
		case "doctor":
			memberRole = models.ClinicRoleDoctor
		}
		member, err := model.Query[models.ClinicMember]().
			Where("clinic_id", "=", clinic.ID).
			Where("user_id", "=", target.ID).
			First(ctx)
		if err == nil {
			if err := model.Update(ctx, &member, db.Values{"role": memberRole}); err != nil {
				return err
			}
		} else {
			if err := model.Create(ctx, &models.ClinicMember{
				ClinicID: clinic.ID,
				UserID:   target.ID,
				Role:     memberRole,
			}); err != nil {
				return err
			}
		}
		if memberRole == models.ClinicRoleAdmin || memberRole == models.ClinicRoleDoctor {
			exists, err := model.Query[models.DoctorProfile]().
				Where("user_id", "=", target.ID).Exists(ctx)
			if err != nil {
				return err
			}
			if !exists {
				if err := model.Create(ctx, &models.DoctorProfile{UserID: target.ID}); err != nil {
					return err
				}
			}
		}
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pengguna berhasil diperbarui.")

	return web.Back()
}

type UpdateSpecialistForm struct {
	Name string `json:"name"`
}

func (f *UpdateSpecialistForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
	)
}

func UpdateSpecialist(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}
	specialist, err := model.FromRoute[models.Specialist](r, "specialist")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[UpdateSpecialistForm]()
	if err != nil {
		return web.Fail(err)
	}
	name := strings.TrimSpace(form.Name)
	duplicate, err := model.Query[models.Specialist]().
		Where("name", "=", name).Where("id", "!=", specialist.ID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if duplicate {
		return web.Invalid("name", "Nama spesialisasi sudah digunakan.")
	}
	if err := model.Update(r, &specialist, db.Values{"name": name}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Master spesialisasi berhasil diperbarui.")
	return web.Back()
}

type UpdateAdminDoctorForm struct {
	Name             string `json:"name"`
	Email            string `json:"email" transform:"lowercase"`
	SpecialistID     *int64 `json:"specialist_id"`
	Phone            string `json:"phone"`
	PhoneAlt         string `json:"phone_alt"`
	PracticeSchedule string `json:"practice_schedule"`
	Gender           string `json:"gender"`
	BirthDate        string `json:"birth_date"`
	Address          string `json:"address"`
	ProvinceID       *int64 `json:"province_id"`
	RegencyID        *int64 `json:"regency_id"`
	Alumni           string `json:"alumni"`
	Occupation       string `json:"occupation"`
}

func (f *UpdateAdminDoctorForm) Rules() validation.Rules {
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

func UpdateDoctor(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}
	doctor, err := model.FromRoute[models.DoctorProfile](r, "doctor")
	if err != nil {
		return web.Fail(err)
	}
	form, err := r.Validate[UpdateAdminDoctorForm]()
	if err != nil {
		return web.Fail(err)
	}
	email := strings.TrimSpace(form.Email)
	dupEmail, err := model.Query[models.User]().
		Where("email", "=", email).Where("id", "!=", doctor.UserID).Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if dupEmail {
		return web.Invalid("email", "Email sudah digunakan.")
	}

	var specialistID *int64
	if form.SpecialistID != nil && *form.SpecialistID > 0 {
		s, err := model.Find[models.Specialist](r, *form.SpecialistID)
		if err != nil {
			return web.Invalid("specialist_id", "Spesialisasi tidak ditemukan.")
		}
		specialistID = &s.ID
	}
	var birthDate *time.Time
	if raw := strings.TrimSpace(form.BirthDate); raw != "" {
		parsed, err := time.Parse("2006-01-02", raw)
		if err != nil {
			return web.Invalid("birth_date", "Format tanggal lahir tidak valid (YYYY-MM-DD).")
		}
		birthDate = &parsed
	}

	provinceID, regencyID, err := actions.ResolveRegion(r, form.ProvinceID, form.RegencyID)
	if err != nil {
		return web.Fail(err)
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if _, err := db.Table("users").Where("id", "=", doctor.UserID).Update(ctx, db.Values{
			"name":  strings.TrimSpace(form.Name),
			"email": email,
		}); err != nil {
			return err
		}
		return model.Update(ctx, &doctor, db.Values{
			"specialist_id":     specialistID,
			"phone":             cleanOpt(&form.Phone),
			"phone_alt":         cleanOpt(&form.PhoneAlt),
			"practice_schedule": cleanOpt(&form.PracticeSchedule),
			"gender":            cleanOpt(&form.Gender),
			"birth_date":        birthDate,
			"address":           cleanOpt(&form.Address),
			"province_id":       provinceID,
			"regency_id":        regencyID,
			"alumni":            cleanOpt(&form.Alumni),
			"occupation":        cleanOpt(&form.Occupation),
		})
	})
	if err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "status", "Data dokter berhasil diperbarui.")
	return web.Back()
}
