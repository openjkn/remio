package invoices

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/policies"
)

type InvoiceItemInput struct {
	ItemType   string  `json:"item_type"`
	ItemID     *int64  `json:"item_id"`
	Name       string  `json:"name"`
	Quantity   float64 `json:"quantity"`
	UnitPrice  int64   `json:"unit_price"`
	IsCompound bool    `json:"is_compound"`
}

type StoreInvoice struct {
	VisitID           *int64             `json:"visit_id"`
	PatientID         int64              `json:"patient_id"`
	Discount          int64              `json:"discount"`
	PaidAmount        int64              `json:"paid_amount"`
	Items             []InvoiceItemInput `json:"items"`
	ExtraProcedureIDs []int64            `json:"extra_procedure_ids"`
}

func (f *StoreInvoice) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Discount, rule.Min(0)),
		rule.Field(&f.PaidAmount, rule.Min(0)),
	)
}

type Filter struct {
	Invoice string `json:"invoice"`
	Q       string `json:"q"`
	Date    string `json:"date"`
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

	query := model.Query[models.Invoice]().
		Where("clinic_id", "=", *user.CurrentClinicID)
	if number := strings.TrimSpace(filters.Invoice); number != "" {
		query = query.WhereLike("invoice_number", "%"+number+"%", false)
	}
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereHas("patient", func(b *model.Builder[models.Patient]) *model.Builder[models.Patient] {
			return b.WhereGroup(func(g *model.Builder[models.Patient]) *model.Builder[models.Patient] {
				return g.WhereLike("name", like, false).OrWhereLike("mr", like, false)
			})
		})
	}
	if raw := strings.TrimSpace(filters.Date); raw != "" {
		if _, err := time.Parse("2006-01-02", raw); err != nil {
			return web.Invalid("date", "Format tanggal tidak valid (YYYY-MM-DD).")
		}
		query = query.WhereDate("paid_at", "=", raw)
	}

	invoices, err := query.
		With("patient").
		OrderByDesc("id").
		Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("invoices/Index", inertia.Props{
		"invoices": invoices.WithQueryString(),
		"filters":  filters,
	})
}

func Create(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.RedirectRoute("clinics.index")
	}
	clinicID := *user.CurrentClinicID

	patients, err := model.Query[models.Patient]().
		Where("clinic_id", "=", clinicID).
		OrderBy("name").
		Limit(200).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	procedures, err := model.Query[models.Procedure]().
		Where("clinic_id", "=", clinicID).
		OrderBy("name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	medications, err := model.Query[models.Medication]().
		Where("clinic_id", "=", clinicID).
		OrderBy("brand_name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	visits, err := model.Query[models.Visit]().
		Where("clinic_id", "=", clinicID).
		Where("status", "=", models.VisitStatusBilling).
		With("patient").
		OrderBy("queue_number").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var selectedVisit *models.Visit
	var bill *actions.VisitBill

	if raw := strings.TrimSpace(r.URL.Query().Get("visit_id")); raw != "" {
		if visitID, err := strconv.ParseInt(raw, 10, 64); err == nil {
			visit, err := model.Query[models.Visit]().
				Where("id", "=", visitID).
				Where("clinic_id", "=", clinicID).
				With("patient").
				First(r)
			if err != nil {
				return web.Fail(err)
			}
			if err := auth.Authorize(r, policies.ViewVisit(&visit)); err != nil {
				return web.Fail(err)
			}
			computed, err := actions.BuildVisitBill(r, clinicID, visit.ID)
			if err != nil {
				return web.Fail(err)
			}
			selectedVisit = &visit
			bill = &computed
		}
	}

	return inertia.Render("invoices/Create", inertia.Props{
		"patients":      patients,
		"procedures":    procedures,
		"medications":   medications,
		"visits":        visits,
		"selectedVisit": selectedVisit,
		"bill":          bill,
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
	if form.VisitID == nil && form.PatientID == 0 {
		return web.Invalid("patient_id", "Pilih pasien atau antrian billing terlebih dahulu.")
	}

	if form.VisitID != nil {
		visit, err := model.Find[models.Visit](r, *form.VisitID)
		if err != nil {
			return web.Fail(err)
		}
		if visit.ClinicID != *user.CurrentClinicID {
			return web.Abort(http.StatusNotFound)
		}
		if err := auth.Authorize(r, policies.ViewVisit(&visit)); err != nil {
			return web.Fail(err)
		}
	}
	if form.PatientID > 0 {
		patient, err := model.Find[models.Patient](r, form.PatientID)
		if err != nil {
			return web.Fail(err)
		}
		if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
			return web.Fail(err)
		}
	}

	items := make([]actions.ManualInvoiceItem, 0, len(form.Items))
	for _, in := range form.Items {
		items = append(items, actions.ManualInvoiceItem{
			ItemType:   in.ItemType,
			ItemID:     in.ItemID,
			Name:       in.Name,
			Quantity:   in.Quantity,
			UnitPrice:  in.UnitPrice,
			IsCompound: in.IsCompound,
		})
	}

	inv, err := actions.PayVisit(r, user, actions.StoreInvoiceInput{
		VisitID:           form.VisitID,
		PatientID:         form.PatientID,
		Discount:          form.Discount,
		PaidAmount:        form.PaidAmount,
		Items:             items,
		ExtraProcedureIDs: form.ExtraProcedureIDs,
	})
	if err != nil {
		if errors.Is(err, actions.ErrInvalidVisitState) {
			return web.Invalid("visit_id", err.Error())
		}
		if errors.Is(err, actions.ErrInsufficientPayment) {
			return web.Invalid("paid_amount", err.Error())
		}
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

func Destroy(r *web.Request) *web.Response {
	inv, err := model.FromRoute[models.Invoice](r, "invoice")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewInvoice(&inv)); err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if err := actions.DeleteInvoice(r, user, &inv); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Invoice dibatalkan dan rekam medis dibuka kembali.")

	return web.RedirectRoute("invoices.index")
}
