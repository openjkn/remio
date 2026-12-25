package feature_test

import (
	"archive/zip"
	"bytes"
	"io"
	"strings"
	"testing"

	"app/services"
)

func TestSpreadsheetKeepsCellsAsText(t *testing.T) {
	workbook, err := services.XLSX([][]string{{"no", "S"}, {"1", "=Demam & <batuk>"}})
	if err != nil {
		t.Fatal(err)
	}
	archive, err := zip.NewReader(bytes.NewReader(workbook), int64(len(workbook)))
	if err != nil {
		t.Fatal(err)
	}
	file, err := archive.Open("xl/worksheets/sheet1.xml")
	if err != nil {
		t.Fatal(err)
	}
	sheet, err := io.ReadAll(file)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(sheet), ">=Demam &amp; &lt;batuk&gt;</t>") {
		t.Fatalf("unexpected sheet: %s", sheet)
	}
}
