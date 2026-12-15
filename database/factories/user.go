package factories

import (
	"fmt"
	"strings"

	"go.laravel.com/factory"

	"app/models"
)

var User = factory.New(func(fake *factory.Faker) models.User {
	password := fake.Password()
	username := strings.ToLower(fmt.Sprintf("%s_%s", fake.Unique().Word(), fake.Word()))

	return models.User{
		Username:        &username,
		Name:            fake.Name(),
		Email:           fake.Unique().Email(),
		EmailVerifiedAt: new(fake.Now()),
		Password:        &password,
		Role:            models.UserRoleMember,
	}
})

func Unverified(_ *factory.Faker, user *models.User) {
	user.EmailVerifiedAt = nil
}

func Admin(_ *factory.Faker, user *models.User) {
	user.Role = models.UserRoleAdmin
}
