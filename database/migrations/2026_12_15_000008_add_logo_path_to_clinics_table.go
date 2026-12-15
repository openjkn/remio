package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addLogoPathToClinicsTable(ctx context.Context) error {
	return schema.Alter(ctx, "clinics", func(table *schema.Blueprint) {
		table.String("logo_path").Nullable()
	})
}
