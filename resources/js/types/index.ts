export interface User {
    id: number;
    username: string | null;
    name: string;
    email: string;
    email_verified_at: string | null;
    provider: string | null;
    avatar: string | null;
    role: 'admin' | 'member' | (string & {});
    current_clinic_id: number | null;
    suspended_at: string | null;
    created_at: string;
    updated_at: string;
    has_password: boolean;
    clinic_role?: string;
    current_clinic?: Clinic | null;
}

export interface Clinic {
    id: number;
    owner_id: number;
    name: string;
    slug: string;
    phone: string | null;
    address: string | null;
    head_of_clinic: string | null;
    logo_path: string | null;
    max_rm: number;
    plan: string;
    created_at: string;
    updated_at: string;
    owner?: User;
}

export interface ClinicOption {
    id: number;
    name: string;
}

export interface Paginated<T> {
    current_page: number;
    data: T[];
    first_page_url: string;
    from: number | null;
    last_page: number;
    last_page_url: string;
    next_page_url: string | null;
    prev_page_url: string | null;
    per_page: number;
    to: number | null;
    total: number;
}

export interface ClinicMember {
    id: number;
    clinic_id: number;
    user_id: number;
    role: 'owner' | 'admin' | 'doctor' | 'staff' | (string & {});
    created_at: string;
    updated_at: string;
    clinic?: Clinic;
    user?: User;
}

export interface Patient {
    id: number;
    clinic_id: number;
    mr: string;
    name: string;
    nik: string | null;
    birth_date: string | null;
    gender: string | null;
    email: string | null;
    address: string | null;
    phone: string | null;
    occupation: string | null;
    guardian_name: string | null;
    allergies: string | null;
    photo_path?: string | null;
    created_at: string;
    updated_at: string;
}

export interface PatientSchedule {
    id: number;
    clinic_id: number;
    patient_id: number;
    agenda: string;
    notes: string | null;
    next_visit: string;
    status: 'scheduled' | 'completed' | 'cancelled' | (string & {});
    created_at: string;
    updated_at: string;
    patient?: Patient;
}

export interface Visit {
    id: number;
    clinic_id: number;
    patient_id: number;
    doctor_id: number | null;
    queue_number: number;
    visit_date: string;
    checked_in_at: string | null;
    completed_at: string | null;
    status: 'queued' | 'examining' | 'pharmacy' | 'billing' | 'completed' | 'cancelled' | (string & {});
    notes: string | null;
    created_at: string;
    updated_at: string;
    patient?: Patient;
    doctor?: User;
}

export interface SoapTemplate {
    id: number;
    clinic_id: number;
    user_id: number | null;
    name: string;
    subjective: string | null;
    objective: string | null;
    assessment: string | null;
    plan: string | null;
}

export interface MedicalRecordDiagnosis {
    id: number;
    medical_record_id: number;
    code: string | null;
    name: string;
    type: 'primary' | 'differential' | (string & {});
}

export interface MedicalRecordProcedure {
    id: number;
    medical_record_id: number;
    procedure_id: number | null;
    name: string;
    procedure?: Procedure;
}

export interface MedicalRecordMedication {
    id: number;
    medical_record_id: number;
    medication_id: number | null;
    name: string;
    quantity: number;
    signa: string | null;
    medication?: Medication;
}

export interface MedicalRecordCompoundItem {
    id: number;
    compound_id: number;
    medication_id: number | null;
    name: string;
    quantity: number;
    medication?: Medication;
}

export interface MedicalRecordCompound {
    id: number;
    medical_record_id: number;
    mf_pulv: number | null;
    signa: string | null;
    items?: MedicalRecordCompoundItem[];
}

export interface MedicalRecordChildMedication {
    id: number;
    medical_record_id: number;
    medication_id: number | null;
    name: string;
    dosage: number;
    packaging: number;
    quantity: number;
    medication?: Medication;
}

export interface MedicalRecordAttachment {
    id: number;
    medical_record_id: number;
    clinic_id: number;
    path: string;
    original_name: string | null;
    mime: string | null;
    size: number;
    uploaded_by: number | null;
    created_at: string;
    updated_at: string;
}

