import type { Documents } from './types/Documents';

export function normalizeMobileDocuments(payload: unknown): Documents {
	const documents = record(record(payload)?.studentDocuments);
	const rows = Array.isArray(documents?.studentDocumentDatas) ? documents.studentDocumentDatas : [];
	return {
		StudentDocumentDatas: {
			StudentDocumentData: rows.flatMap((value) => {
				const item = record(value);
				const id = text(item?.documentGU);
				return id
					? [
							{
								_DocumentGU: `mobile:${id}`,
								_DocumentFileName: text(item?.documentFileName),
								_DocumentDate: text(item?.documentDate),
								_DocumentType: text(item?.documentType),
								_StudentGU: text(item?.studentGU),
								_DocumentComment: text(item?.documentComment, text(item?.documentFileName))
							}
						]
					: [];
			})
		},
		'_xmlns:xsd': '',
		'_xmlns:xsi': '',
		_showDateColumn: String(Boolean(documents?.showDateColumn)),
		_showDocNameColumn: String(Boolean(documents?.showDocNameColumn)),
		_showDocCatColumn: String(Boolean(documents?.showDocCatColumn)),
		_StudentGU: text(documents?.studentGU),
		_StudentSSY: text(documents?.studentSSY)
	};
}

export function normalizeMobileDocumentContent(payload: unknown) {
	const data = record(payload)?.studentAttachedDocumentData;
	const rows = record(data)?.documentDatas;
	const document = Array.isArray(rows) ? record(rows[0]) : undefined;
	const base64 = text(document?.base64Code);
	if (!base64) throw new Error('StudentVUE mobile API returned no document content.');
	const binary = atob(base64);
	const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
	const fileName = text(document?.fileName);
	return { bytes: bytes.buffer, contentType: contentType(fileName) };
}

function contentType(fileName: string) {
	const extension = fileName.split('.').pop()?.toLowerCase();
	return (
		{
			pdf: 'application/pdf',
			png: 'image/png',
			jpg: 'image/jpeg',
			jpeg: 'image/jpeg',
			gif: 'image/gif',
			txt: 'text/plain'
		}[extension ?? ''] ?? 'application/octet-stream'
	);
}

function record(value: unknown) {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined;
}

function text(value: unknown, fallback = '') {
	return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;
}
