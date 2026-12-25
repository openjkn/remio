package avatars

import (
	"net/http"
	"strings"

	"go.laravel.com/web"

	"app/models"
	"app/services"
)

// Show serves the signed-in user's own uploaded avatar.
func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.Avatar == nil || !strings.HasPrefix(*user.Avatar, "avatars/") {
		return web.Abort(http.StatusNotFound)
	}

	return services.PrivateFile(r, *user.Avatar)
}
