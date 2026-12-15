package invoices

import (
	"context"
	"fmt"
	"net/http"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/str"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type InvoiceItemInput struct {
	ItemType  string `json:"item_type"`
	ItemID    *int64 `json:"item_id"`
	Name      string `json:"name"`
	Quantity  int    `json:"quantity"`
	UnitPrice int64  `json:"unit_price"`
}

type StoreInvoice struct {
	VisitID    *int64             `json:"visit_id"`
	PatientID  int64              `json:"patient_id"`
	Discount   int64              `json:"discount"`
	PaidAmount int64              `json:"paid_amount"`
	Items      []InvoiceItemInput `json:"items"`
}

func (f *StoreInvoice) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.PatientID, rule.Required),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	invoices, err := model.Query[models.Invoice]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		With("patient").
		OrderByDesc("id").
		Limit(50).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("invoices/Index", inertia.Props{
		"invoices": invoices,
	})
}

func Create(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}

	patients, err := model.Query[models.Patient]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Limit(100).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	procedures, err := model.Query[models.Procedure]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	medications, err := model.Query[models.Medication]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		OrderBy("brand_name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	visits, err := model.Query[models.Visit]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		Where("status", "=", models.VisitStatusBilling).
		With("patient").
		OrderBy("queue_number").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("invoices/Create", inertia.Props{
		"patients":    patients,
		"procedures":  procedures,
		"medications": medications,
		"visits":      visits,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.Abort(http.StatusBadRequest)
	}

	form, err := r.Validate[StoreInvoice]()
	if err != nil {
		return web.Fail(err)
	}
	if len(form.Items) == 0 {
		return web.Invalid("items", "Tambahkan minimal satu item tindakan atau obat.")
	}

	patient, err := model.Find[models.Patient](r, form.PatientID)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}

	var subtotal int64
	items := make([]models.InvoiceItem, 0, len(form.Items))
	for _, in := range form.Items {
		qty := in.Quantity
		if qty <= 0 {
			qty = 1
		}
		lineTotal := int64(qty) * in.UnitPrice
		subtotal += lineTotal
		itemType := models.InvoiceItemProcedure
		if in.ItemType == models.InvoiceItemMedication {
			itemType = models.InvoiceItemMedication
		}
		items = append(items, models.InvoiceItem{
			ItemType:   itemType,
			ItemID:     in.ItemID,
			Name:       strings.TrimSpace(in.Name),
			Quantity:   qty,
			UnitPrice:  in.UnitPrice,
			TotalPrice: lineTotal,
		})
	}

	total := subtotal - form.Discount
	if total < 0 {
		total = 0
	}
	if form.PaidAmount < total {
		return web.Invalid("paid_amount", "Jumlah bayar kurang dari total tagihan.")
	}

	now := date.Now(r)
	inv := models.Invoice{
		ClinicID:      *user.CurrentClinicID,
		VisitID:       form.VisitID,
		PatientID:     patient.ID,
		InvoiceNumber: fmt.Sprintf("INV-%s-%s", now.Format("20060102"), strings.ToUpper(str.Random(5))),
		Subtotal:      subtotal,
		Discount:      form.Discount,
		Total:         total,
		PaidAmount:    form.PaidAmount,
		ChangeAmount:  form.PaidAmount - total,
		PaidAt:        now,
		CreatedBy:     &user.ID,
	}

	err = db.Transaction(r, func(ctx context.Context) error {
		if err := model.Create(ctx, &inv); err != nil {
			return err
		}

		for i := range items {
			items[i].InvoiceID = inv.ID
			if err := model.Create(ctx, &items[i]); err != nil {
				return err
			}

			if items[i].ItemType == models.InvoiceItemMedication && items[i].ItemID != nil {
				med, err := model.Find[models.Medication](ctx, *items[i].ItemID)
				if err == nil && med.ClinicID == inv.ClinicID {
					nextStock := med.Stock - items[i].Quantity
					if nextStock < 0 {
						nextStock = 0
					}
					logEntry := models.MedicationStockLog{
						ClinicID:     inv.ClinicID,
						MedicationID: med.ID,
						Type:         models.StockTypeOut,
						Reason:       models.StockReasonPatient,
						Quantity:     items[i].Quantity,
						StockBefore:  med.Stock,
						CreatedBy:    &user.ID,
					}
					_ = model.Create(ctx, &logEntry)
					_ = model.Update(ctx, &med, db.Values{"stock": nextStock})
				}
			}
		}

		if form.VisitID != nil {
			_, err := db.Table("visits").
				Where("id", "=", *form.VisitID).
				Where("clinic_id", "=", inv.ClinicID).
				Update(ctx, db.Values{
					"status":       models.VisitStatusCompleted,
					"completed_at": now,
				})
			if err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Pembayaran berhasil dicatat.")

	return web.RedirectRoute("invoices.show", "invoice", &inv)
}

func Show(r *web.Request) *web.Response {
	inv, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewInvoice(&inv)); err != nil {
		return web.Fail(err)
	}

	if err := model.Load(r, &inv, "clinic", "patient", "items"); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("invoices/Show", inertia.Props{
		"invoice": inv,
	})
}
