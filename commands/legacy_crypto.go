package commands

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"strings"
	"unicode/utf8"
)

type legacyDecrypter struct {
	key      string
	ivSecret string
}

// Decrypt peels every layer: the legacy app sometimes encrypted an already
// encrypted value again.
func (d legacyDecrypter) Decrypt(value string) string {
	for {
		next := d.decryptOnce(value)
		if next == value {
			return value
		}
		value = next
	}
}

func (d legacyDecrypter) decryptOnce(value string) string {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" || d.key == "" {
		return value
	}

	outer, err := base64.StdEncoding.DecodeString(trimmed)
	if err != nil {
		return value
	}
	inner, err := base64.StdEncoding.DecodeString(string(outer))
	if err != nil {
		inner = outer
	}

	keyDigest := sha256.Sum256([]byte(d.key))
	ivDigest := sha256.Sum256([]byte(d.ivSecret))
	key := []byte(hex.EncodeToString(keyDigest[:]))[:32]
	iv := []byte(hex.EncodeToString(ivDigest[:]))[:16]

	block, err := aes.NewCipher(key)
	if err != nil || len(inner) == 0 || len(inner)%aes.BlockSize != 0 {
		return value
	}
	plain := make([]byte, len(inner))
	cipher.NewCBCDecrypter(block, iv).CryptBlocks(plain, inner)

	pad := int(plain[len(plain)-1])
	if pad <= 0 || pad > aes.BlockSize || pad > len(plain) {
		return value
	}
	for _, b := range plain[len(plain)-pad:] {
		if int(b) != pad {
			return value
		}
	}
	plain = plain[:len(plain)-pad]
	if !utf8.Valid(plain) {
		return value
	}

	return string(plain)
}

func legacyDecrypterFromEnv() legacyDecrypter {
	return legacyDecrypter{
		key:      firstEnv("LEGACY_KUNCI_INGGRIS", "LEGACY_ENC_KEY"),
		ivSecret: firstEnv("LEGACY_KUNCI_SEREP", "LEGACY_ENC_IV_KEY"),
	}
}
