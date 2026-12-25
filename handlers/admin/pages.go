package admin

import (
	"context"
	"fmt"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/str"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

type Filter struct {
	Q string `json:"q"`
}

type clinicOption struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

func clinicOptions(r *web.Request) ([]clinicOption, error) {
	return db.Table("clinics").Select("id", "name").OrderBy("name").Get[clinicOption](r)
}

type ClinicForm struct {
	Name         string  `json:"name"`
	Address      *string `json:"address"`
	Phone        *string `json:"phone"`
	HeadOfClinic *string `json:"head_of_clinic"`
	MaxRM        int64   `json:"max_rm"`
}

func (f *ClinicForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Address, rule.Max(1000)),
		rule.Field(&f.Phone, rule.Max(50)),
		rule.Field(&f.HeadOfClinic, rule.Max(255)),
		rule.Field(&f.MaxRM, rule.Min(0)),
	)
}

type UserForm struct {
	Username string `json:"username" transform:"lowercase"`
	Name     string `json:"name"`
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
	Role     string `json:"role"`
	ClinicID *int64 `json:"clinic_id"`
}

func (f *UserForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Username, rule.Required, rule.Min(3), rule.Max(50), model.Unique[models.User]()),
		rule.Field(&f.Name, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, model.Unique[models.User]()),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
		rule.Field(&f.Role, rule.Required),
	)
}

type DrugCategoryForm struct {
	Name string `json:"name"`
}

func (f *DrugCategoryForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255), model.Unique[models.DrugCategory]()),
	)
}

type AdminDoctorForm struct {
	Name             string `json:"name"`
	Username         string `json:"username" transform:"lowercase"`
	Email            string `json:"email" transform:"lowercase"`
	Password         string `json:"password"`
	SpecialistID     *int64 `json:"specialist_id"`
	Phone            string `json:"phone"`
	PracticeSchedule string `json:"practice_schedule"`
	ClinicID         *int64 `json:"clinic_id"`
}

func (f *AdminDoctorForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Username, rule.Required, rule.Min(3), rule.Max(50), model.Unique[models.User]()),
		rule.Field(&f.Email, rule.Required, rule.Email, model.Unique[models.User]()),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
		rule.Field(&f.Phone, rule.Max(50)),
		rule.Field(&f.PracticeSchedule, rule.Max(255)),
	)
}

func Clinics(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Clinic]().With("owner").OrderByDesc("id")
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereGroup(func(b *model.Builder[models.Clinic]) *model.Builder[models.Clinic] {
			return b.WhereLike("name", like, false).
				OrWhereLike("address", like, false).
				OrWhereLike("head_of_clinic", like, false).
				OrWhereLike("phone", like, false)
		})
	}

	clinics, err := query.Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Clinics", inertia.Props{
		"clinics": clinics.WithQueryString(),
		"filters": filters,
	})
}

func StoreClinic(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ClinicForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	name := strings.TrimSpace(form.Name)
	base := str.Slug(name)
	if base == "" {
		base = "klinik"
	}

	if form.MaxRM == 0 {
		form.MaxRM = 100
	}

	clinic := models.Clinic{
		OwnerID:      user.ID,
		Name:         name,
		Slug:         fmt.Sprintf("%s-%s", base, strings.ToLower(str.Random(6))),
		Phone:        cleanOpt(form.Phone),
		Address:      cleanOpt(form.Address),
		HeadOfClinic: cleanOpt(form.HeadOfClinic),
		MaxRM:        form.MaxRM,
		Plan:         "free",
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &clinic); err != nil {
			return err
		}
		member := models.ClinicMember{
			ClinicID: clinic.ID,
			UserID:   user.ID,
			Role:     models.ClinicRoleOwner,
		}
		if err := model.Create(ctx, &member); err != nil {
			return err
		}
		if err := model.Create(ctx, &models.Procedure{
			ClinicID:    clinic.ID,
			Name:        "Konsultasi",
			IsMandatory: true,
		}); err != nil {
			return err
		}
		return model.Create(ctx, &models.ClinicCredit{
			ClinicID: clinic.ID,
			UserID:   &user.ID,
			Amount:   clinic.MaxRM,
		})
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Klinik berhasil ditambahkan.")

	return web.Back()
}

