package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createDoctorsPatientsSchedulesTables(ctx context.Context) error {
	err := schema.Create(ctx, "specialists", func(table *schema.Blueprint) {
		table.ID()
		table.String("name").Unique()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Alter(ctx, "doctor_profiles", func(table *schema.Blueprint) {
		table.ForeignID("specialist_id").Nullable().References("specialists").NullOnDelete()
		table.String("occupation").Nullable()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "patients", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.String("mr")
		table.String("name")
		table.String("nik").Nullable()
		table.Date("birth_date").Nullable()
		table.String("gender").Nullable()
		table.String("email").Nullable()
		table.Text("address").Nullable()
		table.String("phone").Nullable()
		table.String("occupation").Nullable()
		table.String("guardian_name").Nullable()
		table.Text("allergies").Nullable()
		table.String("photo_path").Nullable()
		table.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		table.String("legacy_mr").Nullable()
		table.Timestamps()

		table.Unique("clinic_id", "mr")
		table.Index("clinic_id", "name")
		table.Index("clinic_id", "nik")
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "patient_schedules", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("patient_id").Constrained().CascadeOnDelete()
		table.String("agenda")
		table.Text("notes").Nullable()
		table.Date("next_visit")
		table.String("status").Default("scheduled")
		table.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("clinic_id", "next_visit")
	})
}
