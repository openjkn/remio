package patientphotos

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
	"app/services"
)

func Show(r *web.Request) *web.Response {
	patient, err := model.FromRoute[models.Patient](r, "patient")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewPatient(&patient)); err != nil {
		return web.Fail(err)
	}
	if patient.PhotoPath == nil || *patient.PhotoPath == "" {
		return web.Abort(http.StatusNotFound)
	}

	return services.PrivateFile(r, *patient.PhotoPath)
}