func UpdateClinic(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[ClinicForm]()
	if err != nil {
		return web.Fail(err)
	}

	err = model.Update(r, &clinic, db.Values{
		"name":           strings.TrimSpace(form.Name),
		"address":        cleanOpt(form.Address),
		"phone":          cleanOpt(form.Phone),
		"head_of_clinic": cleanOpt(form.HeadOfClinic),
		"max_rm":         form.MaxRM,
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data klinik berhasil diperbarui.")

	return web.Back()
}

func DestroyClinic(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	clinic, err := model.FromRoute[models.Clinic](r, "clinic")
	if err != nil {
		return web.Fail(err)
	}

	patients, err := model.Query[models.Patient]().Where("clinic_id", "=", clinic.ID).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	visits, err := model.Query[models.Visit]().Where("clinic_id", "=", clinic.ID).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	if patients > 0 || visits > 0 {
		inertia.Flash(r, "status", "Klinik tidak dapat dihapus karena masih memiliki pasien atau kunjungan.")
		return web.Back()
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		for _, table := range []string{"clinic_credits", "procedures", "clinic_members"} {
			if _, err := db.Table(table).Where("clinic_id", "=", clinic.ID).Delete(ctx); err != nil {
				return err
			}
		}
		return model.Delete(ctx, &clinic)
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Klinik berhasil dihapus.")

	return web.Back()
}

func Users(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.User]().With("current_clinic").OrderByDesc("id")
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereGroup(func(b *model.Builder[models.User]) *model.Builder[models.User] {
			return b.WhereLike("username", like, false).
				OrWhereLike("name", like, false).
				OrWhereLike("email", like, false)
		})
	}

	users, err := query.Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	items := users.Items()
	for i := range items {
		if items[i].CurrentClinicID == nil {
			continue
		}
		member, err := model.Query[models.ClinicMember]().
			Where("clinic_id", "=", *items[i].CurrentClinicID).
			Where("user_id", "=", items[i].ID).
			First(r)
		if err == nil {
			items[i].ClinicRole = member.Role
		}
	}

	clinics, err := clinicOptions(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Users", inertia.Props{
		"users":   users.WithQueryString(),
		"clinics": clinics,
		"filters": filters,
	})
}

func StoreUser(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UserForm]()
	if err != nil {
		return web.Fail(err)
	}

	switch form.Role {
	case "admin", "clinic_admin", "doctor", "staff":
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

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	username := strings.TrimSpace(form.Username)
	name := strings.TrimSpace(form.Name)
	if name == "" {
		name = username
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		userRole := models.UserRoleMember
		if form.Role == "admin" {
			userRole = models.UserRoleAdmin
		}

		newUser := models.User{
			Username: &username,
			Name:     name,
			Email:    strings.TrimSpace(form.Email),
			Password: &hashed,
			Role:     userRole,
		}
		if clinic != nil {
			newUser.CurrentClinicID = &clinic.ID
		}
		if err := model.Create(ctx, &newUser); err != nil {
			return err
		}

		if clinic == nil {
			return nil
		}

		memberRole := models.ClinicRoleStaff
		switch form.Role {
		case "clinic_admin":
			memberRole = models.ClinicRoleAdmin
		case "doctor":
			memberRole = models.ClinicRoleDoctor
		}
		member := models.ClinicMember{
			ClinicID: clinic.ID,
			UserID:   newUser.ID,
			Role:     memberRole,
		}
		if err := model.Create(ctx, &member); err != nil {
			return err
		}

		if memberRole == models.ClinicRoleAdmin || memberRole == models.ClinicRoleDoctor {
			profile := models.DoctorProfile{UserID: newUser.ID}
			if err := model.Create(ctx, &profile); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pengguna berhasil ditambahkan.")

	return web.Back()
}

func DestroyUser(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	current := models.CurrentUser(r)
	if target.ID == current.ID {
		inertia.Flash(r, "status", "Anda tidak dapat menghapus akun sendiri.")
		return web.Back()
	}

	if err := suspendUser(r, target.ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pengguna berhasil dinonaktifkan.")

	return web.Back()
}

// suspendUser blocks sign-in but keeps the row, because medical records and
// invoices still refer to the user.
func suspendUser(ctx context.Context, userID int64) error {
	_, err := db.Table("users").Where("id", "=", userID).Update(ctx, db.Values{"suspended_at": date.Now(ctx)})
	return err
}

func Diagnoses(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Diagnosis]().OrderBy("code")
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereGroup(func(b *model.Builder[models.Diagnosis]) *model.Builder[models.Diagnosis] {
			return b.WhereLike("code", like, false).
				OrWhereLike("root_code", like, false).
				OrWhereLike("name", like, false)
		})
	}

	diagnoses, err := query.Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Diagnoses", inertia.Props{
		"diagnoses": diagnoses.WithQueryString(),
		"filters":   filters,
	})
}

func DestroyDiagnosis(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	diagnosis, err := model.FromRoute[models.Diagnosis](r, "diagnosis")
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, &diagnosis); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Master diagnosis ICD-10 berhasil dihapus.")

	return web.Back()
}

func DrugCategories(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.DrugCategory]().OrderBy("name")
	if q := strings.TrimSpace(filters.Q); q != "" {
		query = query.WhereLike("name", "%"+q+"%", false)
	}

	categories, err := query.Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/DrugCategories", inertia.Props{
		"categories": categories.WithQueryString(),
		"filters":    filters,
	})
}

func StoreDrugCategory(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[DrugCategoryForm]()
	if err != nil {
		return web.Fail(err)
	}

	item := models.DrugCategory{Name: strings.TrimSpace(form.Name)}
	if err := model.Create(r, &item); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Golongan obat berhasil ditambahkan.")

	return web.Back()
}

