package medications

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type Filter struct {
	Q string `json:"q"`
}

type MedicationForm struct {
	BrandName     string  `json:"brand_name"`
	GenericName   string  `json:"generic_name"`
	Manufacturer  string  `json:"manufacturer"`
	Specification string  `json:"specification"`
	Category      string  `json:"category"`
	Dosage        float64 `json:"dosage"`
	Packaging     float64 `json:"packaging"`
	BuyPrice      int64   `json:"buy_price"`
	SellPrice     int64   `json:"sell_price"`
	Stock         int     `json:"stock"`
	PurchasedAt   string  `json:"purchased_at"`
	ExpiresAt     string  `json:"expires_at"`
}

func (f *MedicationForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.BrandName, rule.Required, rule.Max(255)),
		rule.Field(&f.GenericName, rule.Required, rule.Max(500)),
		rule.Field(&f.Category, rule.Required, rule.Max(255)),
		rule.Field(&f.Dosage, rule.Required, rule.Min(0)),
		rule.Field(&f.Packaging, rule.Required, rule.Min(0)),
		rule.Field(&f.BuyPrice, rule.Required, rule.Min(0)),
		rule.Field(&f.SellPrice, rule.Required, rule.Min(0)),
		rule.Field(&f.Manufacturer, rule.Max(255)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Medication]().
		Where("clinic_id", "=", *user.CurrentClinicID)
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereGroup(func(b *model.Builder[models.Medication]) *model.Builder[models.Medication] {
			return b.WhereLike("brand_name", like, false).
				OrWhereLike("generic_name", like, false).
				OrWhereLike("manufacturer", like, false)
		})
	}

	medications, err := query.
		With("category").
		OrderBy("brand_name").
		Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.DrugCategory]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medications/Index", inertia.Props{
		"medications": medications.WithQueryString(),
		"categories":  categories,
		"filters":     filters,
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

	purchasedAt, expiresAt, invalid := parseMedicationDates(r, form)
	if invalid != nil {
		return invalid
	}
	categoryID, err := resolveCategory(r, form.Category)
	if err != nil {
		return web.Fail(err)
	}

	med := models.Medication{
		ClinicID:      *user.CurrentClinicID,
		CategoryID:    categoryID,
		BrandName:     strings.TrimSpace(form.BrandName),
		GenericName:   optStr(form.GenericName),
		Manufacturer:  optStr(form.Manufacturer),
		Specification: optStr(form.Specification),
		Dosage:        form.Dosage,
		Packaging:     form.Packaging,
		BuyPrice:      form.BuyPrice,
		SellPrice:     form.SellPrice,
		Stock:         form.Stock,
		PurchasedAt:   purchasedAt,
		ExpiresAt:     expiresAt,
	}
	if err := model.Create(r, &med); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data obat berhasil ditambahkan.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	med, err := model.FromRoute[models.Medication](r, "medication")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageMedication(&med)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[MedicationForm]()
	if err != nil {
		return web.Fail(err)
	}

	purchasedAt, expiresAt, invalid := parseMedicationDates(r, form)
	if invalid != nil {
		return invalid
	}
	categoryID, err := resolveCategory(r, form.Category)
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	err = db.Transaction(r, func(ctx context.Context) error {
		if form.Stock != med.Stock {
			logType := models.StockTypeIn
			if form.Stock < med.Stock {
				logType = models.StockTypeOut
			}
			quantity := form.Stock - med.Stock
			if quantity < 0 {
				quantity = -quantity
			}
			logEntry := models.MedicationStockLog{
				ClinicID:     med.ClinicID,
				MedicationID: med.ID,
				Type:         logType,
				Reason:       models.StockReasonAdjustment,
				Quantity:     quantity,
				StockBefore:  med.Stock,
				Notes:        optStr("Via Update"),
				CreatedBy:    &user.ID,
			}
			if err := model.Create(ctx, &logEntry); err != nil {
				return err
			}
		}

		return model.Update(ctx, &med, db.Values{
			"category_id":   categoryID,
			"brand_name":    strings.TrimSpace(form.BrandName),
			"generic_name":  optStr(form.GenericName),
			"manufacturer":  optStr(form.Manufacturer),
			"specification": optStr(form.Specification),
			"dosage":        form.Dosage,
			"packaging":     form.Packaging,
			"buy_price":     form.BuyPrice,
			"sell_price":    form.SellPrice,
			"stock":         form.Stock,
			"purchased_at":  purchasedAt,
			"expires_at":    expiresAt,
		})
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data obat berhasil diperbarui.")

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

	for _, check := range []struct {
		table  string
		column string
	}{
		{"medical_record_medications", "medication_id"},
		{"medical_record_compound_items", "medication_id"},
		{"medical_record_child_medications", "medication_id"},
	} {
		exists, err := db.Table(check.table).Where(check.column, "=", med.ID).Exists(r)
		if err != nil {
			return web.Fail(err)
		}
		if exists {
			inertia.Flash(r, "status", "Data obat tidak dapat dihapus karena sudah digunakan pada rekam medis.")
			return web.Back()
		}
	}
	usedInInvoice, err := db.Table("invoice_items").
		Where("item_type", "=", models.InvoiceItemMedication).
		Where("item_id", "=", med.ID).
		Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if usedInInvoice {
		inertia.Flash(r, "status", "Data obat tidak dapat dihapus karena sudah memiliki transaksi.")
		return web.Back()
	}

	if err := model.Delete(r, &med); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Data obat berhasil dihapus.")

	return web.Back()
}

func parseMedicationDates(r *web.Request, form MedicationForm) (*time.Time, *time.Time, *web.Response) {
	var purchasedAt *time.Time
	if raw := strings.TrimSpace(form.PurchasedAt); raw != "" {
		t, err := time.Parse("2006-01-02", raw)
		if err != nil {
			res := web.Invalid("purchased_at", "Format tanggal beli tidak valid (YYYY-MM-DD).")
			return nil, nil, res
		}
		purchasedAt = &t
	}
	var expiresAt *time.Time
	if raw := strings.TrimSpace(form.ExpiresAt); raw != "" {
		t, err := time.Parse("2006-01-02", raw)
		if err != nil {
			res := web.Invalid("expires_at", "Format tanggal kedaluwarsa tidak valid (YYYY-MM-DD).")
			return nil, nil, res
		}
		expiresAt = &t
	}
	return purchasedAt, expiresAt, nil
}

// resolveCategory lets clinics type any drug category, reusing the shared list
// when the name already exists.
func resolveCategory(ctx context.Context, name string) (*int64, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return nil, nil
	}
	category, err := model.Query[models.DrugCategory]().
		WhereRaw("LOWER(name) = LOWER(?)", name).
		OrderByRaw("name = ? DESC", name).
		First(ctx)
	if errors.Is(err, sql.ErrNoRows) {
		category = models.DrugCategory{Name: name}
		err = model.Create(ctx, &category)
	}
	if err != nil {
		return nil, err
	}
	return &category.ID, nil
}

func optStr(s string) *string {
	t := strings.TrimSpace(s)
	if t == "" {
		return nil
	}
	return &t
}
