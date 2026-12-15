package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var MedicalRecord = factory.New(func(fake *factory.Faker) models.MedicalRecord {
	bp := "120/80"
	complaint := "Demam dan batuk"
	assessment := "ISPA"

	return models.MedicalRecord{
		BloodPressure:  &bp,
		ChiefComplaint: &complaint,
		Assessment:     &assessment,
		SpecialtyType:  models.SpecialtyGeneral,
	}
})

var SoapTemplate = factory.New(func(fake *factory.Faker) models.SoapTemplate {
	subj := "Demam 2 hari"
	obj := "Suhu 38C"
	ass := "Observasi febris"
	plan := "Paracetamol 3x500mg"

	return models.SoapTemplate{
		Name:       "Template Demam",
		Subjective: &subj,
		Objective:  &obj,
		Assessment: &ass,
		Plan:       &plan,
	}
})
