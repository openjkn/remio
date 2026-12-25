package migrations

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schema"

	"app/database/reference"
)

func createRegionsAndLinkDoctorProfiles(ctx context.Context) error {
	err := schema.Create(ctx, "provinces", func(table *schema.Blueprint) {
		table.ID()
		table.String("code").Length(2).Unique()
		table.String("name")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "regencies", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("province_id").Constrained().CascadeOnDelete()
		table.String("code").Length(4).Unique()
		table.String("name")
	})
	if err != nil {
		return err
	}

	for _, row := range reference.Provinces() {
		if _, err := db.Exec(ctx, "INSERT INTO provinces (code, name) VALUES (?, ?)", row[0], row[1]); err != nil {
			return err
		}
	}
	for _, row := range reference.Regencies() {
		if _, err := db.Exec(ctx,
			"INSERT INTO regencies (code, province_id, name) SELECT ?, id, ? FROM provinces WHERE code = ?",
			row[0], row[2], row[1],
		); err != nil {
			return err
		}
	}

	return schema.Alter(ctx, "doctor_profiles", func(table *schema.Blueprint) {
		table.ForeignID("province_id").Nullable().Constrained().NullOnDelete()
		table.ForeignID("regency_id").Nullable().Constrained().NullOnDelete()
	})
}
