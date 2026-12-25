package admin

import (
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

	return tabSeparated(fmt.Sprintf("dokter_%d_rm.csv", doctor.ID), rows)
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

	return tabSeparated(fmt.Sprintf("dokter_%d_template_soap.csv", doctor.ID), rows)
}

// tabSeparated keeps the unquoted, tab-delimited layout of the legacy export.
// plainText already removed every tab and line break from the cells.
func tabSeparated(name string, rows [][]string) *web.Response {
	lines := make([]string, 0, len(rows))
	for _, row := range rows {
		lines = append(lines, strings.Join(row, "\t"))
	}

	return web.Attachment(name, strings.NewReader(strings.Join(lines, "\n")+"\n"))
}

func plainText(value *string) string {
	if value == nil {
		return ""
	}
	text := html.UnescapeString(tagPattern.ReplaceAllString(*value, ""))

	return strings.TrimSpace(spacePattern.ReplaceAllString(text, " "))
}
