package medications

import (
	"strings"

	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type SearchQuery struct {
	Q string `json:"q"`
}

func Search(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.CurrentClinicID == nil {
		return web.JSON([]models.Medication{})
	}
	query, err := r.Query[SearchQuery]()
	if err != nil {
		return web.Fail(err)
	}
	q := strings.TrimSpace(query.Q)
	if q == "" {
		return web.JSON([]models.Medication{})
	}
	like := "%" + q + "%"
	rows, err := model.Query[models.Medication]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		WhereGroup(func(b *model.Builder[models.Medication]) *model.Builder[models.Medication] {
			return b.WhereLike("brand_name", like, false).
				OrWhereLike("generic_name", like, false).
				OrWhereLike("manufacturer", like, false)
		}).
		OrderBy("brand_name").
		Limit(20).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(rows)
}
