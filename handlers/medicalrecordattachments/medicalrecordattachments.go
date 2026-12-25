package medicalrecordattachments

import (
	"fmt"
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
	"app/services"
)

var allowedExtensions = []string{
	"jpeg", "jpg", "gif", "png", "bmp", "pdf", "xls", "xlsx", "csv", "doc", "docx", "txt", "rtf",
}

type UploadForm struct {
	File *web.Upload `json:"file"`
}

func (f *UploadForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.File, rule.Required, rule.File, rule.Extensions(allowedExtensions...), rule.Max(2048)),
	)
}

func Show(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	attachment, err := model.FromRoute[models.MedicalRecordAttachment](r, "attachment")
	if err != nil {
		return web.Fail(err)
	}
	if attachment.MedicalRecordID != record.ID {
		return web.Abort(http.StatusNotFound)
	}

	return services.PrivateFile(r, attachment.Path)
}

func Store(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UploadForm]()
	if err != nil {
		return web.Fail(err)
	}

	path, err := form.File.Store(r, storage.From(r), fmt.Sprintf("medical-records/%d", record.ID))
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	name := form.File.Name
	mime := form.File.ContentType()
	attachment := models.MedicalRecordAttachment{
		MedicalRecordID: record.ID,
		ClinicID:        record.ClinicID,
		Path:            path,
		OriginalName:    &name,
		Mime:            &mime,
		Size:            form.File.Size,
		UploadedBy:      &user.ID,
	}
	if err := model.Create(r, &attachment); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "File penunjang berhasil diunggah.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	record, err := model.FromRoute[models.MedicalRecord](r, "record")
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, policies.ViewMedicalRecord(&record)); err != nil {
		return web.Fail(err)
	}

	attachment, err := model.FromRoute[models.MedicalRecordAttachment](r, "attachment")
	if err != nil {
		return web.Fail(err)
	}
	if attachment.MedicalRecordID != record.ID {
		return web.Abort(http.StatusNotFound)
	}

	_ = storage.From(r).Delete(r, attachment.Path)
	if err := model.Delete(r, &attachment); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "File penunjang berhasil dihapus.")

	return web.Back()
}
