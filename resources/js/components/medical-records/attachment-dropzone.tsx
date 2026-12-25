import { router } from '@inertiajs/react';
import { Upload } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/utils';

const accept = '.jpeg,.jpg,.gif,.png,.bmp,.pdf,.xls,.xlsx,.csv,.doc,.docx,.txt,.rtf';

export function AttachmentDropzone({ recordId }: { recordId: number }) {
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    // One file per request, one after another: a new visit would cancel the running one.
    function upload([file, ...rest]: File[]) {
        if (!file) {
            setUploading(false);
            return;
        }
        setUploading(true);
        router.post(
            `/medical-records/${recordId}/attachments`,
            { file },
            {
                preserveScroll: true,
                preserveState: true,
                onError: (failed) => setErrors((current) => [...current, `${file.name}: ${failed.file}`]),
                onFinish: () => upload(rest),
            },
        );
    }

    function start(files: FileList | null) {
        if (!files?.length || uploading) return;
        setErrors([]);
        upload([...files]);
    }

    return (
        <div className="space-y-2">
            <label
                className={cn(
                    'flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground focus-within:border-primary hover:border-primary',
                    dragging && 'border-primary bg-primary/5',
                )}
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    start(e.dataTransfer.files);
                }}
            >
                <Upload className="size-6" />
                {uploading ? 'Mengunggah...' : 'Tarik file ke sini atau klik untuk memilih'}
                <input
                    type="file"
                    multiple
                    accept={accept}
                    disabled={uploading}
                    className="sr-only"
                    onChange={(e) => {
                        start(e.target.files);
                        e.target.value = '';
                    }}
                />
            </label>
            {errors.map((error) => (
                <p key={error} className="text-sm text-destructive">
                    {error}
                </p>
            ))}
        </div>
    );
}
