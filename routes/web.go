package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/admin"
	"app/handlers/clinics"
	"app/handlers/dashboard"
	"app/handlers/doctors"
	"app/handlers/feedbackreplies"
	"app/handlers/feedbacks"
	"app/handlers/invoices"
	"app/handlers/medicalletters"
	"app/handlers/medicalrecordlocks"
	"app/handlers/medicalrecords"
	"app/handlers/medications"
	"app/handlers/medicationstocks"
	"app/handlers/password"
	"app/handlers/passwords"
	"app/handlers/patients"
	"app/handlers/patientschedules"
	"app/handlers/procedures"
	"app/handlers/profile"
	"app/handlers/registrations"
	"app/handlers/security"
	"app/handlers/sessions"
	"app/handlers/soaptemplates"
	"app/handlers/sociallogin"
	"app/handlers/verification"
	"app/handlers/visitqueues"
	"app/handlers/visits"
	"app/handlers/welcome"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show).Name("home")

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

		route.Get("/medical-records", medicalrecords.Index).Name("medical-records.index")
		route.Get("/medical-records/create", medicalrecords.Create).Name("medical-records.create")
		route.Post("/medical-records", medicalrecords.Store).Name("medical-records.store")
		route.Get("/medical-records/{record}", medicalrecords.Show).Name("medical-records.show")
		route.Get("/medical-records/{record}/edit", medicalrecords.Edit).Name("medical-records.edit")
		route.Patch("/medical-records/{record}", medicalrecords.Update).Name("medical-records.update")
		route.Post("/medical-records/{record}/lock", medicalrecordlocks.Store).Name("medical-records.lock")
		route.Delete("/medical-records/{record}/lock", medicalrecordlocks.Destroy).Name("medical-records.unlock")
		route.Get("/medical-records/{record}/letters/{type}", medicalletters.Show).Name("medical-records.letters.show")

		route.Get("/soap-templates", soaptemplates.Index).Name("soap-templates.index")
		route.Post("/soap-templates", soaptemplates.Store).Name("soap-templates.store")
		route.Delete("/soap-templates/{template}", soaptemplates.Destroy).Name("soap-templates.destroy")

		route.Get("/medications", medications.Index).Name("medications.index")
		route.Post("/medications", medications.Store).Name("medications.store")
		route.Delete("/medications/{medication}", medications.Destroy).Name("medications.destroy")
		route.Post("/medications/{medication}/stocks", medicationstocks.Store).Name("medications.stocks.store")

		route.Get("/procedures", procedures.Index).Name("procedures.index")
		route.Post("/procedures", procedures.Store).Name("procedures.store")
		route.Delete("/procedures/{procedure}", procedures.Destroy).Name("procedures.destroy")

		route.Get("/invoices", invoices.Index).Name("invoices.index")
		route.Get("/invoices/create", invoices.Create).Name("invoices.create")
		route.Post("/invoices", invoices.Store).Name("invoices.store")
		route.Get("/invoices/{invoice}", invoices.Show).Name("invoices.show")

		route.Get("/feedbacks", feedbacks.Index).Name("feedbacks.index")
		route.Post("/feedbacks", feedbacks.Store).Name("feedbacks.store")
		route.Post("/feedbacks/{feedback}/replies", feedbackreplies.Store).Name("feedbacks.replies.store")

		route.Get("/admin", admin.Index).Name("admin.index")
		route.Post("/admin/clinics/{clinic}/topup", admin.Topup).Name("admin.clinics.topup")
		route.Post("/admin/announcements", admin.CreateAnnouncement).Name("admin.announcements.store")
		route.Post("/admin/diagnoses", admin.CreateDiagnosis).Name("admin.diagnoses.store")
		route.Post("/admin/specialists", admin.CreateSpecialist).Name("admin.specialists.store")

		route.Get("/patients", patients.Index).Name("patients.index")
		route.Get("/patients/create", patients.Create).Name("patients.create")
		route.Post("/patients", patients.Store).Name("patients.store")
		route.Get("/patients/{patient}", patients.Show).Name("patients.show")
		route.Get("/patients/{patient}/edit", patients.Edit).Name("patients.edit")
		route.Patch("/patients/{patient}", patients.Update).Name("patients.update")
		route.Delete("/patients/{patient}", patients.Destroy).Name("patients.destroy")
		route.Post("/patients/{patient}/schedules", patientschedules.Store).Name("patients.schedules.store")

		route.Get("/schedules", patientschedules.Index).Name("schedules.index")
		route.Patch("/schedules/{schedule}", patientschedules.Update).Name("schedules.update")
		route.Delete("/schedules/{schedule}", patientschedules.Destroy).Name("schedules.destroy")

		route.Get("/doctors", doctors.Index).Name("doctors.index")
		route.Post("/doctors", doctors.Store).Name("doctors.store")
		route.Delete("/doctors/{member}", doctors.Destroy).Name("doctors.destroy")

		route.Get("/settings/profile", profile.Edit).Name("profile.edit")
		route.Patch("/settings/profile", profile.Update).Name("profile.update")
		route.Post("/settings/profile/avatar", profile.UploadAvatar).Name("profile.avatar")
		route.Delete("/settings/profile", profile.Destroy).Name("profile.destroy")

		route.Get("/settings/password", password.Edit).Name("password.edit")
		route.Put("/settings/password", password.Update).Name("password.update")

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
