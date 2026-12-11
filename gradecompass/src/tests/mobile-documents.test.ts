import { normalizeMobileDocumentContent, normalizeMobileDocuments } from '$lib/mobileDocuments';
import { expect, test } from 'bun:test';

test('normalizes mobile document identifiers without mixing them with web tokens', () => {
	const result = normalizeMobileDocuments({
		studentDocuments: {
			studentGU: 'student',
			studentSSY: 'year',
			studentDocumentDatas: [
				{
					documentGU: 'document',
					documentFileName: 'report.pdf',
					documentDate: '8/25/2026',
					documentType: 'Report Card',
					studentGU: 'student',
					documentComment: 'Report'
				}
			]
		}
	});

	expect(result.StudentDocumentDatas.StudentDocumentData?.[0]?._DocumentGU).toBe('mobile:document');
});

test('decodes mobile document content and infers its media type', () => {
	const result = normalizeMobileDocumentContent({
		studentAttachedDocumentData: {
			documentDatas: [{ fileName: 'report.pdf', base64Code: btoa('PDF') }]
		}
	});
	expect(result.contentType).toBe('application/pdf');
	expect(new TextDecoder().decode(result.bytes)).toBe('PDF');
});
