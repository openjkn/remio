import 'react-image-crop/dist/ReactCrop.css';

import * as React from 'react';
import ReactCrop, {
    centerCrop,
    makeAspectCrop,
    type Crop,
    type PixelCrop,
} from 'react-image-crop';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface ImageCropDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    imageSrc: string | null;
    title: string;
    description?: string;
    circularCrop?: boolean;
    fileName?: string;
    processing?: boolean;
    onConfirm: (file: File) => void;
}

const TARGET_SIZE = 256;
const JPEG_QUALITY = 0.75;

function createCenteredSquareCrop(width: number, height: number): Crop {
    return centerCrop(
        makeAspectCrop({ unit: '%', width: 85 }, 1, width, height),
        width,
        height,
    );
}

async function cropImageToFile(
    image: HTMLImageElement,
    crop: PixelCrop,
    fileName: string,
): Promise<File> {
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    const canvas = document.createElement('canvas');
    canvas.width = TARGET_SIZE;
    canvas.height = TARGET_SIZE;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Canvas 2D context is unavailable.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const sx = Math.max(0, crop.x * scaleX);
    const sy = Math.max(0, crop.y * scaleY);
    const sw = Math.max(1, crop.width * scaleX);
    const sh = Math.max(1, crop.height * scaleY);

    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, TARGET_SIZE, TARGET_SIZE);

    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
            (result) => {
                if (result) {
                    resolve(result);
                } else {
                    reject(new Error('Gagal mengonversi gambar.'));
                }
            },
            'image/jpeg',
            JPEG_QUALITY,
        );
    });

    return new File([blob], fileName, { type: 'image/jpeg' });
}

export function ImageCropDialog({
    open,
    onOpenChange,
    imageSrc,
    title,
    description = 'Sesuaikan area gambar (1:1). Gambar akan disimpan dalam ukuran 256x256 px.',
    circularCrop = false,
    fileName = 'image.jpg',
    processing = false,
    onConfirm,
}: ImageCropDialogProps) {
    const imgRef = React.useRef<HTMLImageElement | null>(null);
    const [crop, setCrop] = React.useState<Crop>();
    const [completedCrop, setCompletedCrop] = React.useState<PixelCrop>();
    const [submitting, setSubmitting] = React.useState(false);

    function handleImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
        const { width, height } = e.currentTarget;
        const initial = createCenteredSquareCrop(width, height);
        setCrop(initial);
    }

    async function handleSave() {
        if (!imgRef.current || !completedCrop) {
            return;
        }
        setSubmitting(true);
        try {
            const file = await cropImageToFile(imgRef.current, completedCrop, fileName);
            onConfirm(file);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                {imageSrc && (
                    <div className="flex max-h-[60vh] items-center justify-center overflow-auto rounded-lg border bg-muted/30 p-2">
                        <ReactCrop
                            crop={crop}
                            onChange={(_, percentCrop) => setCrop(percentCrop)}
                            onComplete={(c) => setCompletedCrop(c)}
                            aspect={1}
                            circularCrop={circularCrop}
                            keepSelection
                        >
                            <img
                                ref={imgRef}
                                src={imageSrc}
                                alt="Pratinjau crop"
                                onLoad={handleImageLoad}
                                className="max-h-[50vh] w-auto object-contain"
                            />
                        </ReactCrop>
                    </div>
                )}

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={submitting || processing}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSave}
                        disabled={!completedCrop || submitting || processing}
                    >
                        {submitting || processing ? 'Menyimpan...' : 'Simpan Gambar'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
