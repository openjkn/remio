package models

import "time"

type AccessHistory struct {
	ID        int64     `json:"id"`
	User      *string   `json:"user"`
	IPAddress *string   `json:"ip_address"`
	Host      *string   `json:"host"`
	URL       *string   `json:"url"`
	Agent     *string   `json:"agent"`
	TimeAkses time.Time `json:"time_akses"`
}