func UpdateDrugCategory(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	category, err := model.FromRoute[models.DrugCategory](r, "category")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[DrugCategoryForm]()
	if err != nil {
		return web.Fail(err)
	}

	name := strings.TrimSpace(form.Name)
	duplicate, err := model.Query[models.DrugCategory]().
		Where("name", "=", name).
		Where("id", "!=", category.ID).
		Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if duplicate {
		return web.Invalid("name", "Nama golongan obat sudah digunakan.")
	}

	if err := model.Update(r, &category, db.Values{"name": name}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Golongan obat berhasil diperbarui.")

	return web.Back()
}

func DestroyDrugCategory(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	category, err := model.FromRoute[models.DrugCategory](r, "category")
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, &category); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Golongan obat berhasil dihapus.")

	return web.Back()
}

func Doctors(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	q := strings.TrimSpace(filters.Q)
	query := model.Query[models.DoctorProfile]().
		WhereHas("user", func(b *model.Builder[models.User]) *model.Builder[models.User] {
			b = b.WhereNull("suspended_at")
			if q == "" {
				return b
			}
			like := "%" + q + "%"
			return b.WhereGroup(func(g *model.Builder[models.User]) *model.Builder[models.User] {
				return g.WhereLike("name", like, false).
					OrWhereLike("username", like, false).
					OrWhereLike("email", like, false)
			})
		}).
		With("user", "specialist").
		OrderByDesc("id")

	doctors, err := query.Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	specialists, err := model.Query[models.Specialist]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	clinics, err := clinicOptions(r)
	if err != nil {
		return web.Fail(err)
	}

	provinces, regencies, err := actions.Regions(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Doctors", inertia.Props{
		"doctors":     doctors.WithQueryString(),
		"specialists": specialists,
		"clinics":     clinics,
		"filters":     filters,
		"provinces":   provinces,
		"regencies":   regencies,
	})
}

func StoreDoctor(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[AdminDoctorForm]()
	if err != nil {
		return web.Fail(err)
	}

	var specialistID *int64
	if form.SpecialistID != nil && *form.SpecialistID > 0 {
		s, err := model.Find[models.Specialist](r, *form.SpecialistID)
		if err != nil {
			return web.Invalid("specialist_id", "Spesialisasi tidak ditemukan.")
		}
		specialistID = &s.ID
	}

	var clinic *models.Clinic
	if form.ClinicID != nil && *form.ClinicID > 0 {
		c, err := model.Find[models.Clinic](r, *form.ClinicID)
		if err != nil {
			return web.Invalid("clinic_id", "Klinik yang dipilih tidak ditemukan.")
		}
		clinic = &c
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	username := strings.TrimSpace(form.Username)
	phone := cleanOpt(strPtr(form.Phone))
	schedule := cleanOpt(strPtr(form.PracticeSchedule))

	err = db.Transaction(r, func(ctx context.Context) error {
		newUser := models.User{
			Username: &username,
			Name:     strings.TrimSpace(form.Name),
			Email:    strings.TrimSpace(form.Email),
			Password: &hashed,
			Role:     models.UserRoleMember,
		}
		if clinic != nil {
			newUser.CurrentClinicID = &clinic.ID
		}
		if err := model.Create(ctx, &newUser); err != nil {
			return err
		}

		profile := models.DoctorProfile{
			UserID:           newUser.ID,
			SpecialistID:     specialistID,
			Phone:            phone,
			PracticeSchedule: schedule,
		}
		if err := model.Create(ctx, &profile); err != nil {
			return err
		}

		if clinic != nil {
			member := models.ClinicMember{
				ClinicID: clinic.ID,
				UserID:   newUser.ID,
				Role:     models.ClinicRoleDoctor,
			}
			if err := model.Create(ctx, &member); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Dokter berhasil ditambahkan.")

	return web.Back()
}

func DestroyDoctor(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	doctor, err := model.FromRoute[models.DoctorProfile](r, "doctor")
	if err != nil {
		return web.Fail(err)
	}
	if doctor.UserID == models.CurrentUser(r).ID {
		inertia.Flash(r, "status", "Anda tidak dapat menghapus akun sendiri.")
		return web.Back()
	}
	if err := suspendUser(r, doctor.UserID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Dokter berhasil dinonaktifkan.")

	return web.Back()
}

func Specialists(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Specialist]().OrderBy("name")
	if q := strings.TrimSpace(filters.Q); q != "" {
		query = query.WhereLike("name", "%"+q+"%", false)
	}

	specialists, err := query.Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("admin/Specialists", inertia.Props{
		"specialists": specialists.WithQueryString(),
		"filters":     filters,
	})
}

func DestroySpecialist(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	specialist, err := model.FromRoute[models.Specialist](r, "specialist")
	if err != nil {
		return web.Fail(err)
	}
	if err := model.Delete(r, &specialist); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Master spesialisasi berhasil dihapus.")

	return web.Back()
}

func cleanOpt(v *string) *string {
	if v == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*v)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}

func strPtr(s string) *string {
	return &s
}
