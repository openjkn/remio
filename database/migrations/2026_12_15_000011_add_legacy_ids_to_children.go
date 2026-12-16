package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addLegacyIDsToChildren(ctx context.Context) error {
	err := schema.Alter(ctx, "medical_record_diagnoses", func(table *schema.Blueprint) {
		table.BigInteger("legacy_id").Nullable().Unique()
	})
	if err != nil {
		return err
	}

	return schema.Alter(ctx, "medication_stock_logs", func(table *schema.Blueprint) {
		table.BigInteger("legacy_id").Nullable().Unique()
	})
}
