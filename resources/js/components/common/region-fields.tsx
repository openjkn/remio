import { useState } from 'react';

import { FormField } from '@/components/common/form-field';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import type { DoctorProfile, Province, Regency } from '@/types';

interface RegionFieldsProps {
    provinces: Province[];
    regencies: Regency[];
    profile?: DoctorProfile | null;
    errors: Record<string, string | undefined>;
}

export function RegionFields({ provinces, regencies, profile, errors }: RegionFieldsProps) {
    const [provinceId, setProvinceId] = useState(profile?.province_id ? String(profile.province_id) : '');
    const [regencyId, setRegencyId] = useState(profile?.regency_id ? String(profile.regency_id) : '');

    return (
        <>
            <FormField label="Provinsi" htmlFor="province_id" error={errors.province_id}>
                <NativeSelect
                    id="province_id"
                    name="province_id"
                    className="w-full"
                    value={provinceId}
                    onChange={(e) => {
                        setProvinceId(e.target.value);
                        setRegencyId('');
                    }}
                >
                    <NativeSelectOption value="">-- Pilih Provinsi --</NativeSelectOption>
                    {provinces.map((p) => (
                        <NativeSelectOption key={p.id} value={p.id}>
                            {p.name}
                        </NativeSelectOption>
                    ))}
                </NativeSelect>
            </FormField>
            <FormField label="Kota / Kabupaten" htmlFor="regency_id" error={errors.regency_id}>
                <NativeSelect
                    id="regency_id"
                    name="regency_id"
                    className="w-full"
                    value={regencyId}
                    disabled={!provinceId}
                    onChange={(e) => setRegencyId(e.target.value)}
                >
                    <NativeSelectOption value="">-- Pilih Kota --</NativeSelectOption>
                    {regencies
                        .filter((r) => String(r.province_id) === provinceId)
                        .map((r) => (
                            <NativeSelectOption key={r.id} value={r.id}>
                                {r.name}
                            </NativeSelectOption>
                        ))}
                </NativeSelect>
            </FormField>
        </>
    );
}
