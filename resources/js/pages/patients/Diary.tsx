import { PaginationBar } from '@/components/common/pagination-bar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/layouts/app/app-layout';
import type { Paginated, Patient, PatientDiary } from '@/types';

const patientAppUrl = 'https://play.google.com/store/apps/details?id=id.gamatutor.pasien.diarypasien';

export default function PatientDiaryIndex({
    patient,
    diaries,
}: {
    patient: Patient;
    diaries: Paginated<PatientDiary>;
}) {
    return (
        <AppLayout
            title="Daftar Diary Pasien"
            breadcrumbs={[
                { title: 'Pasien', href: '/patients' },
                { title: patient.name, href: `/patients/${patient.id}` },
                { title: 'Diary' },
            ]}
        >
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Daftar Diary Pasien</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {diaries.data.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Maaf, Pasien belum pernah menulis pada Diary Pasien. Sarankan Pasien Anda mengunduh{' '}
                            <a
                                href={patientAppUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline"
                            >
                                aplikasi rekmed untuk pasien
                            </a>{' '}
                            untuk komunikasi dengan dokter.
                        </p>
                    ) : (
                        diaries.data.map((diary) => (
                            <article key={diary.id} className="rounded-lg border p-3 text-sm">
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                    <h2 className="font-medium">{diary.title || 'Tanpa judul'}</h2>
                                    <time className="text-xs text-muted-foreground">
                                        {new Date(diary.created_at).toLocaleString('id-ID')}
                                    </time>
                                </div>
                                <p className="mt-1 whitespace-pre-line">{diary.content}</p>
                            </article>
                        ))
                    )}
                    <PaginationBar
                        currentPage={diaries.current_page}
                        lastPage={diaries.last_page}
                        total={diaries.total}
                        from={diaries.from}
                        to={diaries.to}
                        prevPageUrl={diaries.prev_page_url}
                        nextPageUrl={diaries.next_page_url}
                    />
                </CardContent>
            </Card>
        </AppLayout>
    );
}
