package medicalrecordlocks

import (
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

func Store(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.LockMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &record, db.Values{"locked": true}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Rekam medis dikunci.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.LockMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &record, db.Values{"locked": false}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Kunci rekam medis dibuka.")

	return web.Back()
}
