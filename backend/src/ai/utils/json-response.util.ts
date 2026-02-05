const FENCED_JSON_REGEX = /```(?:json)?\s*([\s\S]*?)```/gi;

function removeTrailingCommas(input: string) {
    return input.replace(/,\s*([}\]])/g, '$1');
}

function tryParseJson<T>(candidate: string): T | null {
    try {
        return JSON.parse(candidate) as T;
    } catch {
        try {
            return JSON.parse(removeTrailingCommas(candidate)) as T;
        } catch {
            return null;
        }
    }
}

function extractBalancedJsonCandidate(text: string, openChar: '{' | '[', closeChar: '}' | ']') {
    const start = text.indexOf(openChar);
    if (start < 0) return null;

    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let index = start; index < text.length; index += 1) {
        const char = text[index];

        if (inString) {
            if (escaped) {
                escaped = false;
            } else if (char === '\\') {
                escaped = true;
            } else if (char === '"') {
                inString = false;
            }
            continue;
        }

        if (char === '"') {
            inString = true;
            continue;
        }

        if (char === openChar) {
            depth += 1;
            continue;
        }

        if (char === closeChar) {
            depth -= 1;
            if (depth === 0) {
                return text.slice(start, index + 1);
            }
        }
    }

    return null;
}

function getCandidatesFromResponse(rawText: string) {
    const candidates: string[] = [];
    const trimmed = rawText.trim();

    if (trimmed) {
        candidates.push(trimmed);
    }

    for (const match of rawText.matchAll(FENCED_JSON_REGEX)) {
        if (match[1]?.trim()) {
            candidates.push(match[1].trim());
        }
    }

    const objectCandidate = extractBalancedJsonCandidate(rawText, '{', '}');
    if (objectCandidate) candidates.push(objectCandidate);

    const arrayCandidate = extractBalancedJsonCandidate(rawText, '[', ']');
    if (arrayCandidate) candidates.push(arrayCandidate);

    return candidates;
}

export function parseModelJsonObject<T>(rawText: string): T | null {
    const candidates = getCandidatesFromResponse(rawText);

    for (const candidate of candidates) {
        const parsed = tryParseJson<T>(candidate);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            return parsed;
        }
    }

    return null;
}

export function parseModelJsonArray<T>(rawText: string): T[] | null {
    const candidates = getCandidatesFromResponse(rawText);

    for (const candidate of candidates) {
        const parsed = tryParseJson<T[]>(candidate);
        if (Array.isArray(parsed)) {
            return parsed;
        }
    }

    return null;
}
