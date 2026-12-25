package commands

import (
	"context"
	"database/sql"
	"fmt"
	"mime"
	"os"
	"path/filepath"
	"strings"
	"time"

	"go.laravel.com/console"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/storage"

	"app/models"
)

type visitRef struct {
	ID        int64
	ClinicID  int64
	PatientID int64
}

type recordRef struct {
	ID        int64
	ClinicID  int64
	PatientID int64
}

func importPatients(ctx context.Context, src *sql.DB, clinicMap map[int64]int64, c *console.Console) (map[string]int64, map[int64]int64, error) {
	type existingPatient struct {
		ID       int64   `db:"id"`
		ClinicID int64   `db:"clinic_id"`
		LegacyMR *string `db:"legacy_mr"`
	}
	existingRows, err := db.Select[existingPatient](ctx, "SELECT id, clinic_id, legacy_mr FROM patients WHERE legacy_mr IS NOT NULL")
	if err != nil {
		return nil, nil, err
	}
	patientMap := make(map[string]int64, len(existingRows))
	patientClinic := make(map[int64]int64, len(existingRows))
	for _, row := range existingRows {
		if row.LegacyMR == nil {
			continue
		}
		patientMap[*row.LegacyMR] = row.ID
		patientClinic[row.ID] = row.ClinicID
	}

	rows, err := src.QueryContext(ctx, `
		SELECT mr, klinik_id, nama, no_nik, DATE_FORMAT(tanggal_lahir, '%Y-%m-%d'), jk,
		       email, alamat, no_telp, pekerjaan, penanggung_jawab, foto, alergi,
		       DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s'),
		       DATE_FORMAT(modified, '%Y-%m-%d %H:%i:%s')
		FROM pasien
		ORDER BY mr ASC
	`)
	if err != nil {
		return nil, nil, fmt.Errorf("query patients: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			mr                                            sql.NullString
			legacyClinicID                                sql.NullInt64
			name, nik, birthDate, gender, email, address  sql.NullString
			phone, occupation, guardian, photo, allergies sql.NullString
			createdAt, modifiedAt                         sql.NullString
		)
		if err := rows.Scan(&mr, &legacyClinicID, &name, &nik, &birthDate, &gender, &email, &address, &phone, &occupation, &guardian, &photo, &allergies, &createdAt, &modifiedAt); err != nil {
			return nil, nil, err
		}
		legacyMR := strings.TrimSpace(mr.String)
		if legacyMR == "" {
			continue
		}
		if _, ok := patientMap[legacyMR]; ok {
			continue
		}
		clinicID, ok := clinicMap[legacyClinicID.Int64]
		if !ok {
			continue
		}
		patientName := strings.TrimSpace(name.String)
		if patientName == "" {
			patientName = legacyMR
		}
		patient := models.Patient{
			ClinicID:     clinicID,
			MR:           legacyMR,
			Name:         patientName,
			NIK:          legacyString(nik),
			BirthDate:    parseLegacyDate(birthDate.String),
			Gender:       legacyString(gender),
			Email:        legacyString(email),
			Address:      legacyString(address),
			Phone:        legacyString(phone),
			Occupation:   legacyString(occupation),
			GuardianName: legacyString(guardian),
			Allergies:    legacyString(allergies),
			PhotoPath:    legacyString(photo),
			LegacyMR:     &legacyMR,
		}
		if created := parseLegacyTime(createdAt.String); created != nil {
			patient.CreatedAt = *created
			patient.UpdatedAt = *created
		}
		if updated := parseLegacyTime(modifiedAt.String); updated != nil {
			patient.UpdatedAt = *updated
		}
		if err := model.Create(ctx, &patient); err != nil {
			return nil, nil, fmt.Errorf("create patient %s: %w", legacyMR, err)
		}
		patientMap[legacyMR] = patient.ID
		patientClinic[patient.ID] = clinicID
		imported++
	}
	c.Line(fmt.Sprintf("Patients: %d baru diimpor (total terpetakan: %d)", imported, len(patientMap)))
	return patientMap, patientClinic, rows.Err()
}

