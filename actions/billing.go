package actions

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

var (
	ErrInvalidVisitState   = errors.New("status kunjungan tidak valid untuk pembayaran")
	ErrInsufficientPayment = errors.New("jumlah bayar kurang dari total tagihan")
)

type BillLine struct {
	ItemType   string  `json:"item_type"`
	ItemID     *int64  `json:"item_id"`
	Name       string  `json:"name"`
	Quantity   float64 `json:"quantity"`
	UnitPrice  int64   `json:"unit_price"`
	TotalPrice int64   `json:"total_price"`
	IsCompound bool    `json:"is_compound"`
	SourceID   int64   `json:"source_id"`
}

type VisitBill struct {
	Visit    models.Visit          `json:"visit"`
	Patient  *models.Patient       `json:"patient"`
	Record   *models.MedicalRecord `json:"record"`
	Lines    []BillLine            `json:"lines"`
	Subtotal int64                 `json:"subtotal"`
}

type ManualInvoiceItem struct {
	ItemType   string  `json:"item_type"`
	ItemID     *int64  `json:"item_id"`
	Name       string  `json:"name"`
	Quantity   float64 `json:"quantity"`
	UnitPrice  int64   `json:"unit_price"`
	IsCompound bool    `json:"is_compound"`
}

type StoreInvoiceInput struct {
	VisitID           *int64
	PatientID         int64
	Discount          int64
	PaidAmount        int64
	Items             []ManualInvoiceItem
	ExtraProcedureIDs []int64
}

func BuildVisitBill(ctx context.Context, clinicID, visitID int64) (VisitBill, error) {
	visit, err := model.Query[models.Visit]().
		Where("id", "=", visitID).
		Where("clinic_id", "=", clinicID).
		With("patient").
		First(ctx)
	if err != nil {
		return VisitBill{}, err
	}

	bill := VisitBill{Visit: visit, Patient: visit.Patient, Lines: []BillLine{}}

	record, err := model.Query[models.MedicalRecord]().
		Where("visit_id", "=", visitID).
		Where("clinic_id", "=", clinicID).
		First(ctx)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return bill, nil
		}
		return VisitBill{}, err
	}
	if err := model.Load(ctx, &record,
		"procedures.procedure",
		"medications.medication",
		"compounds.items.medication",
	); err != nil {
		return VisitBill{}, err
	}
	bill.Record = &record
	bill.Lines = billLinesForRecord(record)
	bill.Subtotal = sumBillLines(bill.Lines)

	return bill, nil
}

func billLinesForRecord(record models.MedicalRecord) []BillLine {
	lines := make([]BillLine, 0)
	for _, p := range record.Procedures {
		var unit int64
		name := p.Name
		if p.Procedure != nil {
			unit = p.Procedure.DoctorFee + p.Procedure.AssistantFee
			if name == "" {
				name = p.Procedure.Name
			}
		}
		lines = append(lines, BillLine{
			ItemType:   models.InvoiceItemProcedure,
			ItemID:     p.ProcedureID,
			Name:       name,
			Quantity:   1,
			UnitPrice:  unit,
			TotalPrice: unit,
			SourceID:   p.ID,
		})
	}
	for _, m := range record.Medications {
		if m.MedicationID == nil || m.Medication == nil {
			continue
		}
		unit := m.Medication.SellPrice
		qty := m.Quantity
		lines = append(lines, BillLine{
			ItemType:   models.InvoiceItemMedication,
			ItemID:     m.MedicationID,
			Name:       m.Medication.BrandName,
			Quantity:   qty,
			UnitPrice:  unit,
			TotalPrice: int64(qty * float64(unit)),
			IsCompound: false,
			SourceID:   m.ID,
		})
	}
	for _, c := range record.Compounds {
		for _, it := range c.Items {
			if it.MedicationID == nil || it.Medication == nil {
				continue
			}
			unit := it.Medication.SellPrice
			qty := it.Quantity
			lines = append(lines, BillLine{
				ItemType:   models.InvoiceItemMedication,
				ItemID:     it.MedicationID,
				Name:       it.Medication.BrandName,
				Quantity:   qty,
				UnitPrice:  unit,
				TotalPrice: int64(qty * float64(unit)),
				IsCompound: true,
				SourceID:   it.ID,
			})
		}
	}
	return lines
}

func sumBillLines(lines []BillLine) int64 {
	var total int64
	for _, line := range lines {
		total += line.TotalPrice
	}
	return total
}

