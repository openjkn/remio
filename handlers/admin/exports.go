package admin

import (
	"bytes"
	"fmt"
	"html"
	"regexp"
	"strconv"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/policies"
	"app/services"
)

var (
	tagPattern   = regexp.MustCompile(`<[^>]*>`)
	spacePattern = regexp.MustCompile(`\s+`)
)

func ExportDoctorRecords(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}
	doctor, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	records, err := model.Query[models.MedicalRecord]().Where("doctor_id", "=", doctor.ID).OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	location := date.Now(r).Location()
	rows := [][]string{{"no", "S", "O", "A", "P", "waktu"}}
	for i, record := range records {
		rows = append(rows, []string{
			strconv.Itoa(i + 1),
			plainText(record.Anamnesis),
			plainText(record.PhysicalExam),
			plainText(record.Assessment),
			plainText(record.Plan),
			record.CreatedAt.In(location).Format("02-01-2006 15:04"),
		})
	}

	return spreadsheet(fmt.Sprintf("dokter_%d_rm.xlsx", doctor.ID), rows)
}

func ExportDoctorTemplates(r *web.Request) *web.Response {
	if err := auth.Authorize(r, policies.ViewAdminDashboard()); err != nil {
		return web.Fail(err)
	}
	doctor, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}
	templates, err := model.Query[models.SoapTemplate]().Where("user_id", "=", doctor.ID).OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	rows := [][]string{{"no", "nama", "S", "O", "A", "P"}}
	for i, tpl := range templates {
		rows = append(rows, []string{
			strconv.Itoa(i + 1),
			plainText(&tpl.Name),
			plainText(tpl.Subjective),
			plainText(tpl.Objective),
			plainText(tpl.Assessment),
			plainText(tpl.Plan),
		})
	}

	return spreadsheet(fmt.Sprintf("dokter_%d_template_soap.xlsx", doctor.ID), rows)
}

func spreadsheet(name string, rows [][]string) *web.Response {
	workbook, err := services.XLSX(rows)
	if err != nil {
		return web.Fail(err)
	}

	return web.Attachment(name, bytes.NewReader(workbook))
}

func plainText(value *string) string {
	if value == nil {
		return ""
	}
	text := html.UnescapeString(tagPattern.ReplaceAllString(*value, ""))

	return strings.TrimSpace(spacePattern.ReplaceAllString(text, " "))
}
