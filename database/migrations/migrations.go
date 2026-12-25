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
	{Name: "2026_12_15_000009_create_medical_record_clinical_tables", Run: createMedicalRecordClinicalTables},
	{Name: "2026_12_15_000010_add_billing_parity_columns", Run: addBillingParityColumns},
	{Name: "2026_12_15_000011_add_legacy_ids_to_children", Run: addLegacyIDsToChildren},
	{Name: "2026_12_16_000012_widen_legacy_text_columns", Run: widenLegacyTextColumns},
	{Name: "2026_12_16_000013_drop_visit_unique_on_medical_records", Run: dropVisitUniqueOnMedicalRecords},
	{Name: "2026_12_16_000014_create_access_histories_table", Run: createAccessHistoriesTable},
	{Name: "2026_12_25_000015_create_regions_and_link_doctor_profiles", Run: createRegionsAndLinkDoctorProfiles},
	{Name: "2026_12_25_000016_create_patient_diaries_table", Run: createPatientDiariesTable},
	{Name: "2026_12_25_000017_store_drug_category_on_medications", Run: storeDrugCategoryOnMedications},
}
