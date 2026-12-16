package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func widenLegacyTextColumns(ctx context.Context) error {
	err := schema.Alter(ctx, "medications", func(table *schema.Blueprint) {
		table.Text("generic_name").Nullable().Change()
	})
	if err != nil {
		return err
	}

	err = schema.Alter(ctx, "procedures", func(table *schema.Blueprint) {
		table.String("name").Length(500).Change()
	})
	if err != nil {
		return err
	}

	err = schema.Alter(ctx, "medical_record_attachments", func(table *schema.Blueprint) {
		table.Text("path").Change()
	})
	if err != nil {
		return err
	}

	return schema.Alter(ctx, "patients", func(table *schema.Blueprint) {
		table.Text("photo_path").Nullable().Change()
	})
}