func PayVisit(ctx context.Context, user *models.User, input StoreInvoiceInput) (models.Invoice, error) {
	if user.CurrentClinicID == nil {
		return models.Invoice{}, fmt.Errorf("user has no current clinic")
	}
	clinicID := *user.CurrentClinicID

	var invoice models.Invoice
	err := db.Transaction(ctx, func(ctx context.Context) error {
		var (
			visit       *models.Visit
			patient     *models.Patient
			billLines   []BillLine
			subtotal    int64
			visitID     *int64
			patientID   int64
			lockRecords bool
		)

		if input.VisitID != nil {
			found, err := model.Query[models.Visit]().
				Where("id", "=", *input.VisitID).
				Where("clinic_id", "=", clinicID).
				With("patient").
				First(ctx)
			if err != nil {
				return err
			}
			visit = &found
			patient = found.Patient
			id := found.ID
			visitID = &id
			patientID = found.PatientID
			lockRecords = true
		}

		if input.PatientID > 0 {
			if patient != nil && patient.ID != input.PatientID {
				return fmt.Errorf("patient does not match visit")
			}
			if patient == nil {
				found, err := model.Find[models.Patient](ctx, input.PatientID)
				if err != nil {
					return err
				}
				if found.ClinicID != clinicID {
					return fmt.Errorf("patient does not belong to clinic")
				}
				patient = &found
			}
			patientID = input.PatientID
		}
		if patient == nil {
			return fmt.Errorf("patient is required")
		}

		if len(input.Items) > 0 {
			for _, in := range input.Items {
				qty := in.Quantity
				if qty <= 0 {
					qty = 1
				}
				itemType := models.InvoiceItemProcedure
				if in.ItemType == models.InvoiceItemMedication {
					itemType = models.InvoiceItemMedication
				}
				lineTotal := int64(qty * float64(in.UnitPrice))
				subtotal += lineTotal
				billLines = append(billLines, BillLine{
					ItemType:   itemType,
					ItemID:     in.ItemID,
					Name:       strings.TrimSpace(in.Name),
					Quantity:   qty,
					UnitPrice:  in.UnitPrice,
					TotalPrice: lineTotal,
					IsCompound: in.IsCompound,
				})
			}
		} else {
			if visit == nil {
				return fmt.Errorf("visit is required for automatic billing")
			}
			if visit.Status != models.VisitStatusBilling {
				return ErrInvalidVisitState
			}

			record, err := model.Query[models.MedicalRecord]().
				Where("visit_id", "=", visit.ID).
				Where("clinic_id", "=", clinicID).
				First(ctx)
			if err != nil {
				return err
			}
			if err := addExtraProcedures(ctx, clinicID, &record, input.ExtraProcedureIDs); err != nil {
				return err
			}

			bill, err := BuildVisitBill(ctx, clinicID, visit.ID)
			if err != nil {
				return err
			}
			billLines = bill.Lines
			subtotal = bill.Subtotal
		}

		discount := input.Discount
		if discount < 0 {
			discount = 0
		}
		total := subtotal - discount
		if total < 0 {
			total = 0
		}
		if input.PaidAmount < total {
			return ErrInsufficientPayment
		}

		number, err := NextInvoiceNumber(ctx, clinicID)
		if err != nil {
			return err
		}
		now := date.Now(ctx)
		invoice = models.Invoice{
			ClinicID:      clinicID,
			VisitID:       visitID,
			PatientID:     patientID,
			InvoiceNumber: number,
			Subtotal:      subtotal,
			Discount:      discount,
			Total:         total,
			PaidAmount:    input.PaidAmount,
			ChangeAmount:  input.PaidAmount - total,
			PaidAt:        now,
			CreatedBy:     &user.ID,
		}
		if err := model.Create(ctx, &invoice); err != nil {
			return fmt.Errorf("create invoice: %w", err)
		}

		for _, line := range billLines {
			item := models.InvoiceItem{
				InvoiceID:  invoice.ID,
				ItemType:   line.ItemType,
				ItemID:     line.ItemID,
				Name:       line.Name,
				Quantity:   line.Quantity,
				UnitPrice:  line.UnitPrice,
				TotalPrice: line.TotalPrice,
				IsCompound: line.IsCompound,
			}
			if err := model.Create(ctx, &item); err != nil {
				return fmt.Errorf("create invoice item: %w", err)
			}
			if line.ItemType == models.InvoiceItemMedication && line.ItemID != nil {
				if err := applyPatientStockOut(ctx, user, clinicID, *line.ItemID, line.Quantity, patient); err != nil {
					return err
				}
			}
		}

		if visit != nil {
			values := db.Values{"status": models.VisitStatusCompleted}
			if visit.CompletedAt == nil {
				values["completed_at"] = now
			}
			if err := model.Update(ctx, visit, values); err != nil {
				return fmt.Errorf("complete visit: %w", err)
			}
		}
		if lockRecords && visitID != nil {
			if _, err := db.Table("medical_records").
				Where("visit_id", "=", *visitID).
				Where("clinic_id", "=", clinicID).
				Update(ctx, db.Values{"locked": true}); err != nil {
				return fmt.Errorf("lock medical records: %w", err)
			}
		}

		return nil
	})
	if err != nil {
		return models.Invoice{}, err
	}
	return invoice, nil
}

