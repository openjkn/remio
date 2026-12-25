package actions

import (
	"context"

	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/web"

	"app/models"
)

func Regions(ctx context.Context) ([]models.Province, []models.Regency, error) {
	provinces, err := model.Query[models.Province]().OrderBy("name").Get(ctx)
	if err != nil {
		return nil, nil, err
	}
	regencies, err := model.Query[models.Regency]().OrderBy("name").Get(ctx)
	if err != nil {
		return nil, nil, err
	}

	return provinces, regencies, nil
}

// ResolveRegion checks that the regency belongs to the province. Zero and nil
// IDs both mean "not chosen".
func ResolveRegion(ctx context.Context, provinceID, regencyID *int64) (*int64, *int64, error) {
	if provinceID == nil || *provinceID <= 0 {
		return nil, nil, nil
	}
	exists, err := model.Query[models.Province]().Where("id", "=", *provinceID).Exists(ctx)
	if err != nil {
		return nil, nil, err
	}
	if !exists {
		return nil, nil, invalidField("province_id", "Provinsi tidak ditemukan.")
	}
	if regencyID == nil || *regencyID <= 0 {
		return provinceID, nil, nil
	}
	exists, err = model.Query[models.Regency]().
		Where("id", "=", *regencyID).
		Where("province_id", "=", *provinceID).
		Exists(ctx)
	if err != nil {
		return nil, nil, err
	}
	if !exists {
		return nil, nil, invalidField("regency_id", "Kota/kabupaten tidak sesuai dengan provinsi.")
	}

	return provinceID, regencyID, nil
}

func invalidField(field, message string) error {
	return &web.InputError{Fields: validation.Errors{{Field: field, Messages: []string{message}}}}
}
