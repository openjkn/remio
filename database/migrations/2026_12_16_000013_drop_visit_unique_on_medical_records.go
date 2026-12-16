package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func dropVisitUniqueOnMedicalRecords(ctx context.Context) error {
	return schema.Alter(ctx, "medical_records", func(table *schema.Blueprint) {
		table.DropUnique("medical_records_visit_id_unique")
		table.Index("visit_id")
	})
}
