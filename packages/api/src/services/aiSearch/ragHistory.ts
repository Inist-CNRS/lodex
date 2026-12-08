import type { AiSearchMessage } from '@lodex/common';

export type RagTurn = { role: 'user' | 'assistant'; content: string };

/**
 * The history sent to the RAG services: the questions that got an answer,
 * each followed by it. A question whose answer failed or is still pending is
 * left out: the visitor never saw an answer to it.
 * Only the last maxTurns turns are kept: the whole history goes into the LLM
 * prompts with each question, and a long discussion would exceed their context.
 */
export const toRagHistory = (
    messages: AiSearchMessage[],
    maxTurns: number,
): RagTurn[] =>
    messages
        .flatMap<RagTurn>((message, index) => {
            const answer = messages[index + 1];
            return message.role === 'user' &&
                answer?.role === 'assistant' &&
                answer.status === 'done'
                ? [
                      { role: 'user', content: message.content },
                      { role: 'assistant', content: answer.content },
                  ]
                : [];
        })
        .slice(-2 * maxTurns);
