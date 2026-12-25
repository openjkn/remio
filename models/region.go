package models

type Province struct {
	ID   int64  `json:"id"`
	Code string `json:"code"`
	Name string `json:"name"`
}

type Regency struct {
	ID         int64  `json:"id"`
	ProvinceID int64  `json:"province_id"`
	Code       string `json:"code"`
	Name       string `json:"name"`
}
