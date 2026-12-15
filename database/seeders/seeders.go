package seeders

import (
	"context"
	"database/sql"
	"errors"

	laravel "go.laravel.com"
	"go.laravel.com/model"

	"app/actions"
	"app/database/factories"
	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
}

func database(ctx context.Context) error {
	_, err := model.Query[models.User]().Where("email", "=", "ariefan@remio.local").First(ctx)
	if err == nil {
		return nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return err
	}

	uname := "ariefan"
	user, err := factories.User.Create(ctx, func(u *models.User) {
		u.Name = "Dr. Ariefan"
		u.Username = &uname
		u.Email = "ariefan@remio.local"
		u.Role = models.UserRoleAdmin
	})
	if err != nil {
		return err
	}

	_, err = actions.CreateClinicForUser(ctx, &user, "Klinik Utama REMIO")
	return err
}
