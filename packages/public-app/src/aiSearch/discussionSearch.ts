import type { AiSearchMessage } from '@lodex/common';
import type { StoredDiscussion } from './aiSearchStorage';
import { parseAnswer } from './renderAnswer';
import type { AiSearchDiscussion } from './useAiSearchDiscussion';

export const MIN_QUERY_LENGTH = 2;
export const MAX_RESULTS = 50;
export const EXTRACT_LENGTH = 80;

// one searchable message; title '' when the discussion is untitled
export type SearchEntry = {
    discussionId: string;
    messageId: string;
    title: string;
    text: string; // what the visitor sees, whitespace collapsed to one space
    folded: string; // text lowercased, without diacritics
};

export type ExtractPart = { text: string; match: boolean };

export type DiscussionSearchResult = {
    discussionId: string;
    messageId: string;
    title: string;
    extract: ExtractPart[];
    cutStart: boolean; // text was cut before the extract: show "…"
    cutEnd: boolean;
};

const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

// What the visitor reads of a message, or null when there is nothing to
// search (an answer still pending or failed). Citations and formulas are left
// out, and so are the targets of the links: they are not read.
export const messageSearchText = (message: AiSearchMessage): string | null => {
    if (message.role === 'user') {
        return collapse(message.content);
    }
    if (message.status !== 'done') {
        return null;
    }
    const { tokens } = parseAnswer(message.content, message.documents ?? []);
    const blocks: string[] = [];
    tokens.forEach((token) => {
        if (token.type === 'fence' || token.type === 'code_block') {
            blocks.push(token.content);
        } else if (token.type === 'inline') {
            let text = '';
            (token.children ?? []).forEach((child) => {
                switch (child.type) {
                    case 'text':
                    case 'code_inline':
                        text += child.content;
                        break;
                    case 'softbreak':
                    case 'hardbreak':
                        text += ' ';
                        break;
                }
            });
            blocks.push(text);
        }
    });
    return collapse(blocks.join(' '));
};

const foldChar = (char: string) =>
    char
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();

// Per source character (code point): fold, and remember where each folded
// unit comes from. Slow and memory hungry: only for the results shown.
const foldWithMap = (text: string) => {
    let folded = '';
    const starts: number[] = []; // per folded unit: start of its character in `text`
    const ends: number[] = []; // per folded unit: end (exclusive) of its character
    for (let i = 0; i < text.length; ) {
        const char = String.fromCodePoint(text.codePointAt(i)!);
        const piece = foldChar(char);
        for (let k = 0; k < piece.length; k++) {
            starts.push(i);
            ends.push(i + char.length);
        }
        folded += piece;
        i += char.length;
    }
    return { folded, starts, ends };
};

// a variation selector (the one after an emoji) is a mark that never reorders
const COMBINING_MARK = /(?!\p{Variation_Selector})\p{M}/u;

// The same string as foldWithMap's `folded`, many times faster on long texts.
// Folded whole, a text differs only where a final Σ lowercases to ς, hence the
// σ first, and where marks of the text reorder with those of a decomposed
// character: a text with marks is folded per character.
const fold = (text: string) =>
    COMBINING_MARK.test(text)
        ? foldWithMap(text).folded
        : foldChar(text.replace(/Σ/g, 'σ'));

// The messages of the loaded discussions, in the order of the stored ones
// (newest first). A discussion that is not stored is not this browser's.
export const toSearchEntries = (
    stored: StoredDiscussion[],
    loaded: AiSearchDiscussion[],
): SearchEntry[] => {
    const byId = new Map(
        loaded.map((discussion) => [discussion.discussionId, discussion]),
    );
    return stored.flatMap(({ id, title }) =>
        (byId.get(id)?.messages ?? []).flatMap((message) => {
            const text = messageSearchText(message);
            if (!text) {
                return [];
            }
            return [
                {
                    discussionId: id,
                    messageId: message.id,
                    title,
                    text,
                    folded: fold(text),
                },
            ];
        }),
    );
};

