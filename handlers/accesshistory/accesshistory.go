package accesshistory

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

type Filter struct {
	Q string `json:"q"`
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filter]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.AccessHistory]().OrderByDesc("time_akses").OrderByDesc("id")
	if q := strings.TrimSpace(filters.Q); q != "" {
		like := "%" + q + "%"
		query = query.WhereGroup(func(b *model.Builder[models.AccessHistory]) *model.Builder[models.AccessHistory] {
			return b.WhereLike("user", like, false).
				OrWhereLike("ip_address", like, false).
				OrWhereLike("url", like, false).
				OrWhereLike("agent", like, false)
		})
	}

	histories, err := query.Paginate(r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("settings/AccessHistory", inertia.Props{
		"histories": histories.WithQueryString(),
		"filters":   filters,
	})
}
