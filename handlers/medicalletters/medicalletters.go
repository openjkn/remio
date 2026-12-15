package medicalletters

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
)

var letterTitles = map[string]string{
	"sehat":                "Surat Keterangan Sehat",
	"sakit":                "Surat Keterangan Sakit",
	"rujukan":              "Surat Rujukan",
	"pengantar-rujukan":    "Surat Pengantar Rujukan",
	"keterangan-diagnosis": "Surat Keterangan Diagnosis",
	"pernyataan-medis":     "Surat Pernyataan Medis",
	"layak-terbang":        "Surat Keterangan Layak Terbang",
}

func Show(r *web.Request) *web.Response {
	letterType := r.PathValue("type")
	title, ok := letterTitles[letterType]
	if !ok {
		return web.Abort(http.StatusNotFound)
	}

	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	if err := model.Load(r, &record, "patient", "doctor", "clinic", "diagnoses"); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("medical-records/Letter", inertia.Props{
		"record":     record,
		"letterType": letterType,
		"title":      title,
	})
}
