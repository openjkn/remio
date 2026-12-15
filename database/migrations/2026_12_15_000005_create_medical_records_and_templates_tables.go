package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createMedicalRecordsAndTemplatesTables(ctx context.Context) error {
	err := schema.Create(ctx, "diagnoses", func(table *schema.Blueprint) {
		table.ID()
		table.String("code").Unique()
		table.String("root_code").Nullable()
		table.Text("name")
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "soap_templates", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		table.String("name")
		table.Text("subjective").Nullable()
		table.Text("objective").Nullable()
		table.Text("assessment").Nullable()
		table.Text("plan").Nullable()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "medical_records", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("visit_id").Nullable().Unique().Constrained().NullOnDelete()
		table.ForeignID("patient_id").Constrained().CascadeOnDelete()
		table.ForeignID("doctor_id").Nullable().References("users").NullOnDelete()

		table.String("blood_pressure").Nullable()
		table.Integer("heart_rate").Nullable()
		table.Double("respiratory_rate").Nullable()
		table.Double("temperature").Nullable()
		table.Double("weight_kg").Nullable()
		table.Integer("height_cm").Nullable()
		table.Double("bmi").Nullable()

		table.Text("chief_complaint").Nullable()
		table.Text("anamnesis").Nullable()
		table.Text("physical_exam").Nullable()
		table.Text("supporting_results").Nullable()
		table.Text("assessment").Nullable()
		table.Text("plan").Nullable()
		table.Text("procedure_notes").Nullable()
		table.Text("follow_up_advice").Nullable()
		table.String("drug_allergies").Nullable()

		table.String("specialty_type").Default("general")
		table.JSONB("specialty_data").Nullable()
		table.Boolean("locked").Default(false)
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("clinic_id", "patient_id")
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "medical_record_diagnoses", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("medical_record_id").Constrained().CascadeOnDelete()
		table.String("code").Nullable()
		table.String("name")
		table.String("type").Default("primary")
		table.Timestamps()
	})
}
