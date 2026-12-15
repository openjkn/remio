package factories

import (
	"fmt"
	"strings"
	"time"

	"go.laravel.com/factory"

	"app/models"
)

var Patient = factory.New(func(fake *factory.Faker) models.Patient {
	gender := "Laki-Laki"
	phone := fake.PhoneNumber()
	address := fake.Sentence()

	return models.Patient{
		MR:      fmt.Sprintf("RM-%s", strings.ToUpper(fake.Unique().Word())),
		Name:    fake.Name(),
		Gender:  &gender,
		Phone:   &phone,
		Address: &address,
	}
})

var PatientSchedule = factory.New(func(fake *factory.Faker) models.PatientSchedule {
	return models.PatientSchedule{
		Agenda:    "Kontrol Ulang",
		NextVisit: fake.Now().Add(7 * 24 * time.Hour),
		Status:    models.ScheduleStatusScheduled,
	}
})
