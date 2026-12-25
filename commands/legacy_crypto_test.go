package commands

import "testing"

func TestLegacyDecrypterMatchesPHPDoubleBase64AES(t *testing.T) {
	// Fixture generated with PHP:
	// $key = hash('sha256', 'testkey');
	// $iv = substr(hash('sha256', 'testiv'), 0, 16);
	// base64_encode(openssl_encrypt('Pasien sehat 120/80', 'AES-256-CBC', $key, 0, $iv));
	const fixture = "dHNmbkd0WHJ3TXFickp1NVNGdUVRYXl4cTJoRUdETGE1QXR0NGs5UTJrcz0="

	got := (legacyDecrypter{key: "testkey", ivSecret: "testiv"}).Decrypt(fixture)
	if got != "Pasien sehat 120/80" {
		t.Fatalf("unexpected decrypted value: %q", got)
	}

	// Missing key or plain value should be returned unchanged.
	if got := (legacyDecrypter{}).Decrypt("plain"); got != "plain" {
		t.Fatalf("expected plain passthrough, got %q", got)
	}
	if got := (legacyDecrypter{key: "testkey", ivSecret: "testiv"}).Decrypt("plain text"); got != "plain text" {
		t.Fatalf("expected undecryptable passthrough, got %q", got)
	}

	// Encrypted twice by the legacy app, generated the same way as the fixture above.
	const layered = "YTdBN0xJUVVyOFBtT2x4NjhJNk8xMDJSNms2SGlTTFhSUElWQ2ZqSWV4UW8xelQvZGlYcjlJNHdQMi9Ra2hwNlZjYUxjeXRjQ2NBWWJsYWJwME4zcnc9PQ=="
	if got := (legacyDecrypter{key: "testkey", ivSecret: "testiv"}).Decrypt(layered); got != "Pasien sehat 120/80" {
		t.Fatalf("unexpected layered value: %q", got)
	}
}
