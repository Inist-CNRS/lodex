import type { AiSearchMessage } from '@lodex/common';
import { toRagHistory } from './ragHistory';

const createdAt = new Date('2026-12-07T10:00:00Z');
const user = (content: string): AiSearchMessage => ({
    id: content,
    role: 'user',
    content,
    createdAt,
});
const assistant = (
    content: string,
    status: AiSearchMessage['status'] = 'done',
): AiSearchMessage => ({
    id: content,
    role: 'assistant',
    content,
    status,
    documents: [{ uri: 'uid:/aaa', title: 'A' }],
    createdAt,
});

describe('toRagHistory', () => {
    it('is empty for a new discussion', () => {
        expect(toRagHistory([], 5)).toEqual([]);
    });

    it('keeps each answered question with its answer, as role and content', () => {
        expect(
            toRagHistory(
                [
                    user('Q1'),
                    assistant('A1 [uid:/aaa]'),
                    user('Q2'),
                    assistant('A2'),
                ],
                5,
            ),
        ).toEqual([
            { role: 'user', content: 'Q1' },
            { role: 'assistant', content: 'A1 [uid:/aaa]' },
            { role: 'user', content: 'Q2' },
            { role: 'assistant', content: 'A2' },
        ]);
    });

    it('leaves out a question whose answer failed or is pending', () => {
        expect(
            toRagHistory(
                [
                    user('Q1'),
                    { ...assistant('', 'error'), error: 'failed' },
                    user('Q2'),
                    assistant('A2'),
                    user('Q3'),
                    assistant('', 'pending'),
                ],
                5,
            ),
        ).toEqual([
            { role: 'user', content: 'Q2' },
            { role: 'assistant', content: 'A2' },
        ]);
    });

    it('keeps only the last answered turns', () => {
        expect(
            toRagHistory(
                [
                    user('Q1'),
                    assistant('A1'),
                    user('Q2'),
                    assistant('A2'),
                    user('Q3'),
                    { ...assistant('', 'error'), error: 'failed' },
                ],
                1,
            ),
        ).toEqual([
            { role: 'user', content: 'Q2' },
            { role: 'assistant', content: 'A2' },
        ]);
    });
});