export type TextRange = { start: number; end: number };

// built once per message shown, not again at each keystroke
const foldMaps = new WeakMap<SearchEntry, ReturnType<typeof foldWithMap>>();

const foldMapOf = (entry: SearchEntry) => {
    let map = foldMaps.get(entry);
    if (!map) {
        map = foldWithMap(entry.text);
        foldMaps.set(entry, map);
    }
    return map;
};

// the ranges of a text holding any of the words, sorted and merged
const rangesOf = (
    { folded, starts, ends }: ReturnType<typeof foldWithMap>,
    words: string[],
): TextRange[] => {
    const ranges: TextRange[] = [];
    for (const word of words) {
        let index = folded.indexOf(word);
        while (index !== -1) {
            ranges.push({
                start: starts[index],
                end: ends[index + word.length - 1],
            });
            index = folded.indexOf(word, index + 1);
        }
    }
    ranges.sort((a, b) => a.start - b.start || b.end - a.end);
    const merged: TextRange[] = [];
    ranges.forEach((range) => {
        const last = merged[merged.length - 1];
        if (last && range.start <= last.end) {
            last.end = Math.max(last.end, range.end);
        } else {
            merged.push({ ...range });
        }
    });
    return merged;
};

// the parts of any text (a text node of the page) holding the searched words
export const wordRanges = (text: string, words: string[]): TextRange[] =>
    rangesOf(foldWithMap(text), words);

const isLowSurrogate = (text: string, index: number) => {
    const code = text.charCodeAt(index);
    return code >= 0xdc00 && code <= 0xdfff;
};

const toResult = (
    entry: SearchEntry,
    words: string[],
): DiscussionSearchResult => {
    const { discussionId, messageId, title, text } = entry;
    const ranges = rangesOf(foldMapOf(entry), words);
    const length = Math.min(EXTRACT_LENGTH, text.length);
    const [first] = ranges;
    const centred =
        first.start - Math.floor((length - (first.end - first.start)) / 2);
    let start = Math.max(0, Math.min(centred, text.length - length));
    let end = start + length;
    // never cut a surrogate pair
    if (start > 0 && isLowSurrogate(text, start)) {
        start++;
    }
    if (end < text.length && isLowSurrogate(text, end)) {
        end--;
    }

    const extract: ExtractPart[] = [];
    let cursor = start;
    ranges.forEach((range) => {
        const from = Math.max(range.start, start);
        const to = Math.min(range.end, end);
        if (from >= to) {
            return;
        }
        if (from > cursor) {
            extract.push({ text: text.slice(cursor, from), match: false });
        }
        extract.push({ text: text.slice(from, to), match: true });
        cursor = to;
    });
    if (cursor < end) {
        extract.push({ text: text.slice(cursor, end), match: false });
    }

    return {
        discussionId,
        messageId,
        title,
        extract,
        cutStart: start > 0,
        cutEnd: end < text.length,
    };
};

// what is looked for: the folded words of the query, none when it is too
// short (marks alone, ^^ or ¨¨, fold to nothing)
export const searchWords = (query: string): string[] =>
    query.trim().length < MIN_QUERY_LENGTH
        ? []
        : fold(query).split(/\s+/).filter(Boolean);

// null when there is nothing to look for
export const searchEntries = (
    entries: SearchEntry[],
    query: string,
): {
    results: DiscussionSearchResult[];
    hasMore: boolean;
    words: string[];
} | null => {
    const words = searchWords(query);
    if (!words.length) {
        return null;
    }
    const results: DiscussionSearchResult[] = [];
    for (const entry of entries) {
        if (words.every((word) => entry.folded.includes(word))) {
            results.push(toResult(entry, words));
            // one more than shown, to know there are more
            if (results.length > MAX_RESULTS) {
                break;
            }
        }
    }
    return {
        results: results.slice(0, MAX_RESULTS),
        hasMore: results.length > MAX_RESULTS,
        words,
    };
};
