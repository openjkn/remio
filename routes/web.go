package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/accesshistory"
	"app/handlers/admin"
	"app/handlers/avatars"
	"app/handlers/clinics"
	"app/handlers/dashboard"
	"app/handlers/diagnoses"
	"app/handlers/doctors"
	"app/handlers/feedbackreplies"
	"app/handlers/feedbacks"
	"app/handlers/help"
	"app/handlers/hpl"
	"app/handlers/invoices"
	"app/handlers/medicalletters"
	"app/handlers/medicalrecordattachments"
	"app/handlers/medicalrecordlocks"
	"app/handlers/medicalrecordprints"
	"app/handlers/medicalrecords"
	"app/handlers/medications"
	"app/handlers/medicationstocks"
	"app/handlers/password"
	"app/handlers/passwords"
	"app/handlers/patientcards"
	"app/handlers/patientdiaries"
	"app/handlers/patientphotos"
	"app/handlers/patientresumes"
	"app/handlers/patients"
	"app/handlers/patientschedules"
	"app/handlers/prescriptions"
	"app/handlers/procedures"
	"app/handlers/profile"
	"app/handlers/registrations"
	"app/handlers/security"
	"app/handlers/sessions"
	"app/handlers/simulations"
	"app/handlers/soaptemplates"
	"app/handlers/sociallogin"
	"app/handlers/terms"
	"app/handlers/userverifications"
	"app/handlers/verification"
	"app/handlers/visitqueues"
	"app/handlers/visits"
	"app/handlers/welcome"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show).Name("home")
	route.Get("/terms", terms.Show).Name("terms")

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store)

		route.Get("/register", registrations.Create).Name("register")
		route.Post("/register", registrations.Store)

		route.Get("/forgot-password", passwords.ShowForgotPassword).Name("password.request")
		route.Post("/forgot-password", passwords.SendResetLink).
			Middleware(middleware.ThrottlePerMinute(6).WithBucket("password-forgot"))
		route.Get("/reset-password/{token}", passwords.ShowResetPassword).Name("password.reset")
		route.Post("/reset-password", passwords.ResetPassword).
			Middleware(middleware.ThrottlePerMinute(6).WithBucket("password-reset"))
	})

	route.Get("/auth/{provider}/redirect", sociallogin.Redirect).Name("social.redirect")
	route.Get("/auth/{provider}/callback", sociallogin.Callback).Name("social.callback")

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")

		route.Get("/email/verify", verification.Notice).Name("verification.notice")
		route.Post("/email/verification-notification", verification.Resend).
			Middleware(middleware.ThrottlePerMinute(6).WithBucket("verification-resend")).
			Name("verification.send")
		route.Get("/email/verify/{id}/{hash}", verification.Verify).
			Middleware(middleware.ThrottlePerMinute(6).WithBucket("verification-verify")).
			Name("verification.verify")

		route.Get("/dashboard", dashboard.Show).Name("dashboard")

		route.Get("/visits", visits.Index).Name("visits.index")
		route.Post("/visits", visits.Store).Name("visits.store")
		route.Delete("/visits/{visit}", visits.Destroy).Name("visits.destroy")
		route.Patch("/visits/{visit}/status", visitqueues.Update).Name("visits.status.update")
		route.Get("/visits/{visit}/prescription", prescriptions.Show).Name("visits.prescription.show")
		route.Patch("/visits/{visit}/prescription", prescriptions.Update).Name("visits.prescription.update")

		route.Get("/medical-records", medicalrecords.Index).Name("medical-records.index")
		route.Get("/medical-records/create", medicalrecords.Create).Name("medical-records.create")
		route.Get("/medical-records/max-rm", medicalrecords.MaxRM).Name("medical-records.max-rm")
		route.Get("/medical-records/backup", medicalrecords.Backup).Name("medical-records.backup")
		route.Get("/patients/{patient}/card", patientcards.Show).Name("patients.card")
		route.Get("/patients/{patient}/diary", patientdiaries.Index).Name("patients.diary")
		route.Get("/hpl/bulanan", hpl.Month).Name("hpl.month")
		route.Get("/hpl/mingguan", hpl.Week).Name("hpl.week")
		route.Post("/medical-records", medicalrecords.Store).Name("medical-records.store")
		route.Get("/medical-records/autocomplete", medicalrecords.Autocomplete).Name("medical-records.autocomplete")
		route.Get("/medical-records/{record}", medicalrecords.Show).Name("medical-records.show")
		route.Get("/medical-records/{record}/edit", medicalrecords.Edit).Name("medical-records.edit")
		route.Patch("/medical-records/{record}", medicalrecords.Update).Name("medical-records.update")
		route.Delete("/medical-records/{record}", medicalrecords.Destroy).Name("medical-records.destroy")
		route.Post("/medical-records/{record}/lock", medicalrecordlocks.Store).Name("medical-records.lock")
		route.Delete("/medical-records/{record}/lock", medicalrecordlocks.Destroy).Name("medical-records.unlock")
		route.Post("/medical-records/{record}/attachments", medicalrecordattachments.Store).Name("medical-records.attachments.store")
		route.Get("/medical-records/{record}/attachments/{attachment}", medicalrecordattachments.Show).Name("medical-records.attachments.show")
		route.Delete("/medical-records/{record}/attachments/{attachment}", medicalrecordattachments.Destroy).Name("medical-records.attachments.destroy")
		route.Get("/medical-records/{record}/print", medicalrecordprints.Show).Name("medical-records.print")
		route.Get("/medical-records/{record}/prescription", medicalrecordprints.Prescription).Name("medical-records.prescription")
		route.Get("/medical-records/{record}/letters/{type}", medicalletters.Show).Name("medical-records.letters.show")

		route.Get("/soap-templates", soaptemplates.Index).Name("soap-templates.index")
		route.Post("/soap-templates", soaptemplates.Store).Name("soap-templates.store")
		route.Patch("/soap-templates/{template}", soaptemplates.Update).Name("soap-templates.update")
		route.Delete("/soap-templates/{template}", soaptemplates.Destroy).Name("soap-templates.destroy")

		route.Get("/medications", medications.Index).Name("medications.index")
		route.Get("/medications/search", medications.Search).Name("medications.search")
		route.Post("/medications", medications.Store).Name("medications.store")
		route.Patch("/medications/{medication}", medications.Update).Name("medications.update")
		route.Delete("/medications/{medication}", medications.Destroy).Name("medications.destroy")
		route.Get("/medications/{medication}/stocks", medicationstocks.Index).Name("medications.stocks.index")
		route.Post("/medications/{medication}/stocks", medicationstocks.Store).Name("medications.stocks.store")

		route.Get("/procedures", procedures.Index).Name("procedures.index")
		route.Post("/procedures", procedures.Store).Name("procedures.store")
		route.Patch("/procedures/{procedure}", procedures.Update).Name("procedures.update")
		route.Delete("/procedures/{procedure}", procedures.Destroy).Name("procedures.destroy")

		route.Get("/invoices", invoices.Index).Name("invoices.index")
		route.Get("/invoices/create", invoices.Create).Name("invoices.create")
		route.Post("/invoices", invoices.Store).Name("invoices.store")
		route.Get("/invoices/{invoice}", invoices.Show).Name("invoices.show")
		route.Delete("/invoices/{invoice}", invoices.Destroy).Name("invoices.destroy")

		route.Get("/diagnoses/search", diagnoses.Search).Name("diagnoses.search")

		route.Get("/feedbacks", feedbacks.Index).Name("feedbacks.index")
		route.Post("/feedbacks", feedbacks.Store).Name("feedbacks.store")
		route.Patch("/feedbacks/{feedback}", feedbacks.Update).Name("feedbacks.update")
		route.Delete("/feedbacks/{feedback}", feedbacks.Destroy).Name("feedbacks.destroy")
		route.Post("/feedbacks/{feedback}/replies", feedbackreplies.Store).Name("feedbacks.replies.store")

		route.Get("/bantuan", help.Show).Name("help")

		route.Get("/admin", admin.Index).Name("admin.index")

		route.Get("/admin/clinics", admin.Clinics).Name("admin.clinics.index")
		route.Post("/admin/clinics", admin.StoreClinic).Name("admin.clinics.store")
		route.Get("/admin/clinics/{clinic}", admin.ShowClinic).Name("admin.clinics.show")
		route.Delete("/admin/clinics/{clinic}/records", admin.ResetClinicRecords).Name("admin.clinics.records.destroy")
		route.Patch("/admin/clinics/{clinic}", admin.UpdateClinic).Name("admin.clinics.update")
		route.Delete("/admin/clinics/{clinic}", admin.DestroyClinic).Name("admin.clinics.destroy")
		route.Post("/admin/clinics/{clinic}/topup", admin.Topup).Name("admin.clinics.topup")

		route.Get("/admin/users", admin.Users).Name("admin.users.index")
		route.Post("/admin/users", admin.StoreUser).Name("admin.users.store")
		route.Patch("/admin/users/{user}", admin.UpdateUser).Name("admin.users.update")
		route.Delete("/admin/users/{user}", admin.DestroyUser).Name("admin.users.destroy")
		route.Post("/admin/users/{user}/verification", userverifications.Store).Name("admin.users.verification.store")

		route.Get("/admin/diagnoses", admin.Diagnoses).Name("admin.diagnoses.index")
		route.Post("/admin/diagnoses", admin.CreateDiagnosis).Name("admin.diagnoses.store")
		route.Patch("/admin/diagnoses/{diagnosis}", admin.UpdateDiagnosis).Name("admin.diagnoses.update")
		route.Delete("/admin/diagnoses/{diagnosis}", admin.DestroyDiagnosis).Name("admin.diagnoses.destroy")

		route.Get("/admin/drug-categories", admin.DrugCategories).Name("admin.drug-categories.index")
		route.Post("/admin/drug-categories", admin.StoreDrugCategory).Name("admin.drug-categories.store")
		route.Patch("/admin/drug-categories/{category}", admin.UpdateDrugCategory).Name("admin.drug-categories.update")
		route.Delete("/admin/drug-categories/{category}", admin.DestroyDrugCategory).Name("admin.drug-categories.destroy")

		route.Get("/admin/doctors", admin.Doctors).Name("admin.doctors.index")
		route.Post("/admin/doctors", admin.StoreDoctor).Name("admin.doctors.store")
		route.Patch("/admin/doctors/{doctor}", admin.UpdateDoctor).Name("admin.doctors.update")
		route.Delete("/admin/doctors/{doctor}", admin.DestroyDoctor).Name("admin.doctors.destroy")

		route.Post("/admin/doctors/{doctor}/simulation", simulations.Store).Name("simulation.store")
		route.Delete("/simulation", simulations.Destroy).Name("simulation.destroy")
		route.Get("/admin/users/{user}/records.xlsx", admin.ExportDoctorRecords).Name("admin.users.records.export")
		route.Get("/admin/users/{user}/soap-templates.xlsx", admin.ExportDoctorTemplates).Name("admin.users.templates.export")

		route.Get("/admin/duplicate-records", admin.DuplicateRecords).Name("admin.duplicate-records.index")
		route.Delete("/admin/duplicate-records", admin.DestroyDuplicateRecords).Name("admin.duplicate-records.destroy")

		route.Get("/admin/specialists", admin.Specialists).Name("admin.specialists.index")
		route.Post("/admin/specialists", admin.CreateSpecialist).Name("admin.specialists.store")
		route.Patch("/admin/specialists/{specialist}", admin.UpdateSpecialist).Name("admin.specialists.update")
		route.Delete("/admin/specialists/{specialist}", admin.DestroySpecialist).Name("admin.specialists.destroy")

		route.Get("/admin/announcements", admin.Announcements).Name("admin.announcements.index")
		route.Post("/admin/announcements", admin.StoreAnnouncement).Name("admin.announcements.store")
		route.Patch("/admin/announcements/{announcement}", admin.UpdateAnnouncement).Name("admin.announcements.update")
		route.Delete("/admin/announcements/{announcement}", admin.DestroyAnnouncement).Name("admin.announcements.destroy")

		route.Get("/patients", patients.Index).Name("patients.index")
		route.Get("/patients/search", patients.Search).Name("patients.search")
		route.Get("/patients/create", patients.Create).Name("patients.create")
		route.Post("/patients", patients.Store).Name("patients.store")
		route.Get("/patients/{patient}", patients.Show).Name("patients.show")
		route.Get("/patients/{patient}/photo", patientphotos.Show).Name("patients.photo")
		route.Get("/patients/{patient}/resume", patientresumes.Show).Name("patients.resume")
		route.Get("/patients/{patient}/edit", patients.Edit).Name("patients.edit")
		route.Patch("/patients/{patient}", patients.Update).Name("patients.update")
		route.Delete("/patients/{patient}", patients.Destroy).Name("patients.destroy")
		route.Post("/patients/{patient}/schedules", patientschedules.Store).Name("patients.schedules.store")

		route.Get("/schedules", patientschedules.Index).Name("schedules.index")
		route.Post("/schedules/{schedule}/queue", patientschedules.AddToQueue).Name("schedules.queue")
		route.Patch("/schedules/{schedule}", patientschedules.Update).Name("schedules.update")
		route.Delete("/schedules/{schedule}", patientschedules.Destroy).Name("schedules.destroy")

		route.Get("/doctors", doctors.Index).Name("doctors.index")
		route.Post("/doctors", doctors.Store).Name("doctors.store")
		route.Patch("/doctors/{member}", doctors.Update).Name("doctors.update")
		route.Delete("/doctors/{member}", doctors.Destroy).Name("doctors.destroy")

		route.Get("/settings/profile", profile.Edit).Name("profile.edit")
		route.Patch("/settings/profile", profile.Update).Name("profile.update")
		route.Get("/settings/profile/avatar", avatars.Show).Name("profile.avatar.show")
		route.Post("/settings/profile/avatar", profile.UploadAvatar).Name("profile.avatar")
		route.Delete("/settings/profile", profile.Destroy).Name("profile.destroy")

		route.Put("/settings/security/password", password.Update).Name("security.password.update")

		route.Get("/settings/access-history", accesshistory.Index).Name("access-history.index")

		route.Get("/settings/security", security.Edit).Name("security.edit")
		route.Post("/settings/security/logout-others", security.DestroyOthers).Name("security.logout-others")

		route.Get("/settings/clinics", clinics.Index).Name("clinics.index")
		route.Post("/settings/clinics", clinics.Store).Name("clinics.store")
		route.Patch("/settings/clinics/{clinic}", clinics.Update).Name("clinics.update")
		route.Post("/settings/clinics/{clinic}/logo", clinics.UploadLogo).Name("clinics.logo")
		route.Post("/settings/clinics/{clinic}/switch", clinics.Switch).Name("clinics.switch")
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
