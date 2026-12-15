package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_15_000001_create_clinics_and_update_users", Run: createClinicsAndUpdateUsers},
	{Name: "2026_12_15_000002_normalize_core_saas_tables", Run: normalizeCoreSaasTables},
	{Name: "2026_12_15_000003_create_doctors_patients_schedules_tables", Run: createDoctorsPatientsSchedulesTables},
	{Name: "2026_12_15_000004_create_visits_table", Run: createVisitsTable},
	{Name: "2026_12_15_000005_create_medical_records_and_templates_tables", Run: createMedicalRecordsAndTemplatesTables},
	{Name: "2026_12_15_000006_create_pharmacy_and_billing_tables", Run: createPharmacyAndBillingTables},
	{Name: "2026_12_15_000007_create_admin_and_feedback_tables", Run: createAdminAndFeedbackTables},
	{Name: "2026_12_15_000008_add_logo_path_to_clinics_table", Run: addLogoPathToClinicsTable},
}
