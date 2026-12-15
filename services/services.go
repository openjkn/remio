package services

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	SocialProviders []string
}

func New(env *config.Env, app *laravel.App) Services {
	var providers []string
	if env.String("GOOGLE_CLIENT_ID", "") != "" {
		providers = append(providers, "google")
	}
	if env.String("GITHUB_CLIENT_ID", "") != "" {
		providers = append(providers, "github")
	}
	if env.String("MICROSOFT_CLIENT_ID", "") != "" {
		providers = append(providers, "microsoft")
	}

	return Services{
		SocialProviders: providers,
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
