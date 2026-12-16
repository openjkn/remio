import { MedicalRecordForm } from '@/components/medical-records/record-form';
import type { MedicalRecordFormProps } from '@/components/medical-records/record-form';

type EditProps = Omit<MedicalRecordFormProps, 'mode'> & { record: NonNullable<MedicalRecordFormProps['record']> };

export default function MedicalRecordsEdit(props: EditProps) {
    return <MedicalRecordForm mode="edit" {...props} />;
}
