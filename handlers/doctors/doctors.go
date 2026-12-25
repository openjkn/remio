package doctors

import (
	"context"
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type CreateDoctor struct {
	Name     string `json:"name"`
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

	return inertia.Render("doctors/Index", inertia.Props{
		"members":   members,
		"canManage": canManage,
	})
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

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		newUser := models.User{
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
			dp := models.DoctorProfile{UserID: newUser.ID}
			if err := model.Create(ctx, &dp); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Anggota klinik berhasil ditambahkan.")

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
