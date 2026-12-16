import { MedicalRecordForm } from '@/components/medical-records/record-form';
import type { MedicalRecordFormProps } from '@/components/medical-records/record-form';

type CreateProps = Omit<MedicalRecordFormProps, 'mode' | 'record'>;

export default function MedicalRecordsCreate(props: CreateProps) {
    return <MedicalRecordForm mode="create" {...props} />;
}
