package models

import "time"

type Announcement struct {
	ID        int64     `json:"id"`
	Title     string    `json:"title"`
	Body      string    `json:"body"`
	IsActive  bool      `json:"is_active" db:",default"`
	CreatedBy *int64    `json:"created_by"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Feedback struct {
	ID        int64     `json:"id"`
	ClinicID  *int64    `json:"clinic_id"`
	UserID    int64     `json:"user_id"`
	Category  string    `json:"category"`
	Message   string    `json:"message"`
	Status    string    `json:"status" db:",default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	User    *User           `json:"user,omitzero" model:"belongs_to"`
	Replies []FeedbackReply `json:"replies,omitzero" model:"has_many"`
}

type FeedbackReply struct {
	ID         int64     `json:"id"`
	FeedbackID int64     `json:"feedback_id"`
	UserID     int64     `json:"user_id"`
	IsAdmin    bool      `json:"is_admin" db:",default"`
	Message    string    `json:"message"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`

	User *User `json:"user,omitzero" model:"belongs_to"`
}
