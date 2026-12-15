package models

import "time"

type Specialist struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	LegacyID  *int64    `json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
