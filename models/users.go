package models

import (
	"context"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

type Users struct {
	auth.ModelUsers[User]
}

func (Users) Find(ctx context.Context, id string) (*User, error) {
	user, err := model.Query[User]().WhereNull("suspended_at").Find(ctx, id)

	return auth.Found(&user, err)
}

func (Users) FindForLogin(ctx context.Context, identifier string) (*User, error) {
	norm := strings.ToLower(strings.TrimSpace(identifier))

	user, err := model.Query[User]().
		WhereNull("suspended_at").
		WhereGroup(func(q *model.Builder[User]) *model.Builder[User] {
			return q.WhereEq("email", norm).OrWhereEq("username", norm)
		}).
		First(ctx)

	return auth.Found(&user, err)
}