func addExtraProcedures(ctx context.Context, clinicID int64, record *models.MedicalRecord, ids []int64) error {
	if len(ids) == 0 {
		return nil
	}
	existing, err := model.Query[models.MedicalRecordProcedure]().
		Where("medical_record_id", "=", record.ID).
		Get(ctx)
	if err != nil {
		return err
	}
	seen := make(map[int64]bool)
	for _, p := range existing {
		if p.ProcedureID != nil {
			seen[*p.ProcedureID] = true
		}
	}
	for _, id := range ids {
		if seen[id] {
			continue
		}
		proc, err := resolveProcedure(ctx, clinicID, id)
		if err != nil {
			return err
		}
		procID := proc.ID
		item := models.MedicalRecordProcedure{
			MedicalRecordID: record.ID,
			ProcedureID:     &procID,
			Name:            proc.Name,
		}
		if err := model.Create(ctx, &item); err != nil {
			return err
		}
		seen[id] = true
	}
	return nil
}

func applyPatientStockOut(ctx context.Context, user *models.User, clinicID, medicationID int64, quantity float64, patient *models.Patient) error {
	med, err := resolveMedication(ctx, clinicID, medicationID)
	if err != nil {
		return err
	}
	qty := int(quantity)
	if qty <= 0 && quantity > 0 {
		qty = 1
	}
	if qty <= 0 {
		return nil
	}
	nextStock := med.Stock - qty
	if nextStock < 0 {
		nextStock = 0
	}
	notes := fmt.Sprintf("Pasien : %s (%s)", patient.Name, patient.MR)
	logEntry := models.MedicationStockLog{
		ClinicID:     clinicID,
		MedicationID: med.ID,
		Type:         models.StockTypeOut,
		Reason:       models.StockReasonPatient,
		Quantity:     qty,
		StockBefore:  med.Stock,
		Notes:        &notes,
		CreatedBy:    &user.ID,
	}
	if err := model.Create(ctx, &logEntry); err != nil {
		return err
	}
	return model.Update(ctx, med, db.Values{"stock": nextStock})
}

func DeleteInvoice(ctx context.Context, user *models.User, invoice *models.Invoice) error {
	if user.CurrentClinicID == nil {
		return fmt.Errorf("user has no current clinic")
	}
	clinicID := *user.CurrentClinicID
	if invoice.ClinicID != clinicID {
		return fmt.Errorf("invoice does not belong to clinic")
	}

	return db.Transaction(ctx, func(ctx context.Context) error {
		items, err := model.Query[models.InvoiceItem]().
			Where("invoice_id", "=", invoice.ID).
			Get(ctx)
		if err != nil {
			return err
		}
		for _, item := range items {
			if item.ItemType != models.InvoiceItemMedication || item.ItemID == nil {
				continue
			}
			med, err := model.Find[models.Medication](ctx, *item.ItemID)
			if err != nil || med.ClinicID != clinicID {
				continue
			}
			qty := int(item.Quantity)
			if qty <= 0 && item.Quantity > 0 {
				qty = 1
			}
			if qty <= 0 {
				continue
			}
			notes := fmt.Sprintf("Pembatalan %s", invoice.InvoiceNumber)
			logEntry := models.MedicationStockLog{
				ClinicID:     clinicID,
				MedicationID: med.ID,
				Type:         models.StockTypeIn,
				Reason:       models.StockReasonAdjustment,
				Quantity:     qty,
				StockBefore:  med.Stock,
				Notes:        &notes,
				CreatedBy:    &user.ID,
			}
			if err := model.Create(ctx, &logEntry); err != nil {
				return err
			}
			if err := model.Update(ctx, &med, db.Values{"stock": med.Stock + qty}); err != nil {
				return err
			}
		}

		if invoice.VisitID != nil {
			if _, err := db.Table("visits").
				Where("id", "=", *invoice.VisitID).
				Where("clinic_id", "=", clinicID).
				Update(ctx, db.Values{"status": models.VisitStatusBilling}); err != nil {
				return err
			}
			if _, err := db.Table("medical_records").
				Where("visit_id", "=", *invoice.VisitID).
				Where("clinic_id", "=", clinicID).
				Update(ctx, db.Values{"locked": false}); err != nil {
				return err
			}
		}

		if err := model.Delete(ctx, invoice); err != nil {
			return fmt.Errorf("delete invoice: %w", err)
		}
		return nil
	})
}

func NextInvoiceNumber(ctx context.Context, clinicID int64) (string, error) {
	type row struct {
		Number string `db:"invoice_number"`
	}
	rows, err := db.Select[row](ctx, "SELECT invoice_number FROM invoices WHERE clinic_id = ?", clinicID)
	if err != nil {
		return "", fmt.Errorf("list invoice numbers: %w", err)
	}
	maxSeq := 0
	for _, item := range rows {
		if seq := trailingSequence(item.Number); seq > maxSeq {
			maxSeq = seq
		}
	}
	return fmt.Sprintf("INV%d%06d", clinicID, maxSeq+1), nil
}
