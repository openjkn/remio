// Package reference embeds the fixed province and regency lists carried over
// from the legacy application (ref_provinsi and ref_kokab).
package reference

import (
	_ "embed"
	"strings"
)

//go:embed provinces.tsv
var provinces string

//go:embed regencies.tsv
var regencies string

// Provinces returns [code, name] rows.
func Provinces() [][]string { return rows(provinces) }

// Regencies returns [code, province code, name] rows.
func Regencies() [][]string { return rows(regencies) }

func rows(tsv string) [][]string {
	var out [][]string
	for line := range strings.Lines(tsv) {
		if line = strings.TrimRight(line, "\r\n"); line != "" {
			out = append(out, strings.Split(line, "\t"))
		}
	}
	return out
}
