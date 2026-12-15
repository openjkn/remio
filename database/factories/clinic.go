package factories

import (
	"fmt"

	"go.laravel.com/factory"

	"app/models"
)

var Clinic = factory.New(func(fake *factory.Faker) models.Clinic {
	name := fake.Company()

	return models.Clinic{
		Name: name,
		Slug: fmt.Sprintf("clinic-%s", fake.Unique().Word()),
		Plan: "free",
	}
})
