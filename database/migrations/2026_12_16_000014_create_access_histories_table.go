package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createAccessHistoriesTable(ctx context.Context) error {
	return schema.Create(ctx, "access_histories", func(table *schema.Blueprint) {
		table.ID()
		table.Text("user").Nullable()
		table.String("ip_address").Nullable()
		table.String("host").Nullable()
		table.Text("url").Nullable()
		table.Text("agent").Nullable()
		table.Timestamp("time_akses")
		table.Index("time_akses")
		table.Index("user")
	})
}
