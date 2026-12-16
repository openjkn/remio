package models

import "time"

const (
	StockTypeIn  = "in"
	StockTypeOut = "out"

	StockReasonAdd        = "add"
	StockReasonAdjustment = "adjustment"
	StockReasonPatient    = "patient"

	InvoiceItemProcedure  = "procedure"
	InvoiceItemMedication = "medication"
)

type DrugCategory struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Medication struct {
	ID            int64      `json:"id"`
	ClinicID      int64      `json:"clinic_id"`
	CategoryID    *int64     `json:"category_id"`
	BrandName     string     `json:"brand_name"`
	GenericName   *string    `json:"generic_name"`
	Manufacturer  *string    `json:"manufacturer"`
	Specification *string    `json:"specification"`
	Dosage        float64    `json:"dosage" db:",default"`
	Packaging     float64    `json:"packaging" db:",default"`
	BuyPrice      int64      `json:"buy_price" db:",default"`
	SellPrice     int64      `json:"sell_price" db:",default"`
	Stock         int        `json:"stock" db:",default"`
	PurchasedAt   *time.Time `json:"purchased_at"`
	ExpiresAt     *time.Time `json:"expires_at"`
	LegacyID      *int64     `json:"-"`
	CreatedAt     time.Time  `json:"created_at"`
	UpdatedAt     time.Time  `json:"updated_at"`

	Category *DrugCategory `json:"category,omitzero" model:"belongs_to"`
}

type MedicationStockLog struct {
	ID           int64     `json:"id"`
	ClinicID     int64     `json:"clinic_id"`
	MedicationID int64     `json:"medication_id"`
	Type         string    `json:"type"`
	Reason       string    `json:"reason"`
	Quantity     int       `json:"quantity"`
	StockBefore  int       `json:"stock_before"`
	Notes        *string   `json:"notes"`
	CreatedBy    *int64    `json:"created_by"`
	LegacyID     *int64    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Procedure struct {
	ID           int64     `json:"id"`
	ClinicID     int64     `json:"clinic_id"`
	Name         string    `json:"name"`
	DoctorFee    int64     `json:"doctor_fee" db:",default"`
	AssistantFee int64     `json:"assistant_fee" db:",default"`
	IsMandatory  bool      `json:"is_mandatory" db:",default"`
	LegacyID     *int64    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type Invoice struct {
	ID              int64     `json:"id"`
	ClinicID        int64     `json:"clinic_id"`
	VisitID         *int64    `json:"visit_id"`
	PatientID       int64     `json:"patient_id"`
	InvoiceNumber   string    `json:"invoice_number"`
	Subtotal        int64     `json:"subtotal"`
	Discount        int64     `json:"discount" db:",default"`
	Total           int64     `json:"total"`
	PaidAmount      int64     `json:"paid_amount"`
	ChangeAmount    int64     `json:"change_amount"`
	PaidAt          time.Time `json:"paid_at"`
	CreatedBy       *int64    `json:"created_by"`
	LegacyNoInvoice *string   `json:"-"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`

	Clinic  *Clinic       `json:"clinic,omitzero" model:"belongs_to"`
	Patient *Patient      `json:"patient,omitzero" model:"belongs_to"`
	Items   []InvoiceItem `json:"items,omitzero" model:"has_many"`
}

type InvoiceItem struct {
	ID         int64     `json:"id"`
	InvoiceID  int64     `json:"invoice_id"`
	ItemType   string    `json:"item_type"`
	ItemID     *int64    `json:"item_id"`
	Name       string    `json:"name"`
	Quantity   float64   `json:"quantity" db:",default"`
	UnitPrice  int64     `json:"unit_price" db:",default"`
	TotalPrice int64     `json:"total_price" db:",default"`
	IsCompound bool      `json:"is_compound" db:",default"`
	LegacyID   *int64    `json:"-"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}