func importVisits(ctx context.Context, src *sql.DB, clinicMap, userMap map[int64]int64, patientMap map[string]int64) (map[int64]visitRef, error) {
	type existingVisit struct {
		ID        int64 `db:"id"`
		LegacyID  int64 `db:"legacy_id"`
		ClinicID  int64 `db:"clinic_id"`
		PatientID int64 `db:"patient_id"`
	}
	existingRows, err := db.Select[existingVisit](ctx, "SELECT id, legacy_id, clinic_id, patient_id FROM visits WHERE legacy_id IS NOT NULL")
	if err != nil {
		return nil, err
	}
	visitMap := make(map[int64]visitRef, len(existingRows))
	for _, row := range existingRows {
		visitMap[row.LegacyID] = visitRef{ID: row.ID, ClinicID: row.ClinicID, PatientID: row.PatientID}
	}

	rows, err := src.QueryContext(ctx, `
		SELECT kunjungan_id, nomor_antrian, klinik_id, dokter_periksa, mr,
		       DATE_FORMAT(tanggal_periksa, '%Y-%m-%d'),
		       DATE_FORMAT(jam_masuk, '%Y-%m-%d %H:%i:%s'),
		       DATE_FORMAT(jam_selesai, '%Y-%m-%d %H:%i:%s'),
		       status, DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s'), user_id
		FROM kunjungan
		ORDER BY kunjungan_id ASC
	`)
	if err != nil {
		return nil, fmt.Errorf("query visits: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID, legacyClinicID            int64
			queueNumber, doctorID, userID       sql.NullInt64
			mr, visitDate, checkedIn, completed sql.NullString
			status, createdAt                   sql.NullString
		)
		if err := rows.Scan(&legacyID, &queueNumber, &legacyClinicID, &doctorID, &mr, &visitDate, &checkedIn, &completed, &status, &createdAt, &userID); err != nil {
			return nil, err
		}
		if _, ok := visitMap[legacyID]; ok {
			continue
		}
		clinicID, ok := clinicMap[legacyClinicID]
		if !ok {
			continue
		}
		patientID, ok := patientMap[strings.TrimSpace(mr.String)]
		if !ok {
			continue
		}
		visitDateParsed := parseLegacyDate(visitDate.String)
		if visitDateParsed == nil {
			now := time.Now()
			visitDateParsed = &now
		}
		visit := models.Visit{
			ClinicID:    clinicID,
			PatientID:   patientID,
			QueueNumber: int(queueNumber.Int64),
			VisitDate:   *visitDateParsed,
			CheckedInAt: parseLegacyTime(checkedIn.String),
			CompletedAt: parseLegacyTime(completed.String),
			Status:      mapLegacyVisitStatus(status.String),
			LegacyID:    &legacyID,
		}
		if doctorID.Valid {
			if mapped, ok := userMap[doctorID.Int64]; ok {
				visit.DoctorID = &mapped
			}
		}
		if userID.Valid {
			if mapped, ok := userMap[userID.Int64]; ok {
				visit.CreatedBy = &mapped
			}
		}
		visit.CreatedAt = legacyVisitCreatedAt(createdAt.String, visit)
		visit.UpdatedAt = visit.CreatedAt
		if err := model.Create(ctx, &visit); err != nil {
			return nil, fmt.Errorf("create visit %d: %w", legacyID, err)
		}
		visitMap[legacyID] = visitRef{ID: visit.ID, ClinicID: clinicID, PatientID: patientID}
		imported++
	}
	return visitMap, rows.Err()
}

