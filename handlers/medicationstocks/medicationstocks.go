package medicationstocks

import (
	"context"
	"strings"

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

func Index(r *web.Request) *web.Response {
	med, err := model.FromRoute[models.Medication](r, "medication")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageMedication(&med)); err != nil {
		return web.Fail(err)
	}

	logs, err := model.Query[models.MedicationStockLog]().
		Where("medication_id", "=", med.ID).
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medications/Stocks", inertia.Props{
		"medication": med,
		"logs":       logs,
	})
}

type AdjustStock struct {
	Type     string `json:"type"`
	Quantity int    `json:"quantity"`
	Notes    string `json:"notes"`
}

func (f *AdjustStock) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Type, rule.Required),
		rule.Field(&f.Quantity, rule.Required, rule.Min(1)),
		rule.Field(&f.Notes, rule.Max(500)),
	)
}

func Store(r *web.Request) *web.Response {
	med, err := model.FromRoute[models.Medication](r, "medication")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ManageMedication(&med)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[AdjustStock]()
	if err != nil {
		return web.Fail(err)
	}

	var nextStock int
	reason := models.StockReasonAdd
	switch form.Type {
	case models.StockTypeIn:
		nextStock = med.Stock + form.Quantity
	case models.StockTypeOut:
		if med.Stock < form.Quantity {
			return web.Invalid("quantity", "Stok obat tidak mencukupi.")
		}
		nextStock = med.Stock - form.Quantity
		reason = models.StockReasonAdjustment
	default:
		return web.Invalid("type", "Jenis mutasi stok tidak valid.")
	}

	user := models.CurrentUser(r)
	var notes *string
	if trimmed := strings.TrimSpace(form.Notes); trimmed != "" {
		notes = &trimmed
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		logEntry := models.MedicationStockLog{
			ClinicID:     med.ClinicID,
			MedicationID: med.ID,
			Type:         form.Type,
			Reason:       reason,
			Quantity:     form.Quantity,
			StockBefore:  med.Stock,
			Notes:        notes,
			CreatedBy:    &user.ID,
		}
		if err := model.Create(ctx, &logEntry); err != nil {
			return err
		}

		return model.Update(ctx, &med, db.Values{"stock": nextStock})
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Stok obat berhasil diperbarui.")

	return web.Back()
}
