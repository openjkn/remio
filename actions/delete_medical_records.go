package actions

import (
	"context"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/storage"

	"app/models"
)

// DeleteMedicalRecords removes records with their children, which cascade in
// the database, and then the attachment files they owned.
func DeleteMedicalRecords(ctx context.Context, recordIDs ...int64) error {
	if len(recordIDs) == 0 {
		return nil
	}
	ids := make([]any, 0, len(recordIDs))
	for _, id := range recordIDs {
		ids = append(ids, id)
	}

	attachments, err := model.Query[models.MedicalRecordAttachment]().WhereIn("medical_record_id", ids).Get(ctx)
	if err != nil {
		return err
	}
	if _, err := db.Table("medical_records").WhereIn("id", ids).Delete(ctx); err != nil {
		return err
	}

	deleteAttachmentFiles(ctx, attachments)
	return nil
}

// ResetClinicRecords deletes every visit and medical record of a clinic, like
// the legacy admin "Reset RM" button. Patients and invoices are kept.
func ResetClinicRecords(ctx context.Context, clinicID int64) error {
	attachments, err := model.Query[models.MedicalRecordAttachment]().Where("clinic_id", "=", clinicID).Get(ctx)
	if err != nil {
		return err
	}

	err = db.Transaction(ctx, func(ctx context.Context) error {
		for _, table := range []string{"medical_records", "visits"} {
			if _, err := db.Table(table).Where("clinic_id", "=", clinicID).Delete(ctx); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return err
	}

	deleteAttachmentFiles(ctx, attachments)
	return nil
}

func deleteAttachmentFiles(ctx context.Context, attachments []models.MedicalRecordAttachment) {
	for _, attachment := range attachments {
		if rel, ok := strings.CutPrefix(attachment.Path, "/storage/"); ok && rel != "" {
			_ = storage.Use("public").Delete(ctx, rel)
		}
	}
}
