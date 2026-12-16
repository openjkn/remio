package diagnoses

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
	query, err := r.Query[SearchQuery]()
	if err != nil {
		return web.Fail(err)
	}
	q := strings.TrimSpace(query.Q)
	if q == "" {
		return web.JSON([]models.Diagnosis{})
	}
	like := "%" + q + "%"
	rows, err := model.Query[models.Diagnosis]().
		WhereGroup(func(b *model.Builder[models.Diagnosis]) *model.Builder[models.Diagnosis] {
			return b.WhereLike("name", like, false).
				OrWhereLike("code", like, false).
				OrWhereLike("root_code", like, false)
		}).
		OrderBy("code").
		Limit(20).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}
	return web.JSON(rows)
}
