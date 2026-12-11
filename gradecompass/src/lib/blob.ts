const signatures: Array<{ bytes: number[]; mime: string }> = [
	{ bytes: [0x25, 0x50, 0x44, 0x46], mime: 'application/pdf' },
	{ bytes: [0x89, 0x50, 0x4e, 0x47], mime: 'image/png' },
	{ bytes: [0xff, 0xd8, 0xff], mime: 'image/jpeg' },
	{ bytes: [0x47, 0x49, 0x46, 0x38], mime: 'image/gif' },
	{ bytes: [0x50, 0x4b, 0x03, 0x04], mime: 'application/zip' }
];

function base64ToBytes(base64: string) {
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);

	for (let i = 0; i < binary.length; i += 1) {
		bytes[i] = binary.charCodeAt(i);
	}

	return bytes;
}

function detectMimeType(bytes: Uint8Array) {
	return signatures.find((signature) =>
		signature.bytes.every((byte, index) => bytes[index] === byte)
	)?.mime;
}

export function getBlobURLFromBase64String(base64: string) {
	const bytes = base64ToBytes(base64);
	const mimeType = detectMimeType(bytes);

	if (mimeType === undefined) throw new Error('Could not determine MIME type');

	return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}
