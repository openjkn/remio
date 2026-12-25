package commands

import (
	"context"
	"database/sql"
	"errors"
	"flag"
	"fmt"
	"os"
	"strings"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"go.laravel.com/console"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/str"

	"app/models"
)

// ImportLegacy imports core clinics, users, credits, and doctor profiles from legacy MariaDB remio_old.
type ImportLegacy struct {
	dsn string
}

func (*ImportLegacy) Name() string { return "remio:import-legacy" }
func (*ImportLegacy) Description() string {
	return "Import core SaaS data (clinics, credits, users, doctors) from legacy MariaDB remio_old"
}

func (cmd *ImportLegacy) Flags(flags *flag.FlagSet) {
	defaultDSN := os.Getenv("LEGACY_MYSQL_DSN")
	if defaultDSN == "" {
		defaultDSN = "root:root@tcp(127.0.0.1:3306)/remio_old?parseTime=true"
	}
	flags.StringVar(&cmd.dsn, "dsn", defaultDSN, "MariaDB DSN for remio_old")
}

func (cmd *ImportLegacy) Run(ctx context.Context, c *console.Console) error {
	src, err := sql.Open("mysql", cmd.dsn)
	if err != nil {
		return fmt.Errorf("open legacy mariadb: %w", err)
	}
	defer src.Close()

	if err := src.PingContext(ctx); err != nil {
		return fmt.Errorf("ping legacy mariadb: %w", err)
	}

	var (
		userMap       map[int64]int64
		clinicMap     map[int64]int64
		specialistMap map[int64]int64
		medicationMap map[int64]int64
		procedureMap  map[int64]int64
		patientMap    map[string]int64
		patientClinic map[int64]int64
		visitMap      map[int64]visitRef
		recordMap     map[int64]recordRef
	)

	runPhase := func(name string, fn func(context.Context) error) error {
		start := time.Now()
		if err := db.Transaction(ctx, fn); err != nil {
			return fmt.Errorf("fase %s gagal: %w", name, err)
		}
		c.Line(fmt.Sprintf("[selesai] %s (%s)", name, time.Since(start).Round(time.Millisecond)))
		return nil
	}

	if err := runPhase("users", func(ctx context.Context) error {
		imported, err := importUsers(ctx, src, c)
		userMap = imported
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("clinics", func(ctx context.Context) error {
		imported, err := importClinics(ctx, src, userMap, c)
		clinicMap = imported
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("link users to clinics", func(ctx context.Context) error {
		return linkUsersToClinics(ctx, src, userMap, clinicMap)
	}); err != nil {
		return err
	}

	if err := runPhase("clinic credits", func(ctx context.Context) error {
		return importClinicCredits(ctx, src, clinicMap, userMap, c)
	}); err != nil {
		return err
	}

	if err := runPhase("specialists", func(ctx context.Context) error {
		imported, err := importSpecialists(ctx, src, c)
		specialistMap = imported
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("doctor profiles", func(ctx context.Context) error {
		return importDoctorProfiles(ctx, src, userMap, specialistMap, c)
	}); err != nil {
		return err
	}

	if err := runPhase("diagnoses", func(ctx context.Context) error {
		return importDiagnoses(ctx, src, c)
	}); err != nil {
		return err
	}

	if err := runPhase("medications & stock logs", func(ctx context.Context) error {
		meds, _, err := importMedications(ctx, src, clinicMap, c)
		medicationMap = meds
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("procedures", func(ctx context.Context) error {
		proc, err := importProcedures(ctx, src, clinicMap, c)
		procedureMap = proc
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("soap templates", func(ctx context.Context) error {
		return importSoapTemplates(ctx, src, userMap, clinicMap, c)
	}); err != nil {
		return err
	}

	if err := runPhase("patients", func(ctx context.Context) error {
		patients, clinics, err := importPatients(ctx, src, clinicMap, c)
		patientMap = patients
		patientClinic = clinics
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("visits", func(ctx context.Context) error {
		visits, err := importVisits(ctx, src, clinicMap, userMap, patientMap)
		visitMap = visits
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("medical records", func(ctx context.Context) error {
		records, err := importMedicalRecords(ctx, src, userMap, patientMap, patientClinic, visitMap, c)
		recordMap = records
		return err
	}); err != nil {
		return err
	}

	if err := runPhase("medical record children", func(ctx context.Context) error {
		return importMedicalRecordChildren(ctx, src, recordMap, medicationMap, procedureMap, c)
	}); err != nil {
		return err
	}

	if err := runPhase("invoices & items", func(ctx context.Context) error {
		return importInvoices(ctx, src, patientMap, patientClinic, medicationMap, procedureMap, visitMap, c)
	}); err != nil {
		return err
	}

	if err := runPhase("patient schedules", func(ctx context.Context) error {
		return importPatientSchedules(ctx, src, patientMap, patientClinic, userMap, c)
	}); err != nil {
		return err
	}

	if err := runPhase("patient diaries", func(ctx context.Context) error {
		return importPatientDiaries(ctx, src, patientMap, c)
	}); err != nil {
		return err
	}

	if err := runPhase("announcements", func(ctx context.Context) error {
		return importAnnouncements(ctx, src, c)
	}); err != nil {
		return err
	}

	if err := runPhase("feedbacks", func(ctx context.Context) error {
		return importFeedbacks(ctx, src, userMap, c)
	}); err != nil {
		return err
	}

	c.Success("Import data legacy selesai.")
	return nil
}

func importUsers(ctx context.Context, src *sql.DB, c *console.Console) (map[int64]int64, error) {
	rows, err := src.QueryContext(ctx, `
		SELECT id, username, email, password_hash, role, status,
		       DATE_FORMAT(banned_at, '%Y-%m-%d %H:%i:%s')
		FROM user
		ORDER BY id ASC
	`)
	if err != nil {
		return nil, fmt.Errorf("query legacy users: %w", err)
	}
	defer rows.Close()

	userMap := make(map[int64]int64)
	imported := 0

	for rows.Next() {
		var (
			legacyID     int64
			username     string
			email        sql.NullString
			passwordHash string
			legacyRole   sql.NullInt64
			status       int
			bannedAt     sql.NullString
		)
		if err := rows.Scan(&legacyID, &username, &email, &passwordHash, &legacyRole, &status, &bannedAt); err != nil {
			return nil, err
		}

		existing, err := model.Query[models.User]().Where("legacy_id", "=", legacyID).First(ctx)
		if err == nil {
			userMap[legacyID] = existing.ID
			continue
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return nil, err
		}

		normUsername := strings.ToLower(strings.TrimSpace(username))
		normEmail := strings.ToLower(strings.TrimSpace(email.String))
		if normEmail == "" {
			normEmail = fmt.Sprintf("legacy-%d@remio.local", legacyID)
		}

		// Ensure email/username uniqueness when legacy records have duplicates.
		if dup, _ := model.Query[models.User]().Where("email", "=", normEmail).Exists(ctx); dup {
			normEmail = fmt.Sprintf("legacy-%d+%s", legacyID, normEmail)
		}
		var usernamePtr *string
		if normUsername != "" {
			if dup, _ := model.Query[models.User]().Where("username", "=", normUsername).Exists(ctx); dup {
				normUsername = fmt.Sprintf("%s_%d", normUsername, legacyID)
			}
			usernamePtr = &normUsername
		}

		role := models.UserRoleMember
		if legacyRole.Valid && legacyRole.Int64 == 10 {
			role = models.UserRoleAdmin
		}

		var suspendedAt *time.Time
		if banned := parseLegacyTime(bannedAt.String); banned != nil {
			suspendedAt = banned
		} else if status == 0 {
			now := time.Now()
			suspendedAt = &now
		}

		var pw *string
		if passwordHash != "" {
			pw = &passwordHash
		}

		// The legacy app never verified emails, so existing accounts start as verified.
		verifiedAt := time.Now()

		u := models.User{
			Username:        usernamePtr,
			Name:            cmpName(username, normEmail),
			Email:           normEmail,
			EmailVerifiedAt: &verifiedAt,
			Password:        pw,
			Role:            role,
			SuspendedAt:     suspendedAt,
			LegacyID:        &legacyID,
		}
		if err := model.Create(ctx, &u); err != nil {
			return nil, fmt.Errorf("create user legacy_id=%d: %w", legacyID, err)
		}
		userMap[legacyID] = u.ID
		imported++
	}

	c.Line(fmt.Sprintf("Users: %d baru diimpor (total terpetakan: %d)", imported, len(userMap)))
	return userMap, rows.Err()
}

func importClinics(ctx context.Context, src *sql.DB, userMap map[int64]int64, c *console.Console) (map[int64]int64, error) {
	// Pick a fallback owner if a legacy clinic has no linked user.
	var fallbackOwnerID int64
	if first, err := model.Query[models.User]().OrderBy("id").First(ctx); err == nil {
		fallbackOwnerID = first.ID
	}

	rows, err := src.QueryContext(ctx, `
		SELECT k.klinik_id, k.klinik_nama, k.alamat, k.nomor_telp_1, k.kepala_klinik, k.maximum_row,
		       (SELECT u.id FROM user u WHERE u.klinik_id = k.klinik_id ORDER BY FIELD(u.role, 20, 25, 10), u.id ASC LIMIT 1) AS owner_legacy_id
		FROM klinik k
		ORDER BY k.klinik_id ASC
	`)
	if err != nil {
		return nil, fmt.Errorf("query legacy clinics: %w", err)
	}
	defer rows.Close()

	clinicMap := make(map[int64]int64)
	imported := 0

	for rows.Next() {
		var (
			legacyID      int64
			name          sql.NullString
			address       sql.NullString
			phone         sql.NullString
			head          sql.NullString
			maxRM         sql.NullInt64
			ownerLegacyID sql.NullInt64
		)
		if err := rows.Scan(&legacyID, &name, &address, &phone, &head, &maxRM, &ownerLegacyID); err != nil {
			return nil, err
		}

		existing, err := model.Query[models.Clinic]().Where("legacy_id", "=", legacyID).First(ctx)
		if err == nil {
			clinicMap[legacyID] = existing.ID
			continue
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return nil, err
		}

		ownerID := fallbackOwnerID
		if ownerLegacyID.Valid {
			if mapped, ok := userMap[ownerLegacyID.Int64]; ok {
				ownerID = mapped
			}
		}
		if ownerID == 0 {
			continue
		}

		clinicName := strings.TrimSpace(name.String)
		if clinicName == "" {
			clinicName = fmt.Sprintf("Klinik #%d", legacyID)
		}
		slug := fmt.Sprintf("%s-%d", cmpName(str.Slug(clinicName), "klinik"), legacyID)

		maxVal := int64(100)
		if maxRM.Valid && maxRM.Int64 > 0 {
			maxVal = maxRM.Int64
		}

		cl := models.Clinic{
			OwnerID:      ownerID,
			Name:         clinicName,
			Slug:         slug,
			Phone:        nullStringPtr(phone),
			Address:      nullStringPtr(address),
			HeadOfClinic: nullStringPtr(head),
			MaxRM:        maxVal,
			Plan:         "legacy",
			LegacyID:     &legacyID,
		}
		if err := model.Create(ctx, &cl); err != nil {
			return nil, fmt.Errorf("create clinic legacy_id=%d: %w", legacyID, err)
		}
		clinicMap[legacyID] = cl.ID
		imported++
	}

	c.Line(fmt.Sprintf("Clinics: %d baru diimpor (total terpetakan: %d)", imported, len(clinicMap)))
	return clinicMap, rows.Err()
}

func linkUsersToClinics(ctx context.Context, src *sql.DB, userMap, clinicMap map[int64]int64) error {
	rows, err := src.QueryContext(ctx, `SELECT id, klinik_id, role FROM user WHERE klinik_id IS NOT NULL`)
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var legacyUserID, legacyClinicID int64
		var legacyRole sql.NullInt64
		if err := rows.Scan(&legacyUserID, &legacyClinicID, &legacyRole); err != nil {
			return err
		}
		userID, okU := userMap[legacyUserID]
		clinicID, okC := clinicMap[legacyClinicID]
		if !okU || !okC {
			continue
		}

		exists, err := model.Query[models.ClinicMember]().
			Where("clinic_id", "=", clinicID).
			Where("user_id", "=", userID).
			Exists(ctx)
		if err != nil {
			return err
		}
		if !exists {
			role := models.ClinicRoleStaff
			if legacyRole.Valid {
				switch legacyRole.Int64 {
				case 20:
					role = models.ClinicRoleOwner
				case 25:
					role = models.ClinicRoleDoctor
				}
			}
			m := models.ClinicMember{
				ClinicID: clinicID,
				UserID:   userID,
				Role:     role,
			}
			if err := model.Create(ctx, &m); err != nil {
				return err
			}
		}

		_, err = db.Table("users").
			Where("id", "=", userID).
			WhereNull("current_clinic_id").
			Update(ctx, db.Values{"current_clinic_id": clinicID})
		if err != nil {
			return err
		}
	}

	return rows.Err()
}

func importClinicCredits(ctx context.Context, src *sql.DB, clinicMap, userMap map[int64]int64, c *console.Console) error {
	rows, err := src.QueryContext(ctx, `SELECT credit_id, klinik_id, penambahan, biaya, user_id FROM klinik_credit ORDER BY credit_id ASC`)
	if err != nil {
		return err
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var legacyID, legacyClinicID int64
		var amount, cost, legacyUserID sql.NullInt64
		if err := rows.Scan(&legacyID, &legacyClinicID, &amount, &cost, &legacyUserID); err != nil {
			return err
		}

		clinicID, ok := clinicMap[legacyClinicID]
		if !ok {
			continue
		}
		if exists, _ := model.Query[models.ClinicCredit]().Where("legacy_id", "=", legacyID).Exists(ctx); exists {
			continue
		}

		var uid *int64
		if legacyUserID.Valid {
			if mapped, ok := userMap[legacyUserID.Int64]; ok {
				uid = &mapped
			}
		}

		credit := models.ClinicCredit{
			ClinicID: clinicID,
			UserID:   uid,
			Amount:   amount.Int64,
			Cost:     cost.Int64,
			LegacyID: &legacyID,
		}
		if err := model.Create(ctx, &credit); err != nil {
			return err
		}
		imported++
	}

	c.Line(fmt.Sprintf("Clinic credits: %d baru diimpor", imported))
	return rows.Err()
}

func importDoctorProfiles(ctx context.Context, src *sql.DB, userMap, specialistMap map[int64]int64, c *console.Console) error {
	rows, err := src.QueryContext(ctx, `
		SELECT user_id, nama, no_telp, no_telp_2, waktu_praktek, alumni, jenis_kelamin,
		       DATE_FORMAT(tanggal_lahir, '%Y-%m-%d'), alamat, foto, spesialis, pekerjaan
		FROM dokter
	`)
	if err != nil {
		return err
	}
	defer rows.Close()

	imported := 0
	for rows.Next() {
		var (
			legacyUserID     int64
			name             string
			phone, phoneAlt  sql.NullString
			schedule, alumni sql.NullString
			gender           sql.NullString
			birthDate        sql.NullString
			address, photo   sql.NullString
			legacySpecialist sql.NullInt64
			occupation       sql.NullString
		)
		if err := rows.Scan(&legacyUserID, &name, &phone, &phoneAlt, &schedule, &alumni, &gender, &birthDate, &address, &photo, &legacySpecialist, &occupation); err != nil {
			return err
		}

		userID, ok := userMap[legacyUserID]
		if !ok {
			continue
		}
		if strings.TrimSpace(name) != "" {
			_, _ = db.Table("users").Where("id", "=", userID).Update(ctx, db.Values{"name": strings.TrimSpace(name)})
		}

		if exists, _ := model.Query[models.DoctorProfile]().Where("user_id", "=", userID).Exists(ctx); exists {
			// Earlier imports skipped pekerjaan; fill it in without touching edits.
			if value := nullStringPtr(occupation); value != nil {
				if _, err := db.Table("doctor_profiles").
					Where("user_id", "=", userID).
					WhereNull("occupation").
					Update(ctx, db.Values{"occupation": *value}); err != nil {
					return err
				}
			}
			continue
		}

		bd := parseLegacyDate(birthDate.String)

		var specialistID *int64
		if legacySpecialist.Valid {
			if mapped, ok := specialistMap[legacySpecialist.Int64]; ok {
				specialistID = &mapped
			}
		}

		dp := models.DoctorProfile{
			UserID:           userID,
			SpecialistID:     specialistID,
			Phone:            nullStringPtr(phone),
			PhoneAlt:         nullStringPtr(phoneAlt),
			PracticeSchedule: nullStringPtr(schedule),
			Alumni:           nullStringPtr(alumni),
			Occupation:       nullStringPtr(occupation),
			Gender:           nullStringPtr(gender),
			BirthDate:        bd,
			Address:          nullStringPtr(address),
			PhotoPath:        nullStringPtr(photo),
		}
		if err := model.Create(ctx, &dp); err != nil {
			return err
		}
		imported++
	}

	c.Line(fmt.Sprintf("Doctor profiles: %d baru diimpor", imported))
	return rows.Err()
}

func nullStringPtr(s sql.NullString) *string {
	if !s.Valid || strings.TrimSpace(s.String) == "" {
		return nil
	}
	v := strings.TrimSpace(s.String)
	return &v
}

func cmpName(primary, fallback string) string {
	if strings.TrimSpace(primary) != "" {
		return strings.TrimSpace(primary)
	}
	return fallback
}
