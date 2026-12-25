package services

import (
	"context"

	"go.laravel.com/storage"
	"go.laravel.com/web"
)

// PrivateFile displays a file from the default disk. Authorize the visitor first.
func PrivateFile(ctx context.Context, path string) *web.Response {
	response := web.DiskFile(storage.From(ctx), path)
	response.Header.Set("Cache-Control", "private, no-store")

	return response
}
