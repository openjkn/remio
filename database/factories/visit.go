package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Visit = factory.New(func(fake *factory.Faker) models.Visit {
	now := fake.Now()

	return models.Visit{
		QueueNumber: 1,
		VisitDate:   now,
		CheckedInAt: &now,
		Status:      models.VisitStatusQueued,
	}
})
