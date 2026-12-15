package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPharmacyAndBillingTables(ctx context.Context) error {
	err := schema.Create(ctx, "drug_categories", func(table *schema.Blueprint) {
		table.ID()
		table.String("name").Unique()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "medications", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("category_id").Nullable().References("drug_categories").NullOnDelete()
		table.String("brand_name")
		table.String("generic_name").Nullable()
		table.String("manufacturer").Nullable()
		table.Text("specification").Nullable()
		table.Double("dosage").Default(0)
		table.Double("packaging").Default(0)
		table.BigInteger("buy_price").Default(0)
		table.BigInteger("sell_price").Default(0)
		table.Integer("stock").Default(0)
		table.Date("expires_at").Nullable()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("clinic_id", "brand_name")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "medication_stock_logs", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("medication_id").Constrained().CascadeOnDelete()
		table.String("type")
		table.String("reason")
		table.Integer("quantity")
		table.Integer("stock_before")
		table.Text("notes").Nullable()
		table.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "procedures", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.String("name")
		table.BigInteger("doctor_fee").Default(0)
		table.BigInteger("assistant_fee").Default(0)
		table.Boolean("is_mandatory").Default(false)
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()

		table.Index("clinic_id", "name")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "invoices", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Constrained().CascadeOnDelete()
		table.ForeignID("visit_id").Nullable().Unique().Constrained().NullOnDelete()
		table.ForeignID("patient_id").Constrained().CascadeOnDelete()
		table.String("invoice_number")
		table.BigInteger("subtotal").Default(0)
		table.BigInteger("discount").Default(0)
		table.BigInteger("total").Default(0)
		table.BigInteger("paid_amount").Default(0)
		table.BigInteger("change_amount").Default(0)
		table.Timestamp("paid_at")
		table.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		table.String("legacy_no_invoice").Nullable()
		table.Timestamps()

		table.Unique("clinic_id", "invoice_number")
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "invoice_items", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("invoice_id").Constrained().CascadeOnDelete()
		table.String("item_type")
		table.BigInteger("item_id").Nullable()
		table.String("name")
		table.Integer("quantity").Default(1)
		table.BigInteger("unit_price").Default(0)
		table.BigInteger("total_price").Default(0)
		table.Timestamps()
	})
}
