package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createClinicsAndUpdateUsers(ctx context.Context) error {
	err := schema.Create(ctx, "clinics", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("owner_id").References("users").CascadeOnDelete()
		table.String("name")
		table.String("slug").Unique()
		table.String("phone").Nullable()
		table.Text("address").Nullable()
		table.String("plan").Default("free")
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "clinic_members", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("role").Default("staff")
		table.Timestamps()

		table.Unique("clinic_id", "user_id")
	})
	if err != nil {
		return err
	}

	return schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.String("password").Nullable().Change()
		table.String("provider").Nullable()
		table.String("provider_id").Nullable()
		table.String("avatar").Nullable()
		table.String("role").Default("member")
		table.ForeignID("current_clinic_id").Nullable().References("clinics").NullOnDelete()
		table.Timestamp("suspended_at").Nullable()

		table.Unique("provider", "provider_id")
	})
}
