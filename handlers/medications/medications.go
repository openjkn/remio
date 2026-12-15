package medications

import (
	"net/http"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type MedicationForm struct {
	BrandName    string  `json:"brand_name"`
	GenericName  string  `json:"generic_name"`
	Manufacturer string  `json:"manufacturer"`
	Dosage       float64 `json:"dosage"`
	Packaging    float64 `json:"packaging"`
	BuyPrice     int64   `json:"buy_price"`
	SellPrice    int64   `json:"sell_price"`
	Stock        int     `json:"stock"`
	ExpiresAt    string  `json:"expires_at"`
}

func (f *MedicationForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.BrandName, rule.Required, rule.Max(255)),
		rule.Field(&f.GenericName, rule.Max(500)),
		rule.Field(&f.Manufacturer, rule.Max(255)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	medications, err := model.Query[models.Medication]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("brand_name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medications/Index", inertia.Props{
		"medications": medications,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	form, err := r.Validate[MedicationForm]()
	if err != nil {
		return web.Fail(err)
	}

	var expiresAt *time.Time
	if raw := strings.TrimSpace(form.ExpiresAt); raw != "" {
		t, err := time.Parse("2006-01-02", raw)
		if err != nil {
			return web.Invalid("expires_at", "Format tanggal kedaluwarsa tidak valid (YYYY-MM-DD).")
		}
		expiresAt = &t
	}

	med := models.Medication{
		ClinicID:     *user.CurrentClinicID,
		BrandName:    strings.TrimSpace(form.BrandName),
		GenericName:  optStr(form.GenericName),
		Manufacturer: optStr(form.Manufacturer),
		Dosage:       form.Dosage,
		Packaging:    form.Packaging,
		BuyPrice:     form.BuyPrice,
		SellPrice:    form.SellPrice,
		Stock:        form.Stock,
		ExpiresAt:    expiresAt,
	}
	if err := model.Create(r, &med); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data obat berhasil ditambahkan.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	med, err := model.FromRoute[models.Medication](r, "medication")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageMedication(&med)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &med); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data obat berhasil dihapus.")

	return web.Back()
}

func optStr(s string) *string {
	t := strings.TrimSpace(s)
	if t == "" {
		return nil
	}
	return &t
}
