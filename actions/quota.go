package actions

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

// RMQuota describes a clinic's visit quota the same way the legacy dashboard
// and medical record guard calculate it.
type RMQuota struct {
	MaxRM        int64
	UsedVisits   int64
	Remaining    int64
	RecordsCount int64
	Full         bool
}

func ClinicRMQuota(ctx context.Context, clinicID int64) (RMQuota, error) {
	clinic, err := model.Find[models.Clinic](ctx, clinicID)
	if err != nil {
		return RMQuota{}, err
	}

	used, err := model.Query[models.Visit]().
		Where("clinic_id", "=", clinicID).
		Count(ctx)
	if err != nil {
		return RMQuota{}, err
	}

	type countRow struct {
		Count int64 `db:"count"`
	}
	row, err := db.SelectOne[countRow](ctx, `
		SELECT COUNT(DISTINCT visit_id) AS count
		FROM medical_records
		WHERE clinic_id = ? AND visit_id IS NOT NULL
	`, clinicID)
	if err != nil {
		return RMQuota{}, err
	}

	return RMQuota{
		MaxRM:        clinic.MaxRM,
		UsedVisits:   int64(used),
		Remaining:    clinic.MaxRM - int64(used),
		RecordsCount: row.Count,
		// Legacy reachMaxRm(): full once records exceed maximum_row.
		Full: row.Count > clinic.MaxRM,
	}, nil
}
