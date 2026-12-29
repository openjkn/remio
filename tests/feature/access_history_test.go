package feature_test

import (
	"strings"
	"testing"

	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestAccessHistoryHidesSingleUseSecrets(t *testing.T) {
	client := tests.New(t)

	client.Get("/reset-password/rahasia-reset?email=a@example.com")
	client.Get("/auth/google/callback?code=rahasia-kode&state=rahasia-state")

	histories, err := model.Query[models.AccessHistory]().OrderBy("id").Get(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if len(histories) != 2 {
		t.Fatalf("expected 2 entries, got %d", len(histories))
	}
	for _, history := range histories {
		if strings.Contains(*history.URL, "rahasia") {
			t.Errorf("secret was recorded: %s", *history.URL)
		}
	}
}

func TestAccessHistoryNamesAccountsWithoutUsernameByEmail(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User, func(u *models.User) {
		u.Username = nil
	})

	client.ActingAs(&user).Get("/dashboard")

	history, err := model.Query[models.AccessHistory]().OrderByDesc("id").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if history.User == nil || *history.User != user.Email {
		t.Fatalf("unexpected user: %v", history.User)
	}
}
