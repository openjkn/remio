package commands

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"strings"
	"time"

	"go.laravel.com/console"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

func firstEnv(names ...string) string {
	for _, name := range names {
		if value := strings.TrimSpace(os.Getenv(name)); value != "" {
			return value
		}
	}
	return ""
}

func existingLegacyIDs(ctx context.Context, table string) (map[int64]int64, error) {
	type row struct {
		ID       int64 `db:"id"`
		LegacyID int64 `db:"legacy_id"`
	}
	rows, err := db.Select[row](ctx, "SELECT id, legacy_id FROM "+table+" WHERE legacy_id IS NOT NULL")
	if err != nil {
		return nil, fmt.Errorf("preload %s legacy ids: %w", table, err)
	}
	result := make(map[int64]int64, len(rows))
	for _, item := range rows {
		result[item.LegacyID] = item.ID
	}
	return result, nil
}

func importSpecialists(ctx context.Context, src *sql.DB, c *console.Console) (map[int64]int64, error) {
	existing, err := existingLegacyIDs(ctx, "specialists")
	if err != nil {
		return nil, err
	}
	rows, err := src.QueryContext(ctx, "SELECT spesialis_id, nama FROM spesialis ORDER BY spesialis_id ASC")
	if err != nil {
		return nil, fmt.Errorf("query specialists: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var legacyID int64
		var name sql.NullString
		if err := rows.Scan(&legacyID, &name); err != nil {
			return nil, err
		}
		if _, ok := existing[legacyID]; ok {
			continue
		}
		trimmed := strings.TrimSpace(name.String)
		if trimmed == "" {
			continue
		}
		specialist := models.Specialist{Name: trimmed, LegacyID: &legacyID}
		if err := model.Create(ctx, &specialist); err != nil {
			return nil, fmt.Errorf("create specialist %d: %w", legacyID, err)
		}
		existing[legacyID] = specialist.ID
		imported++
	}
	c.Line(fmt.Sprintf("Specialists: %d baru diimpor (total terpetakan: %d)", imported, len(existing)))
	return existing, rows.Err()
}

func importDiagnoses(ctx context.Context, src *sql.DB, c *console.Console) error {
	type codeRow struct {
		Code string `db:"code"`
	}
	codeRows, err := db.Select[codeRow](ctx, "SELECT code FROM diagnoses")
	if err != nil {
		return err
	}
	existing := make(map[string]bool, len(codeRows))
	for _, row := range codeRows {
		existing[row.Code] = true
	}

	rows, err := src.QueryContext(ctx, "SELECT kode, kode_root, nama FROM diagnosis WHERE kode IS NOT NULL AND kode <> ''")
	if err != nil {
		return fmt.Errorf("query diagnoses: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var code, rootCode, name sql.NullString
		if err := rows.Scan(&code, &rootCode, &name); err != nil {
			return err
		}
		trimmedCode := strings.TrimSpace(code.String)
		if trimmedCode == "" || existing[trimmedCode] {
			continue
		}
		diagnosis := models.Diagnosis{
			Code: trimmedCode,
			Name: strings.TrimSpace(name.String),
		}
		if root := strings.TrimSpace(rootCode.String); root != "" {
			diagnosis.RootCode = &root
		}
		if diagnosis.Name == "" {
			diagnosis.Name = trimmedCode
		}
		if err := model.Create(ctx, &diagnosis); err != nil {
			return fmt.Errorf("create diagnosis %s: %w", trimmedCode, err)
		}
		existing[trimmedCode] = true
		imported++
	}
	c.Line(fmt.Sprintf("Diagnoses: %d baru diimpor", imported))
	return rows.Err()
}

func importDrugCategories(ctx context.Context, src *sql.DB) (map[string]int64, error) {
	type categoryRow struct {
		ID   int64  `db:"id"`
		Name string `db:"name"`
	}
	categories, err := db.Select[categoryRow](ctx, "SELECT id, name FROM drug_categories")
	if err != nil {
		return nil, err
	}
	byName := make(map[string]int64, len(categories))
	for _, category := range categories {
		byName[strings.ToLower(strings.TrimSpace(category.Name))] = category.ID
	}

	addName := func(raw string) error {
		name := strings.TrimSpace(raw)
		key := strings.ToLower(name)
		if name == "" || byName[key] != 0 {
			return nil
		}
		category := models.DrugCategory{Name: name}
		if err := model.Create(ctx, &category); err != nil {
			return err
		}
		byName[key] = category.ID
		return nil
	}

	names := make(map[string]bool)
	rows, err := src.QueryContext(ctx, "SELECT nama FROM golongan_obat")
	if err == nil {
		for rows.Next() {
			var name sql.NullString
			if err := rows.Scan(&name); err != nil {
				rows.Close()
				return nil, err
			}
			if trimmed := strings.TrimSpace(name.String); trimmed != "" {
				names[trimmed] = true
			}
		}
		if err := rows.Err(); err != nil {
			rows.Close()
			return nil, err
		}
		rows.Close()
	}
	rows, err = src.QueryContext(ctx, "SELECT DISTINCT golongan FROM obat WHERE golongan IS NOT NULL AND golongan <> ''")
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var name sql.NullString
		if err := rows.Scan(&name); err != nil {
			rows.Close()
			return nil, err
		}
		if trimmed := strings.TrimSpace(name.String); trimmed != "" {
			names[trimmed] = true
		}
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return nil, err
	}
	rows.Close()

	for name := range names {
		if err := addName(name); err != nil {
			return nil, fmt.Errorf("create drug category %q: %w", name, err)
		}
	}
	return byName, nil
}

func importMedications(ctx context.Context, src *sql.DB, clinicMap map[int64]int64, c *console.Console) (map[int64]int64, map[int64]int64, error) {
	type medRef struct {
		ID       int64 `db:"id"`
		LegacyID int64 `db:"legacy_id"`
		ClinicID int64 `db:"clinic_id"`
	}
	refs, err := db.Select[medRef](ctx, "SELECT id, legacy_id, clinic_id FROM medications WHERE legacy_id IS NOT NULL")
	if err != nil {
		return nil, nil, err
	}
	medicationMap := make(map[int64]int64, len(refs))
	clinicByMed := make(map[int64]int64, len(refs))
	for _, ref := range refs {
		medicationMap[ref.LegacyID] = ref.ID
		clinicByMed[ref.ID] = ref.ClinicID
	}

	categories, err := importDrugCategories(ctx, src)
	if err != nil {
		return nil, nil, err
	}

	rows, err := src.QueryContext(ctx, `
		SELECT obat_id, klinik_id, nama_merk, pabrikan, spesifikasi, nama_generik, golongan,
		       dosis, kemasan,
		       DATE_FORMAT(tanggal_beli, '%Y-%m-%d'),
		       DATE_FORMAT(tanggal_kadaluarsa, '%Y-%m-%d'),
		       harga_beli, harga_jual, stok
		FROM obat
		ORDER BY obat_id ASC
	`)
	if err != nil {
		return nil, nil, fmt.Errorf("query medications: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID, legacyClinicID                         int64
			brand, manufacturer, specification, generic, cat sql.NullString
			dosage, packaging                                sql.NullFloat64
			purchasedAt, expiresAt                           sql.NullString
			buyPrice, sellPrice, stock                       sql.NullInt64
		)
		if err := rows.Scan(&legacyID, &legacyClinicID, &brand, &manufacturer, &specification, &generic, &cat, &dosage, &packaging, &purchasedAt, &expiresAt, &buyPrice, &sellPrice, &stock); err != nil {
			return nil, nil, err
		}
		if _, ok := medicationMap[legacyID]; ok {
			continue
		}
		clinicID, ok := clinicMap[legacyClinicID]
		if !ok {
			continue
		}
		brandName := strings.TrimSpace(brand.String)
		if brandName == "" {
			brandName = fmt.Sprintf("Obat #%d", legacyID)
		}
		med := models.Medication{
			ClinicID:      clinicID,
			BrandName:     brandName,
			GenericName:   legacyString(generic),
			Manufacturer:  legacyString(manufacturer),
			Specification: legacyString(specification),
			Dosage:        dosage.Float64,
			Packaging:     packaging.Float64,
			BuyPrice:      buyPrice.Int64,
			SellPrice:     sellPrice.Int64,
			Stock:         int(stock.Int64),
			PurchasedAt:   parseLegacyDate(purchasedAt.String),
			ExpiresAt:     parseLegacyDate(expiresAt.String),
			LegacyID:      &legacyID,
		}
		if categoryID, ok := categories[strings.ToLower(strings.TrimSpace(cat.String))]; ok && categoryID > 0 {
			med.CategoryID = &categoryID
		}
		if err := model.Create(ctx, &med); err != nil {
			return nil, nil, fmt.Errorf("create medication %d: %w", legacyID, err)
		}
		medicationMap[legacyID] = med.ID
		clinicByMed[med.ID] = clinicID
		imported++
	}
	if err := rows.Err(); err != nil {
		return nil, nil, err
	}

	stockExisting, err := existingLegacyIDs(ctx, "medication_stock_logs")
	if err != nil {
		return nil, nil, err
	}
	stockRows, err := src.QueryContext(ctx, `
		SELECT stok_id, obat_id, DATE_FORMAT(tanggal_stok, '%Y-%m-%d %H:%i:%s'),
		       tipe, jenis, keterangan, jumlah, stok_sebelum
		FROM stok_obat
		ORDER BY stok_id ASC
	`)
	if err != nil {
		return nil, nil, fmt.Errorf("query medication stock logs: %w", err)
	}
	defer stockRows.Close()

	importedLogs := 0
	for stockRows.Next() {
		var (
			legacyID, legacyMedID              int64
			createdAt, kind, changeType, notes sql.NullString
			quantity, stockBefore              sql.NullInt64
		)
		if err := stockRows.Scan(&legacyID, &legacyMedID, &createdAt, &kind, &changeType, &notes, &quantity, &stockBefore); err != nil {
			return nil, nil, err
		}
		if _, ok := stockExisting[legacyID]; ok {
			continue
		}
		medID, ok := medicationMap[legacyMedID]
		if !ok {
			continue
		}
		clinicID, ok := clinicByMed[medID]
		if !ok {
			continue
		}
		logType := models.StockTypeIn
		if strings.EqualFold(strings.TrimSpace(kind.String), "kurang") {
			logType = models.StockTypeOut
		}
		reason := models.StockReasonAdd
		switch strings.ToLower(strings.TrimSpace(changeType.String)) {
		case "penyesuaian":
			reason = models.StockReasonAdjustment
		case "pasien":
			reason = models.StockReasonPatient
		}
		entry := models.MedicationStockLog{
			ClinicID:     clinicID,
			MedicationID: medID,
			Type:         logType,
			Reason:       reason,
			Quantity:     int(quantity.Int64),
			StockBefore:  int(stockBefore.Int64),
			Notes:        legacyString(notes),
			LegacyID:     &legacyID,
		}
		if created := parseLegacyTime(createdAt.String); created != nil {
			entry.CreatedAt = *created
			entry.UpdatedAt = *created
		}
		if err := model.Create(ctx, &entry); err != nil {
			return nil, nil, fmt.Errorf("create stock log %d: %w", legacyID, err)
		}
		stockExisting[legacyID] = entry.ID
		importedLogs++
	}
	if err := stockRows.Err(); err != nil {
		return nil, nil, err
	}

	c.Line(fmt.Sprintf("Medications: %d baru diimpor; stock logs: %d baru diimpor", imported, importedLogs))
	return medicationMap, clinicByMed, nil
}

func importProcedures(ctx context.Context, src *sql.DB, clinicMap map[int64]int64, c *console.Console) (map[int64]int64, error) {
	existing, err := existingLegacyIDs(ctx, "procedures")
	if err != nil {
		return nil, err
	}
	rows, err := src.QueryContext(ctx, `
		SELECT tindakan_id, klinik_id, nama_tindakan, tarif_dokter, tarif_asisten, biaya_wajib
		FROM tindakan
		ORDER BY tindakan_id ASC
	`)
	if err != nil {
		return nil, fmt.Errorf("query procedures: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID, legacyClinicID           int64
			name                               sql.NullString
			doctorFee, assistantFee, mandatory sql.NullInt64
		)
		if err := rows.Scan(&legacyID, &legacyClinicID, &name, &doctorFee, &assistantFee, &mandatory); err != nil {
			return nil, err
		}
		if _, ok := existing[legacyID]; ok {
			continue
		}
		clinicID, ok := clinicMap[legacyClinicID]
		if !ok {
			continue
		}
		procName := strings.TrimSpace(name.String)
		if procName == "" {
			procName = fmt.Sprintf("Tindakan #%d", legacyID)
		}
		proc := models.Procedure{
			ClinicID:     clinicID,
			Name:         procName,
			DoctorFee:    doctorFee.Int64,
			AssistantFee: assistantFee.Int64,
			IsMandatory:  mandatory.Int64 != 0,
			LegacyID:     &legacyID,
		}
		if err := model.Create(ctx, &proc); err != nil {
			return nil, fmt.Errorf("create procedure %d: %w", legacyID, err)
		}
		existing[legacyID] = proc.ID
		imported++
	}
	c.Line(fmt.Sprintf("Procedures: %d baru diimpor (total terpetakan: %d)", imported, len(existing)))
	return existing, rows.Err()
}

func importSoapTemplates(ctx context.Context, src *sql.DB, userMap, clinicMap map[int64]int64, c *console.Console) error {
	existing, err := existingLegacyIDs(ctx, "soap_templates")
	if err != nil {
		return err
	}
	type userClinic struct {
		ID              int64  `db:"id"`
		CurrentClinicID *int64 `db:"current_clinic_id"`
	}
	userRows, err := db.Select[userClinic](ctx, "SELECT id, current_clinic_id FROM users")
	if err != nil {
		return err
	}
	clinicByUser := make(map[int64]int64, len(userRows))
	for _, row := range userRows {
		if row.CurrentClinicID != nil {
			clinicByUser[row.ID] = *row.CurrentClinicID
		}
	}
	var fallbackClinic int64
	if first, err := model.Query[models.Clinic]().OrderBy("id").First(ctx); err == nil {
		fallbackClinic = first.ID
	}

	rows, err := src.QueryContext(ctx, `
		SELECT id, nama_template, subject, object, assesment, plan, user,
		       DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s')
		FROM template_soap
		ORDER BY id ASC
	`)
	if err != nil {
		return fmt.Errorf("query soap templates: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID                      int64
			name, subject, object, assess sql.NullString
			plan                          sql.NullString
			legacyUserID                  sql.NullInt64
			createdAt                     sql.NullString
		)
		if err := rows.Scan(&legacyID, &name, &subject, &object, &assess, &plan, &legacyUserID, &createdAt); err != nil {
			return err
		}
		if _, ok := existing[legacyID]; ok {
			continue
		}
		var userID *int64
		clinicID := fallbackClinic
		if legacyUserID.Valid {
			if mapped, ok := userMap[legacyUserID.Int64]; ok {
				userID = &mapped
				if cid, ok := clinicByUser[mapped]; ok && cid > 0 {
					clinicID = cid
				}
			}
		}
		tpl := models.SoapTemplate{
			ClinicID:   clinicID,
			UserID:     userID,
			Name:       strings.TrimSpace(name.String),
			Subjective: legacyString(subject),
			Objective:  legacyString(object),
			Assessment: legacyString(assess),
			Plan:       legacyString(plan),
			LegacyID:   &legacyID,
		}
		if tpl.Name == "" {
			tpl.Name = fmt.Sprintf("Template #%d", legacyID)
		}
		if t := parseLegacyTime(createdAt.String); t != nil {
			tpl.CreatedAt = *t
			tpl.UpdatedAt = *t
		}
		if err := model.Create(ctx, &tpl); err != nil {
			return fmt.Errorf("create soap template %d: %w", legacyID, err)
		}
		existing[legacyID] = tpl.ID
		imported++
	}
	c.Line(fmt.Sprintf("SOAP templates: %d baru diimpor", imported))
	return rows.Err()
}

func legacyString(value sql.NullString) *string {
	trimmed := strings.TrimSpace(value.String)
	if !value.Valid || trimmed == "" {
		return nil
	}
	return &trimmed
}

func parseLegacyDate(value string) *time.Time {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" || strings.HasPrefix(trimmed, "0000-00-00") {
		return nil
	}
	t, err := time.Parse("2006-01-02", trimmed[:min(len(trimmed), 10)])
	if err != nil {
		return nil
	}
	return &t
}

func parseLegacyTime(value string) *time.Time {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" || strings.HasPrefix(trimmed, "0000-00-00") {
		return nil
	}
	for _, layout := range []string{
		"2006-01-02 15:04:05",
		"2006-01-02T15:04:05Z07:00",
		"2006-01-02",
	} {
		if t, err := time.Parse(layout, trimmed); err == nil {
			return &t
		}
	}
	return nil
}