func importMedicalRecords(ctx context.Context, src *sql.DB, userMap map[int64]int64, patientMap map[string]int64, patientClinic map[int64]int64, visitMap map[int64]visitRef, c *console.Console) (map[int64]recordRef, error) {
	type existingRecord struct {
		ID        int64 `db:"id"`
		LegacyID  int64 `db:"legacy_id"`
		ClinicID  int64 `db:"clinic_id"`
		PatientID int64 `db:"patient_id"`
	}
	existingRows, err := db.Select[existingRecord](ctx, "SELECT id, legacy_id, clinic_id, patient_id FROM medical_records WHERE legacy_id IS NOT NULL")
	if err != nil {
		return nil, err
	}
	recordMap := make(map[int64]recordRef, len(existingRows))
	for _, row := range existingRows {
		recordMap[row.LegacyID] = recordRef{ID: row.ID, ClinicID: row.ClinicID, PatientID: row.PatientID}
	}

	legacyDoctorSpecialty := make(map[int64]int64)
	if specRows, err := src.QueryContext(ctx, "SELECT user_id, spesialis FROM dokter"); err == nil {
		for specRows.Next() {
			var legacyUserID int64
			var specialistID sql.NullInt64
			if err := specRows.Scan(&legacyUserID, &specialistID); err == nil && specialistID.Valid {
				legacyDoctorSpecialty[legacyUserID] = specialistID.Int64
			}
		}
		specRows.Close()
	}

	decrypter := legacyDecrypterFromEnv()
	if decrypter.key == "" {
		c.Line("Peringatan: LEGACY_KUNCI_INGGRIS/LEGACY_KUNCI_SEREP tidak diisi; field terenkripsi diimpor apa adanya.")
	}

	rows, err := src.QueryContext(ctx, `
		SELECT rm_id, user_id, kunjungan_id, mr, tekanan_darah, nadi, respirasi_rate, suhu,
		       berat_badan, tinggi_badan, bmi, assesment, plan, keluhan_utama, anamnesis,
		       pemeriksaan_fisik, hasil_penunjang, deskripsi_tindakan, saran_pemeriksaan,
		       alergi_obat, DATE_FORMAT(spog_hpth, '%Y-%m-%d'),
		       DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s'),
		       DATE_FORMAT(modified, '%Y-%m-%d %H:%i:%s'),
		       locked, oklusi, torus_palatinus, torus_mandibularis, palatum,
		       supernumerary_teeth, diastema, gigi_anomali, lain_lain
		FROM rekam_medis
		ORDER BY rm_id ASC
	`)
	if err != nil {
		return nil, fmt.Errorf("query medical records: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID, legacyUserID, legacyVisitID              sql.NullInt64
			mr, bloodPressure                                  sql.NullString
			nadi, tinggi                                       sql.NullInt64
			rr, suhu, bb, bmi                                  sql.NullFloat64
			assessment, plan, complaint, anamnesis, physical   sql.NullString
			supporting, procedureNotes, advice, allergy        sql.NullString
			spogHpth, createdAt, modifiedAt                    sql.NullString
			locked                                             sql.NullInt64
			oklusi, torusPal, torusMan, palatum, supernumerary sql.NullString
			diastema, gigiAnomali, lainLain                    sql.NullString
		)
		if err := rows.Scan(
			&legacyID, &legacyUserID, &legacyVisitID, &mr, &bloodPressure, &nadi, &rr, &suhu,
			&bb, &tinggi, &bmi, &assessment, &plan, &complaint, &anamnesis,
			&physical, &supporting, &procedureNotes, &advice,
			&allergy, &spogHpth, &createdAt, &modifiedAt,
			&locked, &oklusi, &torusPal, &torusMan, &palatum,
			&supernumerary, &diastema, &gigiAnomali, &lainLain,
		); err != nil {
			return nil, err
		}
		legacyRmID := legacyID.Int64
		if _, ok := recordMap[legacyRmID]; ok {
			continue
		}

		var (
			clinicID  int64
			patientID int64
			visitID   *int64
		)
		if legacyVisitID.Valid {
			if ref, ok := visitMap[legacyVisitID.Int64]; ok {
				clinicID = ref.ClinicID
				patientID = ref.PatientID
				id := ref.ID
				visitID = &id
			}
		}
		if patientID == 0 {
			if mapped, ok := patientMap[strings.TrimSpace(mr.String)]; ok {
				patientID = mapped
				clinicID = patientClinic[patientID]
			}
		}
		if clinicID == 0 || patientID == 0 {
			continue
		}

		var doctorID *int64
		if legacyUserID.Valid {
			if mapped, ok := userMap[legacyUserID.Int64]; ok {
				doctorID = &mapped
			}
		}

		specialtyData := make(map[string]any)
		for key, value := range map[string]sql.NullString{
			"oklusi": oklusi, "torus_palatinus": torusPal, "torus_mandibularis": torusMan,
			"palatum": palatum, "supernumerary_teeth": supernumerary, "diastema": diastema,
			"gigi_anomali": gigiAnomali, "lain_lain": lainLain,
		} {
			if trimmed := strings.TrimSpace(value.String); trimmed != "" {
				specialtyData[key] = trimmed
			}
		}
		specialty := legacySpecialty(legacyDoctorSpecialty[legacyUserID.Int64])
		if len(specialtyData) > 0 {
			specialty = models.SpecialtyDental
		}
		if hpth := strings.TrimSpace(spogHpth.String); hpth != "" {
			specialty = models.SpecialtyObgyn
			specialtyData["hpth"] = hpth
		}
		var specialtyDataPtr map[string]any
		if len(specialtyData) > 0 {
			specialtyDataPtr = specialtyData
		}

		record := models.MedicalRecord{
			ClinicID:          clinicID,
			VisitID:           visitID,
			PatientID:         patientID,
			DoctorID:          doctorID,
			BloodPressure:     legacyString(bloodPressure),
			HeartRate:         legacyIntPtr(nadi),
			RespiratoryRate:   legacyFloatPtr(rr),
			Temperature:       legacyFloatPtr(suhu),
			WeightKg:          legacyFloatPtr(bb),
			HeightCm:          legacyIntPtr(tinggi),
			BMI:               legacyFloatPtr(bmi),
			ChiefComplaint:    decryptField(decrypter, complaint),
			Anamnesis:         decryptField(decrypter, anamnesis),
			PhysicalExam:      decryptField(decrypter, physical),
			SupportingResults: decryptField(decrypter, supporting),
			Assessment:        decryptField(decrypter, assessment),
			Plan:              decryptField(decrypter, plan),
			ProcedureNotes:    decryptField(decrypter, procedureNotes),
			FollowUpAdvice:    decryptField(decrypter, advice),
			DrugAllergies:     legacyString(allergy),
			SpecialtyType:     specialty,
			SpecialtyData:     specialtyDataPtr,
			Locked:            locked.Int64 != 0,
			LegacyID:          &legacyRmID,
		}
		if created := parseLegacyTime(createdAt.String); created != nil {
			record.CreatedAt = *created
			record.UpdatedAt = *created
		}
		if modified := parseLegacyTime(modifiedAt.String); modified != nil {
			record.UpdatedAt = *modified
		}
		if err := model.Create(ctx, &record); err != nil {
			return nil, fmt.Errorf("create medical record %d: %w", legacyRmID, err)
		}
		recordMap[legacyRmID] = recordRef{ID: record.ID, ClinicID: clinicID, PatientID: patientID}
		imported++
	}
	c.Line(fmt.Sprintf("Medical records: %d baru diimpor (total terpetakan: %d)", imported, len(recordMap)))
	return recordMap, rows.Err()
}

