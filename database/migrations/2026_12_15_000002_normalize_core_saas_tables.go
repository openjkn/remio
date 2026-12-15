package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func normalizeCoreSaasTables(ctx context.Context) error {
	err := schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.String("username").Nullable().Unique()
		table.BigInteger("legacy_id").Nullable().Unique()
	})
	if err != nil {
		return err
	}

	err = schema.Alter(ctx, "clinics", func(table *schema.Blueprint) {
		table.String("head_of_clinic").Nullable()
		table.BigInteger("max_rm").Default(100)
		table.BigInteger("legacy_id").Nullable().Unique()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "clinic_credits", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		table.BigInteger("amount")
		table.BigInteger("cost").Default(0)
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "doctor_profiles", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Unique().Constrained().CascadeOnDelete()
		table.String("phone").Nullable()
		table.String("phone_alt").Nullable()
		table.String("practice_schedule").Nullable()
		table.String("alumni").Nullable()
		table.String("gender").Nullable()
		table.Date("birth_date").Nullable()
		table.Text("address").Nullable()
		table.String("photo_path").Nullable()
		table.Timestamps()
	})
}
