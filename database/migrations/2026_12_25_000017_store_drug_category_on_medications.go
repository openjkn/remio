package migrations

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schema"
)

// As in the legacy application, a medication's category is free text, while
// drug_categories is a master list that medications do not link to.
func storeDrugCategoryOnMedications(ctx context.Context) error {
	err := schema.Alter(ctx, "medications", func(table *schema.Blueprint) {
		table.String("category").Nullable()
	})
	if err != nil {
		return err
	}
	if _, err := db.Exec(ctx,
		`UPDATE medications SET category =
		 (SELECT name FROM drug_categories WHERE drug_categories.id = medications.category_id)`,
	); err != nil {
		return err
	}
	// Linking added every medication's text to the master list. Remove those
	// entries, keeping the legacy master names and any that no medication used.
	if _, err := db.Exec(ctx,
		`DELETE FROM drug_categories
		 WHERE id IN (SELECT category_id FROM medications WHERE category_id IS NOT NULL)
		 AND LOWER(name) NOT IN ('antibiotik', 'obat anak', 'umum')`,
	); err != nil {
		return err
	}

	return schema.Alter(ctx, "medications", func(table *schema.Blueprint) {
		table.DropConstrainedForeignID("category_id")
	})
}
