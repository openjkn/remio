package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createMedicalRecordClinicalTables(ctx context.Context) error {
	err := schema.Create(ctx, "medical_record_procedures", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("medical_record_id").Constrained().CascadeOnDelete()
		table.ForeignID("procedure_id").Nullable().References("procedures").NullOnDelete()
		table.String("name")
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("medical_record_id")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "medical_record_medications", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("medical_record_id").Constrained().CascadeOnDelete()
		table.ForeignID("medication_id").Nullable().References("medications").NullOnDelete()
		table.String("name")
		table.Double("quantity").Default(0)
		table.String("signa").Nullable()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("medical_record_id")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "medical_record_compounds", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("medical_record_id").Constrained().CascadeOnDelete()
		table.Integer("mf_pulv").Nullable()
		table.String("signa").Nullable()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("medical_record_id")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "medical_record_compound_items", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("compound_id").References("medical_record_compounds").CascadeOnDelete()
		table.ForeignID("medication_id").Nullable().References("medications").NullOnDelete()
		table.String("name")
		table.Double("quantity").Default(0)
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("compound_id")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "medical_record_child_medications", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("medical_record_id").Constrained().CascadeOnDelete()
		table.ForeignID("medication_id").Nullable().References("medications").NullOnDelete()
		table.String("name")
		table.Double("dosage").Default(0)
		table.Double("packaging").Default(0)
		table.Integer("quantity").Default(0)
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("medical_record_id")
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "medical_record_attachments", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("medical_record_id").Constrained().CascadeOnDelete()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.String("path")
		table.String("original_name").Nullable()
		table.String("mime").Nullable()
		table.BigInteger("size").Default(0)
		table.ForeignID("uploaded_by").Nullable().References("users").NullOnDelete()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("medical_record_id")
	})
}
