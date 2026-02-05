import { parseModelJsonArray, parseModelJsonObject } from './json-response.util';

describe('json-response.util', () => {
    it('parses fenced JSON object', () => {
        const raw = 'Here is the answer:\n```json\n{"eli5":"simple","analogyUsed":"Cinema"}\n```';
        const parsed = parseModelJsonObject<{ eli5: string }>(raw);

        expect(parsed?.eli5).toBe('simple');
    });

    it('parses JSON object with trailing commas', () => {
        const raw = '{"a":1,"b":2,}';
        const parsed = parseModelJsonObject<{ a: number; b: number }>(raw);

        expect(parsed).toEqual({ a: 1, b: 2 });
    });

    it('parses balanced JSON array in wrapped response', () => {
        const raw = 'Generated questions: [{"q":"One"},{"q":"Two"}]\nGood luck!';
        const parsed = parseModelJsonArray<{ q: string }>(raw);

        expect(parsed?.length).toBe(2);
        expect(parsed?.[1].q).toBe('Two');
    });
});
