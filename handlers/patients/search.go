package patients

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
		return web.JSON([]models.Patient{})
	}
	query, err := r.Query[SearchQuery]()
	if err != nil {
		return web.Fail(err)
	}
	q := strings.TrimSpace(query.Q)
	if q == "" {
		return web.JSON([]models.Patient{})
	}
	like := "%" + q + "%"
	rows, err := model.Query[models.Patient]().
		Where("clinic_id", "=", *user.CurrentClinicID).
		WhereGroup(func(b *model.Builder[models.Patient]) *model.Builder[models.Patient] {
			return b.WhereLike("mr", like, false).
				OrWhereLike("name", like, false).
				OrWhereLike("address", like, false)
		}).
		OrderBy("name").
		Limit(20).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(rows)
}