func importMedicalRecordChildren(ctx context.Context, src *sql.DB, recordMap map[int64]recordRef, medicationMap, procedureMap map[int64]int64, c *console.Console) error {
	if err := importDiagnosisTable(ctx, src, "rm_diagnosis", models.DiagnosisTypePrimary, recordMap); err != nil {
		return err
	}
	if err := importDiagnosisTable(ctx, src, "rm_diagnosis_banding", models.DiagnosisTypeDifferential, recordMap); err != nil {
		return err
	}

	procedureExisting, err := existingLegacyIDs(ctx, "medical_record_procedures")
	if err != nil {
		return err
	}
	rows, err := src.QueryContext(ctx, "SELECT id, rm_id, tindakan_id, nama_tindakan FROM rm_tindakan ORDER BY id ASC")
	if err != nil {
		return fmt.Errorf("query rm_tindakan: %w", err)
	}
	importedProcedures := 0
	for rows.Next() {
		var (
			id, legacyRmID int64
			legacyProcID   sql.NullInt64
			name           sql.NullString
		)
		if err := rows.Scan(&id, &legacyRmID, &legacyProcID, &name); err != nil {
			rows.Close()
			return err
		}
		if _, ok := procedureExisting[id]; ok {
			continue
		}
		record, ok := recordMap[legacyRmID]
		if !ok {
			continue
		}
		var procedureID *int64
		procName := strings.TrimSpace(name.String)
		if legacyProcID.Valid {
			if mapped, ok := procedureMap[legacyProcID.Int64]; ok {
				procedureID = &mapped
			}
		}
		if procName == "" && procedureID != nil {
			if proc, err := model.Find[models.Procedure](ctx, *procedureID); err == nil {
				procName = proc.Name
			}
		}
		if procName == "" {
			continue
		}
		item := models.MedicalRecordProcedure{
			MedicalRecordID: record.ID,
			ProcedureID:     procedureID,
			Name:            procName,
			LegacyID:        &id,
		}
		if err := model.Create(ctx, &item); err != nil {
			rows.Close()
			return fmt.Errorf("create record procedure %d: %w", id, err)
		}
		procedureExisting[id] = item.ID
		importedProcedures++
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	medExisting, err := existingLegacyIDs(ctx, "medical_record_medications")
	if err != nil {
		return err
	}
	rows, err = src.QueryContext(ctx, "SELECT id, rm_id, obat_id, nama_obat, jumlah, signa FROM rm_obat ORDER BY id ASC")
	if err != nil {
		return fmt.Errorf("query rm_obat: %w", err)
	}
	importedMeds := 0
	for rows.Next() {
		var (
			id, legacyRmID int64
			legacyMedID    sql.NullInt64
			name           sql.NullString
			quantity       sql.NullFloat64
			signa          sql.NullString
		)
		if err := rows.Scan(&id, &legacyRmID, &legacyMedID, &name, &quantity, &signa); err != nil {
			rows.Close()
			return err
		}
		if _, ok := medExisting[id]; ok {
			continue
		}
		record, ok := recordMap[legacyRmID]
		if !ok {
			continue
		}
		var medicationID *int64
		if legacyMedID.Valid {
			if mapped, ok := medicationMap[legacyMedID.Int64]; ok {
				medicationID = &mapped
			}
		}
		itemName := strings.TrimSpace(name.String)
		item := models.MedicalRecordMedication{
			MedicalRecordID: record.ID,
			MedicationID:    medicationID,
			Name:            itemName,
			Quantity:        quantity.Float64,
			Signa:           legacyString(signa),
			LegacyID:        &id,
		}
		if err := model.Create(ctx, &item); err != nil {
			rows.Close()
			return fmt.Errorf("create record medication %d: %w", id, err)
		}
		medExisting[id] = item.ID
		importedMeds++
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	compoundExisting, err := existingLegacyIDs(ctx, "medical_record_compounds")
	if err != nil {
		return err
	}
	rows, err = src.QueryContext(ctx, "SELECT racik_id, rm_id, jumlah, signa FROM rm_obat_racik ORDER BY racik_id ASC")
	if err != nil {
		return fmt.Errorf("query rm_obat_racik: %w", err)
	}
	compoundMap := make(map[int64]int64)
	for rows.Next() {
		var (
			legacyID, legacyRmID int64
			amount               sql.NullInt64
			signa                sql.NullString
		)
		if err := rows.Scan(&legacyID, &legacyRmID, &amount, &signa); err != nil {
			rows.Close()
			return err
		}
		if existingID, ok := compoundExisting[legacyID]; ok {
			compoundMap[legacyID] = existingID
			continue
		}
		record, ok := recordMap[legacyRmID]
		if !ok {
			continue
		}
		compound := models.MedicalRecordCompound{
			MedicalRecordID: record.ID,
			Signa:           legacyString(signa),
			LegacyID:        &legacyID,
		}
		if amount.Valid {
			value := int(amount.Int64)
			compound.MFPulv = &value
		}
		if err := model.Create(ctx, &compound); err != nil {
			rows.Close()
			return fmt.Errorf("create record compound %d: %w", legacyID, err)
		}
		compoundExisting[legacyID] = compound.ID
		compoundMap[legacyID] = compound.ID
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	itemExisting, err := existingLegacyIDs(ctx, "medical_record_compound_items")
	if err != nil {
		return err
	}
	rows, err = src.QueryContext(ctx, "SELECT id, racik_id, obat_id, nama_obat, jumlah FROM rm_obat_racik_komponen ORDER BY id ASC")
	if err != nil {
		return fmt.Errorf("query rm_obat_racik_komponen: %w", err)
	}
	importedItems := 0
	for rows.Next() {
		var (
			id, legacyRacikID int64
			legacyMedID       sql.NullInt64
			name              sql.NullString
			quantity          sql.NullFloat64
		)
		if err := rows.Scan(&id, &legacyRacikID, &legacyMedID, &name, &quantity); err != nil {
			rows.Close()
			return err
		}
		if _, ok := itemExisting[id]; ok {
			continue
		}
		compoundID, ok := compoundMap[legacyRacikID]
		if !ok {
			continue
		}
		var medicationID *int64
		if legacyMedID.Valid {
			if mapped, ok := medicationMap[legacyMedID.Int64]; ok {
				medicationID = &mapped
			}
		}
		itemName := strings.TrimSpace(name.String)
		item := models.MedicalRecordCompoundItem{
			CompoundID:   compoundID,
			MedicationID: medicationID,
			Name:         itemName,
			Quantity:     quantity.Float64,
			LegacyID:     &id,
		}
		if err := model.Create(ctx, &item); err != nil {
			rows.Close()
			return fmt.Errorf("create compound item %d: %w", id, err)
		}
		itemExisting[id] = item.ID
		importedItems++
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	childExisting, err := existingLegacyIDs(ctx, "medical_record_child_medications")
	if err != nil {
		return err
	}
	rows, err = src.QueryContext(ctx, "SELECT id, rm_id, obat_id, nama_obat, dosis, kemasan, jumlah FROM rm_obat_anak ORDER BY id ASC")
	if err != nil {
		return fmt.Errorf("query rm_obat_anak: %w", err)
	}
	importedChild := 0
	for rows.Next() {
		var (
			id, legacyRmID int64
			legacyMedID    sql.NullInt64
			name           sql.NullString
			dosage         sql.NullFloat64
			packaging      sql.NullFloat64
			quantity       sql.NullInt64
		)
		if err := rows.Scan(&id, &legacyRmID, &legacyMedID, &name, &dosage, &packaging, &quantity); err != nil {
			rows.Close()
			return err
		}
		if _, ok := childExisting[id]; ok {
			continue
		}
		record, ok := recordMap[legacyRmID]
		if !ok {
			continue
		}
		var medicationID *int64
		if legacyMedID.Valid {
			if mapped, ok := medicationMap[legacyMedID.Int64]; ok {
				medicationID = &mapped
			}
		}
		itemName := strings.TrimSpace(name.String)
		item := models.MedicalRecordChildMedication{
			MedicalRecordID: record.ID,
			MedicationID:    medicationID,
			Name:            itemName,
			Dosage:          dosage.Float64,
			Packaging:       packaging.Float64,
			Quantity:        int(quantity.Int64),
			LegacyID:        &id,
		}
		if err := model.Create(ctx, &item); err != nil {
			rows.Close()
			return fmt.Errorf("create child medication %d: %w", id, err)
		}
		childExisting[id] = item.ID
		importedChild++
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	attachmentExisting, err := existingLegacyIDs(ctx, "medical_record_attachments")
	if err != nil {
		return err
	}
	rows, err = src.QueryContext(ctx, "SELECT id, rm_id, path FROM rm_penunjang ORDER BY id ASC")
	if err != nil {
		return fmt.Errorf("query rm_penunjang: %w", err)
	}
	importedAttachments := 0
	for rows.Next() {
		var (
			id, legacyRmID int64
			legacyPath     sql.NullString
		)
		if err := rows.Scan(&id, &legacyRmID, &legacyPath); err != nil {
			rows.Close()
			return err
		}
		if _, ok := attachmentExisting[id]; ok {
			continue
		}
		record, ok := recordMap[legacyRmID]
		if !ok {
			continue
		}
		legacyFile := strings.TrimSpace(legacyPath.String)
		if legacyFile == "" {
			continue
		}
		storedPath, size, mimeType := copyLegacyAttachment(ctx, legacyFile)
		base := filepath.Base(legacyFile)
		attachment := models.MedicalRecordAttachment{
			MedicalRecordID: record.ID,
			ClinicID:        record.ClinicID,
			Path:            storedPath,
			OriginalName:    &base,
			Mime:            mimeType,
			Size:            size,
			LegacyID:        &id,
		}
		if err := model.Create(ctx, &attachment); err != nil {
			rows.Close()
			return fmt.Errorf("create attachment %d: %w", id, err)
		}
		attachmentExisting[id] = attachment.ID
		importedAttachments++
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	c.Line(fmt.Sprintf(
		"Record children: procedures=%d, medications=%d, compounds=%d, compound items=%d, child meds=%d, attachments=%d",
		importedProcedures, importedMeds, len(compoundMap), importedItems, importedChild, importedAttachments,
	))
	return nil
}

func importDiagnosisTable(ctx context.Context, src *sql.DB, table, diagnosisType string, recordMap map[int64]recordRef) error {
	existing, err := existingLegacyIDs(ctx, "medical_record_diagnoses")
	if err != nil {
		return err
	}
	rows, err := src.QueryContext(ctx, "SELECT id, rm_id, kode, nama_diagnosis FROM "+table+" ORDER BY id ASC")
	if err != nil {
		return fmt.Errorf("query %s: %w", table, err)
	}
	defer rows.Close()

	for rows.Next() {
		var (
			id, legacyRmID int64
			code, name     sql.NullString
		)
		if err := rows.Scan(&id, &legacyRmID, &code, &name); err != nil {
			return err
		}
		encodedID := id * 2
		if diagnosisType == models.DiagnosisTypeDifferential {
			encodedID++
		}
		if _, ok := existing[encodedID]; ok {
			continue
		}
		record, ok := recordMap[legacyRmID]
		if !ok {
			continue
		}
		trimmedName := strings.TrimSpace(name.String)
		if trimmedName == "" {
			continue
		}
		item := models.MedicalRecordDiagnosis{
			MedicalRecordID: record.ID,
			Code:            legacyString(code),
			Name:            trimmedName,
			Type:            diagnosisType,
			LegacyID:        &encodedID,
		}
		if err := model.Create(ctx, &item); err != nil {
			return fmt.Errorf("create diagnosis %d: %w", id, err)
		}
		existing[encodedID] = item.ID
	}
	return rows.Err()
}

func importInvoices(ctx context.Context, src *sql.DB, patientMap map[string]int64, patientClinic, medicationMap, procedureMap map[int64]int64, visitMap map[int64]visitRef, c *console.Console) error {
	type existingInvoice struct {
		ID       int64  `db:"id"`
		LegacyNo string `db:"legacy_no_invoice"`
	}
	existingRows, err := db.Select[existingInvoice](ctx, "SELECT id, legacy_no_invoice FROM invoices WHERE legacy_no_invoice IS NOT NULL")
	if err != nil {
		return err
	}
	invoiceMap := make(map[string]int64, len(existingRows))
	for _, row := range existingRows {
		invoiceMap[row.LegacyNo] = row.ID
	}
	usedVisitInvoice := make(map[int64]bool)
	if visitRows, err := db.Select[struct {
		VisitID int64 `db:"visit_id"`
	}](ctx, "SELECT visit_id FROM invoices WHERE visit_id IS NOT NULL"); err == nil {
		for _, row := range visitRows {
			usedVisitInvoice[row.VisitID] = true
		}
	}

	rows, err := src.QueryContext(ctx, `
		SELECT no_invoice, kunjungan_id, mr,
		       DATE_FORMAT(tanggal_bayar, '%Y-%m-%d %H:%i:%s'),
		       subtotal, diskon, total, kembali, bayar,
		       DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s')
		FROM bayar
		ORDER BY no_invoice ASC
	`)
	if err != nil {
		return fmt.Errorf("query invoices: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			noInvoice                               sql.NullString
			legacyVisitID                           sql.NullInt64
			mr                                      sql.NullString
			paidAt, created                         sql.NullString
			subtotal, discount, total, change, paid sql.NullInt64
		)
		if err := rows.Scan(&noInvoice, &legacyVisitID, &mr, &paidAt, &subtotal, &discount, &total, &change, &paid, &created); err != nil {
			return err
		}
		invoiceNumber := strings.TrimSpace(noInvoice.String)
		if invoiceNumber == "" {
			continue
		}
		if _, ok := invoiceMap[invoiceNumber]; ok {
			continue
		}

		var (
			patientID int64
			clinicID  int64
			visitID   *int64
		)
		if legacyVisitID.Valid {
			if ref, ok := visitMap[legacyVisitID.Int64]; ok {
				clinicID = ref.ClinicID
				patientID = ref.PatientID
				if !usedVisitInvoice[ref.ID] {
					id := ref.ID
					visitID = &id
				}
			}
		}
		if patientID == 0 {
			if mapped, ok := patientMap[strings.TrimSpace(mr.String)]; ok {
				patientID = mapped
				clinicID = patientClinic[patientID]
			}
		}
		if clinicID == 0 || patientID == 0 {
			continue
		}
		if exists, _ := model.Query[models.Invoice]().
			Where("clinic_id", "=", clinicID).
			Where("invoice_number", "=", invoiceNumber).
			Exists(ctx); exists {
			continue
		}

		paidTime := parseLegacyTime(paidAt.String)
		if paidTime == nil {
			now := time.Now()
			paidTime = &now
		}
		inv := models.Invoice{
			ClinicID:        clinicID,
			VisitID:         visitID,
			PatientID:       patientID,
			InvoiceNumber:   invoiceNumber,
			Subtotal:        subtotal.Int64,
			Discount:        discount.Int64,
			Total:           total.Int64,
			PaidAmount:      paid.Int64,
			ChangeAmount:    change.Int64,
			PaidAt:          *paidTime,
			LegacyNoInvoice: &invoiceNumber,
		}
		if createdTime := parseLegacyTime(created.String); createdTime != nil {
			inv.CreatedAt = *createdTime
			inv.UpdatedAt = *createdTime
		}
		if err := model.Create(ctx, &inv); err != nil {
			return fmt.Errorf("create invoice %s: %w", invoiceNumber, err)
		}
		if visitID != nil {
			usedVisitInvoice[*visitID] = true
		}
		invoiceMap[invoiceNumber] = inv.ID
		imported++
	}
	if err := rows.Err(); err != nil {
		return err
	}

	itemExisting, err := existingLegacyIDs(ctx, "invoice_items")
	if err != nil {
		return err
	}
	rows.Close()
	rows, err = src.QueryContext(ctx, "SELECT bayar_obat_id, no_invoice, obat_id, nama_obat, jumlah, harga_satuan, harga_total, is_racik FROM bayar_obat ORDER BY bayar_obat_id ASC")
	if err != nil {
		return fmt.Errorf("query bayar_obat: %w", err)
	}
	importedItems := 0
	for rows.Next() {
		var (
			legacyID                    int64
			noInvoice                   sql.NullString
			legacyMedID                 sql.NullInt64
			name                        sql.NullString
			quantity, price, totalPrice sql.NullInt64
			isCompound                  sql.NullInt64
		)
		if err := rows.Scan(&legacyID, &noInvoice, &legacyMedID, &name, &quantity, &price, &totalPrice, &isCompound); err != nil {
			rows.Close()
			return err
		}
		encodedID := legacyID * 2
		if _, ok := itemExisting[encodedID]; ok {
			continue
		}
		invoiceID, ok := invoiceMap[strings.TrimSpace(noInvoice.String)]
		if !ok {
			continue
		}
		var medicationID *int64
		if legacyMedID.Valid {
			if mapped, ok := medicationMap[legacyMedID.Int64]; ok {
				medicationID = &mapped
			}
		}
		itemName := strings.TrimSpace(name.String)
		if itemName == "" {
			itemName = "Obat"
		}
		item := models.InvoiceItem{
			InvoiceID:  invoiceID,
			ItemType:   models.InvoiceItemMedication,
			ItemID:     medicationID,
			Name:       itemName,
			Quantity:   float64(quantity.Int64),
			UnitPrice:  price.Int64,
			TotalPrice: totalPrice.Int64,
			IsCompound: isCompound.Int64 != 0,
			LegacyID:   &encodedID,
		}
		if err := model.Create(ctx, &item); err != nil {
			rows.Close()
			return fmt.Errorf("create invoice item %d: %w", legacyID, err)
		}
		itemExisting[encodedID] = item.ID
		importedItems++
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	rows, err = src.QueryContext(ctx, "SELECT bayar_tindakan_id, no_invoice, tindakan_id, nama_tindakan, harga FROM bayar_tindakan ORDER BY bayar_tindakan_id ASC")
	if err != nil {
		return fmt.Errorf("query bayar_tindakan: %w", err)
	}
	for rows.Next() {
		var (
			legacyID     int64
			noInvoice    sql.NullString
			legacyProcID sql.NullInt64
			name         sql.NullString
			price        sql.NullInt64
		)
		if err := rows.Scan(&legacyID, &noInvoice, &legacyProcID, &name, &price); err != nil {
			rows.Close()
			return err
		}
		encodedID := legacyID*2 + 1
		if _, ok := itemExisting[encodedID]; ok {
			continue
		}
		invoiceID, ok := invoiceMap[strings.TrimSpace(noInvoice.String)]
		if !ok {
			continue
		}
		var procedureID *int64
		if legacyProcID.Valid {
			if mapped, ok := procedureMap[legacyProcID.Int64]; ok {
				procedureID = &mapped
			}
		}
		itemName := strings.TrimSpace(name.String)
		if itemName == "" {
			itemName = "Tindakan"
		}
		item := models.InvoiceItem{
			InvoiceID:  invoiceID,
			ItemType:   models.InvoiceItemProcedure,
			ItemID:     procedureID,
			Name:       itemName,
			Quantity:   1,
			UnitPrice:  price.Int64,
			TotalPrice: price.Int64,
			LegacyID:   &encodedID,
		}
		if err := model.Create(ctx, &item); err != nil {
			rows.Close()
			return fmt.Errorf("create invoice procedure item %d: %w", legacyID, err)
		}
		itemExisting[encodedID] = item.ID
		importedItems++
	}
	if err := rows.Err(); err != nil {
		rows.Close()
		return err
	}
	rows.Close()

	c.Line(fmt.Sprintf("Invoices: %d baru diimpor; invoice items: %d baru diimpor", imported, importedItems))
	return nil
}

func importPatientSchedules(ctx context.Context, src *sql.DB, patientMap map[string]int64, patientClinic, userMap map[int64]int64, c *console.Console) error {
	existing, err := existingLegacyIDs(ctx, "patient_schedules")
	if err != nil {
		return err
	}
	rows, err := src.QueryContext(ctx, `
		SELECT pasien_schedule_id, mr, agenda, `+"`desc`"+`,
		       DATE_FORMAT(next_visit, '%Y-%m-%d'), seen,
		       DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s'), created_by
		FROM pasien_next_visit
		ORDER BY pasien_schedule_id ASC
	`)
	if err != nil {
		return fmt.Errorf("query patient schedules: %w", err)
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyID                int64
			mr, agenda, notes, date sql.NullString
			seen                    sql.NullInt64
			createdAt               sql.NullString
			legacyCreatedBy         sql.NullInt64
		)
		if err := rows.Scan(&legacyID, &mr, &agenda, &notes, &date, &seen, &createdAt, &legacyCreatedBy); err != nil {
			return err
		}
		if _, ok := existing[legacyID]; ok {
			continue
		}
		patientID, ok := patientMap[strings.TrimSpace(mr.String)]
		if !ok {
			continue
		}
		nextVisit := parseLegacyDate(date.String)
		if nextVisit == nil {
			continue
		}
		agendaText := strings.TrimSpace(agenda.String)
		if agendaText == "" {
			agendaText = "Kunjungan Selanjutnya"
		}
		status := models.ScheduleStatusScheduled
		if seen.Int64 != 0 {
			status = models.ScheduleStatusCompleted
		}
		schedule := models.PatientSchedule{
			ClinicID:  patientClinic[patientID],
			PatientID: patientID,
			Agenda:    agendaText,
			Notes:     legacyString(notes),
			NextVisit: *nextVisit,
			Status:    status,
			LegacyID:  &legacyID,
		}
		if legacyCreatedBy.Valid {
			if mapped, ok := userMap[legacyCreatedBy.Int64]; ok {
				schedule.CreatedBy = &mapped
			}
		}
		if created := parseLegacyTime(createdAt.String); created != nil {
			schedule.CreatedAt = *created
			schedule.UpdatedAt = *created
		}
		if err := model.Create(ctx, &schedule); err != nil {
			return fmt.Errorf("create patient schedule %d: %w", legacyID, err)
		}
		existing[legacyID] = schedule.ID
		imported++
	}
	c.Line(fmt.Sprintf("Patient schedules: %d baru diimpor", imported))
	return rows.Err()
}

func recordRefByKey(recordRefs map[int64]recordRef, legacyID int64) (int64, bool) {
	ref, ok := recordRefs[legacyID]
	return ref.ID, ok
}

func recordRefClinic(ctx context.Context, recordID int64) int64 {
	record, err := model.Find[models.MedicalRecord](ctx, recordID)
	if err != nil {
		return 0
	}
	return record.ClinicID
}

// copyLegacyAttachment keeps the legacy relative path, so files copied into the
// private disk outside this command resolve to the same rows.
func copyLegacyAttachment(ctx context.Context, legacyPath string) (string, int64, *string) {
	cleaned := filepath.Clean(strings.TrimPrefix(legacyPath, "/"))
	if cleaned == "." || strings.HasPrefix(cleaned, "..") {
		return legacyPath, 0, nil
	}
	root := firstEnv("LEGACY_WEB_ROOT")
	if root == "" {
		root = "../remio_old/web"
	}
	data, err := os.ReadFile(filepath.Join(root, cleaned))
	if err != nil {
		return filepath.ToSlash(cleaned), 0, nil
	}
	storagePath := filepath.ToSlash(cleaned)
	if err := storage.From(ctx).Put(ctx, storagePath, data); err != nil {
		return storagePath, 0, nil
	}
	var mimeType *string
	if detected := mime.TypeByExtension(filepath.Ext(storagePath)); detected != "" {
		if idx := strings.Index(detected, ";"); idx >= 0 {
			detected = detected[:idx]
		}
		if detected != "" {
			mimeType = &detected
		}
	}
	return storagePath, int64(len(data)), mimeType
}

// legacyVisitCreatedAt falls back to the visit's own times, because many legacy
// rows have no creation time and would otherwise be dated at the import.
func legacyVisitCreatedAt(created string, visit models.Visit) time.Time {
	if parsed := parseLegacyTime(created); parsed != nil {
		return *parsed
	}
	if visit.CheckedInAt != nil {
		return *visit.CheckedInAt
	}

	return visit.VisitDate
}

func decryptField(decrypter legacyDecrypter, value sql.NullString) *string {
	raw := strings.TrimSpace(value.String)
	if !value.Valid || raw == "" {
		return nil
	}
	decrypted := decrypter.Decrypt(raw)
	trimmed := strings.TrimSpace(decrypted)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}

func legacyIntPtr(value sql.NullInt64) *int {
	if !value.Valid {
		return nil
	}
	v := int(value.Int64)
	return &v
}

func legacyFloatPtr(value sql.NullFloat64) *float64 {
	if !value.Valid {
		return nil
	}
	v := value.Float64
	return &v
}

func mapLegacyVisitStatus(status string) string {
	switch strings.TrimSpace(status) {
	case "antri":
		return models.VisitStatusQueued
	case "diperiksa":
		return models.VisitStatusExamining
	case "antri obat":
		return models.VisitStatusPharmacy
	case "antri bayar":
		return models.VisitStatusBilling
	case "selesai":
		return models.VisitStatusCompleted
	default:
		return models.VisitStatusQueued
	}
}

func legacySpecialty(legacySpecialistID int64) string {
	switch legacySpecialistID {
	case 2:
		return models.SpecialtyDental
	case 3:
		return models.SpecialtyPediatric
	case 28:
		return models.SpecialtyObgyn
	default:
		return models.SpecialtyGeneral
	}
}
