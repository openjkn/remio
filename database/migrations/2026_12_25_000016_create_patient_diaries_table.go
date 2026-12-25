package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPatientDiariesTable(ctx context.Context) error {
	err := schema.Create(ctx, "patient_diaries", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("patient_id").Constrained().CascadeOnDelete()
		table.Text("title").Nullable()
		table.Text("content").Nullable()
		table.BigInteger("legacy_id").Nullable().Unique()
		table.Timestamps()
		table.Index("patient_id")
	})
	if err != nil {
		return err
	}

	for _, name := range []string{"announcements", "feedbacks", "feedback_replies"} {
		err := schema.Alter(ctx, name, func(table *schema.Blueprint) {
			table.BigInteger("legacy_id").Nullable().Unique()
		})
		if err != nil {
			return err
		}
	}

	return nil
}