export interface MedicalRecord {
    id: number;
    clinic_id: number;
    visit_id: number | null;
    patient_id: number;
    doctor_id: number | null;
    blood_pressure: string | null;
    heart_rate: number | null;
    respiratory_rate: number | null;
    temperature: number | null;
    weight_kg: number | null;
    height_cm: number | null;
    bmi: number | null;
    chief_complaint: string | null;
    anamnesis: string | null;
    physical_exam: string | null;
    supporting_results: string | null;
    assessment: string | null;
    plan: string | null;
    procedure_notes: string | null;
    follow_up_advice: string | null;
    drug_allergies: string | null;
    specialty_type: 'general' | 'obgyn' | 'pediatric' | 'dental' | (string & {});
    specialty_data: Record<string, unknown> | null;
    locked: boolean;
    created_at: string;
    updated_at: string;
    clinic?: Clinic;
    visit?: Visit;
    patient?: Patient;
    doctor?: User;
    diagnoses?: MedicalRecordDiagnosis[];
    procedures?: MedicalRecordProcedure[];
    medications?: MedicalRecordMedication[];
    compounds?: MedicalRecordCompound[];
    child_medications?: MedicalRecordChildMedication[];
    attachments?: MedicalRecordAttachment[];
}

export interface Medication {
    id: number;
    clinic_id: number;
    category_id?: number | null;
    brand_name: string;
    generic_name: string | null;
    manufacturer: string | null;
    specification?: string | null;
    dosage: number;
    packaging: number;
    buy_price: number;
    sell_price: number;
    stock: number;
    purchased_at?: string | null;
    expires_at: string | null;
    category?: DrugCategory;
}

export interface MedicationStockLog {
    id: number;
    clinic_id: number;
    medication_id: number;
    type: string;
    reason: string;
    quantity: number;
    stock_before: number;
    notes: string | null;
    created_by: number | null;
    created_at: string;
}

export interface Procedure {
    id: number;
    clinic_id: number;
    name: string;
    doctor_fee: number;
    assistant_fee: number;
    is_mandatory: boolean;
}

export interface InvoiceItem {
    id: number;
    invoice_id: number;
    item_type: 'procedure' | 'medication' | (string & {});
    item_id: number | null;
    name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    is_compound: boolean;
}

export interface Invoice {
    id: number;
    clinic_id: number;
    visit_id: number | null;
    patient_id: number;
    invoice_number: string;
    subtotal: number;
    discount: number;
    total: number;
    paid_amount: number;
    change_amount: number;
    paid_at: string;
    clinic?: Clinic;
    patient?: Patient;
    items?: InvoiceItem[];
}

export interface Announcement {
    id: number;
    title: string;
    body: string;
    is_active: boolean;
    created_at: string;
}

export interface FeedbackReply {
    id: number;
    feedback_id: number;
    user_id: number;
    is_admin: boolean;
    message: string;
    created_at: string;
    user?: User;
}

export interface Feedback {
    id: number;
    clinic_id: number | null;
    user_id: number;
    category: string;
    message: string;
    status: string;
    created_at: string;
    user?: User;
    replies?: FeedbackReply[];
}

export interface Diagnosis {
    id: number;
    code: string;
    root_code?: string | null;
    name: string;
}

export interface Specialist {
    id: number;
    name: string;
}

export interface DrugCategory {
    id: number;
    name: string;
}

export interface AccessHistory {
    id: number;
    user: string | null;
    ip_address: string | null;
    host: string | null;
    url: string | null;
    agent: string | null;
    time_akses: string;
}

export interface DoctorProfile {
    id: number;
    user_id: number;
    specialist_id: number | null;
    phone: string | null;
    phone_alt: string | null;
    practice_schedule: string | null;
    alumni: string | null;
    occupation: string | null;
    gender: string | null;
    birth_date: string | null;
    address: string | null;
    province_id: number | null;
    regency_id: number | null;
    photo_path: string | null;
    user?: User;
    specialist?: Specialist;
}

export interface Province {
    id: number;
    code: string;
    name: string;
}

export interface Regency {
    id: number;
    province_id: number;
    code: string;
    name: string;
}

export interface PatientDiary {
    id: number;
    patient_id: number;
    title: string | null;
    content: string | null;
    created_at: string;
    updated_at: string;
}

export interface AuthAbilities {
    accessAdmin: boolean;
    viewDoctors: boolean;
}

export interface AuthContext {
    user?: User | null;
    currentClinic?: Clinic | null;
    clinics?: Clinic[];
    can?: AuthAbilities;
    simulating?: boolean;
}

export interface SharedProps {
    name: string;
    status?: string | null;
    socialProviders?: string[];
    auth?: AuthContext;
    [key: string]: unknown;
}
