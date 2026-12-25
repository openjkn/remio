package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/handlers/simulations"
	"app/jobs"
	"app/listeners"
	"app/middleware/accesslog"
	"app/models"
	"app/policies"
	"app/resources"
	"app/routes"
	"app/services"
)

func Options() laravel.Options {
	return laravel.Options{
		Errors: web.Errors{Render: translateValidationErrors},
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Proxies = []string{"*"}
			m.Web.Append(auth.Session[models.User]{})
			m.Web.Append(accesslog.Record{})

			m.Web.Append(inertia.Middleware{
				Share:          share,
				ErrorPage:      "Error",
				EncryptHistory: true,
			})
		},
		Users: []laravel.UserProvider{laravel.Users[models.User](models.Users{})},
		Views: resources.Views,

		Drivers:    []db.Driver{postgres.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	props := inertia.Props{
		"name":            config.From(r).App.Name,
		"status":          r.Session().Get("status"),
		"socialProviders": services.From(r).SocialProviders,
	}

	user := models.CurrentUser(r)
	if user == nil {
		return props, nil
	}

	sharedUser := *user
	sharedUser.HasPassword = user.AuthPassword() != ""

	canAdmin, err := auth.Can(r, policies.ViewAdminDashboard())
	if err != nil {
		return nil, err
	}

	memberships, err := model.Query[models.ClinicMember]().
		Where("user_id", "=", user.ID).
		With("clinic").
		OrderBy("id").
		Get(r)
	if err != nil {
		return nil, err
	}

	doctorOnly := false
	clinics := make([]models.Clinic, 0, len(memberships))
	var currentClinic *models.Clinic
	for _, m := range memberships {
		if m.Clinic == nil {
			continue
		}
		clinics = append(clinics, *m.Clinic)
		if user.CurrentClinicID != nil && m.Clinic.ID == *user.CurrentClinicID {
			c := *m.Clinic
			currentClinic = &c
			doctorOnly = m.Role == models.ClinicRoleDoctor && !user.IsAdmin()
		}
	}

	props["auth.user"] = sharedUser
	props["auth.currentClinic"] = currentClinic
	props["auth.clinics"] = clinics
	props["auth.can"] = map[string]bool{
		"accessAdmin": canAdmin,
		"viewDoctors": !doctorOnly,
	}
	props["auth.simulating"] = r.Session().Has(simulations.SessionKey)

	return props, nil
}
