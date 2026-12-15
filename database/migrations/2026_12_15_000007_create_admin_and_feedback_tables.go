package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createAdminAndFeedbackTables(ctx context.Context) error {
	err := schema.Create(ctx, "announcements", func(table *schema.Blueprint) {
		table.ID()
		table.String("title")
		table.Text("body")
		table.Boolean("is_active").Default(true)
		table.ForeignID("created_by").Nullable().References("users").NullOnDelete()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "feedbacks", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("clinic_id").Nullable().Constrained().NullOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("category")
		table.Text("message")
		table.String("status").Default("open")
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "feedback_replies", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("feedback_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.Boolean("is_admin").Default(false)
		table.Text("message")
		table.Timestamps()
	})
}
