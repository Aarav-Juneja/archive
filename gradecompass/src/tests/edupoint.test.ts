import { decode } from '$lib/server/edupoint';
import { expect, test } from 'bun:test';

test('decodes nested mail entities', () => {
	expect(decode('Fish &amp; Chips &amp;amp; sauce &lt;3')).toBe('Fish & Chips & sauce <3');
});

test('decodes numeric mail entities once', () => {
	expect(decode('&#x26; &#38; &#39;')).toBe("& & '");
});
