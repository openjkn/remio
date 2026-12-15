package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createVisitsTable(ctx context.Context) error {
	return schema.Create(ctx, "visits", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("patient_id").Constrained().CascadeOnDelete()
		table.ForeignID("doctor_id").Nullable().References("users").NullOnDelete()
		table.Integer("queue_number")
		table.Date("visit_date")
		table.Timestamp("checked_in_at").Nullable()
		table.Timestamp("completed_at").Nullable()
		table.String("status").Default("queued")
		table.Text("notes").Nullable()
		table.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("clinic_id", "visit_date", "status")
	})
}
