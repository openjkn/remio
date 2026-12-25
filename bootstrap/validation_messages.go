package bootstrap

import (
	"errors"
	"regexp"
	"strings"

	"go.laravel.com/web"
)

// Laravel for Go ships English validation messages only, with no way to swap
// them, so the built-in ones are rewritten before the response is rendered.
var validationMessages = []struct {
	pattern *regexp.Regexp
	text    string
}{
	{regexp.MustCompile(`^The (.+) field is required\.$`), "$1 wajib diisi."},
	{regexp.MustCompile(`^The (.+) field is required when .+\.$`), "$1 wajib diisi."},
	{regexp.MustCompile(`^The (.+) field confirmation does not match\.$`), "Konfirmasi $1 tidak cocok."},
	{regexp.MustCompile(`^The (.+) field must be a valid email address\.$`), "$1 harus berupa alamat email yang valid."},
	{regexp.MustCompile(`^The (.+) field must not be greater than (\S+) characters\.$`), "$1 maksimal $2 karakter."},
	{regexp.MustCompile(`^The (.+) field must be at least (\S+) characters\.$`), "$1 minimal $2 karakter."},
	{regexp.MustCompile(`^The (.+) field must not be greater than (\S+) kilobytes\.$`), "$1 maksimal $2 KB."},
	{regexp.MustCompile(`^The (.+) field must not be greater than (\S+)\.$`), "$1 maksimal $2."},
	{regexp.MustCompile(`^The (.+) field must be at least (\S+)\.$`), "$1 minimal $2."},
	{regexp.MustCompile(`^The (.+) field must not have more than (\S+) items\.$`), "$1 maksimal $2 item."},
	{regexp.MustCompile(`^The (.+) field must have at least (\S+) items\.$`), "$1 minimal $2 item."},
	{regexp.MustCompile(`^The (.+) field must be an image\.$`), "$1 harus berupa gambar."},
	{regexp.MustCompile(`^The (.+) field must be a file\.$`), "$1 harus berupa file."},
	{regexp.MustCompile(`^The (.+) failed to upload\.$`), "$1 gagal diunggah."},
	{regexp.MustCompile(`^The (.+) field must (?:be a file of type|have one of the following extensions): (.+)\.$`), "$1 harus berformat $2."},
	{regexp.MustCompile(`^The (.+) field must be a (?:number|integer)\.$`), "$1 harus berupa angka."},
	{regexp.MustCompile(`^The (.+) field must be an integer\.$`), "$1 harus berupa angka bulat."},
	{regexp.MustCompile(`^The (.+) field must be a valid date\.$`), "$1 harus berupa tanggal yang valid."},
	{regexp.MustCompile(`^The (.+) field must be true or false\.$`), "$1 harus berupa ya atau tidak."},
	{regexp.MustCompile(`^The (.+) field must contain at least one letter\.$`), "$1 harus mengandung huruf."},
	{regexp.MustCompile(`^The (.+) field must contain at least one number\.$`), "$1 harus mengandung angka."},
	{regexp.MustCompile(`^The selected (.+) is invalid\.$`), "$1 yang dipilih tidak valid."},
	{regexp.MustCompile(`^The (.+) has already been taken\.$`), "$1 sudah digunakan."},
	{regexp.MustCompile(`^The (.+) field (?:format )?is invalid\.$`), "Format $1 tidak valid."},
	{regexp.MustCompile(`^The password is incorrect\.$`), "Kata sandi salah."},
	{regexp.MustCompile(`^These credentials do not match our records\.$`), "Email/username atau kata sandi salah."},
}

var fieldLabels = map[string]string{
	"name": "Nama", "username": "Username", "email": "Email", "password": "Kata sandi",
	"password confirmation": "Konfirmasi kata sandi", "current password": "Kata sandi saat ini",
	"login": "Email atau username", "role": "Peran", "phone": "No. telepon", "phone alt": "No. telepon 2",
	"address": "Alamat", "nik": "NIK", "mr": "No. rekam medis", "gender": "Jenis kelamin",
	"birth date": "Tanggal lahir", "occupation": "Pekerjaan", "guardian": "Penanggung jawab",
	"allergies": "Riwayat alergi", "doctor id": "Dokter pemeriksa", "patient id": "Pasien",
	"visit date": "Tanggal kunjungan", "next visit": "Tanggal kunjungan", "agenda": "Agenda",
	"notes": "Catatan", "brand name": "Nama merk", "generic name": "Nama generik",
	"manufacturer": "Pabrikan", "category": "Golongan", "dosage": "Dosis", "packaging": "Kemasan",
	"purchase price": "Harga beli", "selling price": "Harga jual", "stock": "Stok",
	"quantity": "Jumlah", "purchase date": "Tanggal beli", "expiry date": "Tanggal kadaluarsa",
	"anamnesis": "Subyektif", "physical exam": "Obyektif", "assessment": "Assessment", "plan": "Plan",
	"subjective": "Subjective", "objective": "Objective", "title": "Judul", "content": "Isi",
	"body": "Isi", "message": "Pesan", "reply": "Balasan", "status": "Status", "code": "Kode",
	"photo": "Foto", "avatar": "Foto", "logo": "Logo", "file": "File", "attachment": "File penunjang",
	"specialist id": "Spesialis", "clinic id": "Klinik", "amount": "Jumlah bayar", "date": "Tanggal",
	"chief complaint": "Keluhan utama", "terms": "Syarat & Ketentuan", "template name": "Nama template",
}

func translateMessage(message string) string {
	for _, entry := range validationMessages {
		match := entry.pattern.FindStringSubmatchIndex(message)
		if match == nil {
			continue
		}
		var label, rest string
		if len(match) > 2 {
			label = message[match[2]:match[3]]
		}
		if translated, ok := fieldLabels[label]; ok {
			label = translated
		}
		rest = entry.text
		if len(match) > 4 {
			rest = strings.ReplaceAll(rest, "$2", message[match[4]:match[5]])
		}
		rest = strings.ReplaceAll(rest, "$1", label)
		return strings.ToUpper(rest[:1]) + rest[1:]
	}
	return message
}

func translateValidationErrors(_ *web.Request, err error) *web.Response {
	if invalid, ok := errors.AsType[*web.InputError](err); ok {
		for _, field := range invalid.Fields {
			for i, message := range field.Messages {
				field.Messages[i] = translateMessage(message)
			}
		}
	}
	return nil
}
