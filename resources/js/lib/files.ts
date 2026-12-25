// Uploads live on a private disk, so they are read through authorized routes.
export function patientPhotoUrl(patient?: { id: number; photo_path?: string | null }): string | undefined {
    if (!patient?.photo_path) return undefined;
    return `/patients/${patient.id}/photo?v=${encodeURIComponent(patient.photo_path)}`;
}

export function avatarUrl(avatar?: string | null): string | undefined {
    if (!avatar) return undefined;
    if (!avatar.startsWith('avatars/')) return avatar;
    return `/settings/profile/avatar?v=${encodeURIComponent(avatar)}`;
}
