package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addBillingParityColumns(ctx context.Context) error {
	err := schema.Alter(ctx, "invoice_items", func(table *schema.Blueprint) {
		table.Boolean("is_compound").Default(false)
		table.Double("quantity").Default(1).Change()
		table.BigInteger("legacy_id").Nullable().Unique()
	})
	if err != nil {
		return err
	}

	return schema.Alter(ctx, "medications", func(table *schema.Blueprint) {
		table.Date("purchased_at").Nullable()
	})
}
