package services

import (
	"bytes"
	"context"
	"fmt"
	"image"
	"image/color"
	"image/jpeg"
	_ "image/png"
	"strings"
	"time"

	"go.laravel.com/storage"
	"go.laravel.com/web"
)

const (
	avatarTargetSize  = 256
	avatarJPEGQuality = 75
)

// StoreSquareJPEG stores a resized copy of the image on the public disk and returns its public URL.
func StoreSquareJPEG(ctx context.Context, upload *web.Upload, directory, prefix, oldURL string) (string, error) {
	disk := storage.Use("public")
	oldPath, _ := strings.CutPrefix(oldURL, "/storage/")
	path, err := putSquareJPEG(ctx, disk, upload, directory, prefix, oldPath)
	if err != nil {
		return "", err
	}

	url, err := disk.URL(ctx, path)
	if err != nil {
		return "/storage/" + path, nil
	}

	return url, nil
}

// StorePrivateSquareJPEG stores a resized copy of the image on the default disk and returns its path.
func StorePrivateSquareJPEG(ctx context.Context, upload *web.Upload, directory, prefix, oldPath string) (string, error) {
	return putSquareJPEG(ctx, storage.From(ctx), upload, directory, prefix, oldPath)
}

// putSquareJPEG center-crops and resizes an image to 256x256, encodes it as JPEG
// at 75% quality, stores it, and removes the file it replaces.
func putSquareJPEG(ctx context.Context, disk *storage.Disk, upload *web.Upload, directory, prefix, oldPath string) (string, error) {
	f, err := upload.Open()
	if err != nil {
		return "", err
	}
	defer f.Close()

	src, _, err := image.Decode(f)
	if err != nil {
		return "", fmt.Errorf("decode image: %w", err)
	}

	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, resizeSquareBilinear(src, avatarTargetSize), &jpeg.Options{Quality: avatarJPEGQuality}); err != nil {
		return "", fmt.Errorf("encode jpeg: %w", err)
	}

	directory = strings.Trim(directory, "/")
	path := fmt.Sprintf("%s/%s_%d.jpg", directory, prefix, time.Now().UnixNano())
	if err := disk.Put(ctx, path, buf.Bytes()); err != nil {
		return "", fmt.Errorf("store file: %w", err)
	}

	if strings.HasPrefix(oldPath, directory+"/") && oldPath != path {
		_ = disk.Delete(ctx, oldPath)
	}

	return path, nil
}

func resizeSquareBilinear(src image.Image, size int) *image.RGBA {
	b := src.Bounds()
	w, h := b.Dx(), b.Dy()
	side := min(w, h)
	if side <= 0 {
		return image.NewRGBA(image.Rect(0, 0, size, size))
	}

	ox := b.Min.X + (w-side)/2
	oy := b.Min.Y + (h-side)/2

	dst := image.NewRGBA(image.Rect(0, 0, size, size))
	scale := float64(side) / float64(size)

	for dy := range size {
		sy := float64(oy) + (float64(dy)+0.5)*scale - 0.5
		y0 := max(oy, min(int(sy), oy+side-1))
		y1 := min(y0+1, oy+side-1)
		wy := sy - float64(y0)
		if wy < 0 {
			wy = 0
		}

		for dx := range size {
			sx := float64(ox) + (float64(dx)+0.5)*scale - 0.5
			x0 := max(ox, min(int(sx), ox+side-1))
			x1 := min(x0+1, ox+side-1)
			wx := sx - float64(x0)
			if wx < 0 {
				wx = 0
			}

			c00 := color.NRGBAModel.Convert(src.At(x0, y0)).(color.NRGBA)
			c10 := color.NRGBAModel.Convert(src.At(x1, y0)).(color.NRGBA)
			c01 := color.NRGBAModel.Convert(src.At(x0, y1)).(color.NRGBA)
			c11 := color.NRGBAModel.Convert(src.At(x1, y1)).(color.NRGBA)

			r := bilerp(c00.R, c10.R, c01.R, c11.R, wx, wy)
			g := bilerp(c00.G, c10.G, c01.G, c11.G, wx, wy)
			bl := bilerp(c00.B, c10.B, c01.B, c11.B, wx, wy)
			a := bilerp(c00.A, c10.A, c01.A, c11.A, wx, wy)

			// Composite transparent pixels over white for clean JPEG output.
			alpha := float64(a) / 255.0
			outR := uint8(float64(r)*alpha + 255.0*(1.0-alpha))
			outG := uint8(float64(g)*alpha + 255.0*(1.0-alpha))
			outB := uint8(float64(bl)*alpha + 255.0*(1.0-alpha))

			dst.SetRGBA(dx, dy, color.RGBA{R: outR, G: outG, B: outB, A: 255})
		}
	}

	return dst
}

func bilerp(c00, c10, c01, c11 uint8, wx, wy float64) uint8 {
	top := float64(c00)*(1-wx) + float64(c10)*wx
	bot := float64(c01)*(1-wx) + float64(c11)*wx
	v := top*(1-wy) + bot*wy
	if v < 0 {
		return 0
	}
	if v > 255 {
		return 255
	}
	return uint8(v + 0.5)
}
