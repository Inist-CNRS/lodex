import type { AiSearchDocument, AiSearchMessage } from '@lodex/common';
import { citationsOf } from './renderAnswer';

// the documents the answers of a discussion cite, each once, in reading
// order: the citations are found by the same parser that renders the chips
export const citedDocuments = (
    messages: AiSearchMessage[],
): AiSearchDocument[] => {
    const cited = new Map<string, AiSearchDocument>();
    messages
        .filter(({ role, status }) => role === 'assistant' && status === 'done')
        .forEach(({ content, documents }) =>
            citationsOf(content, documents ?? [])
                .flat()
                .forEach(
                    (document) =>
                        cited.has(document.uri) ||
                        cited.set(document.uri, document),
                ),
        );
    return [...cited.values()];
};
