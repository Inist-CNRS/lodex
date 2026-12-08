import { useMemo } from 'react';
import { Box } from '@mui/material';
import type { AiSearchMessage } from '@lodex/common';
import { renderAnswer } from './renderAnswer';
import { useTypewriter } from './useTypewriter';

type AiSearchAnswerProps = {
    message: AiSearchMessage;
    animate?: boolean;
};

export const AiSearchAnswer = ({ message, animate }: AiSearchAnswerProps) => {
    const revealed = useTypewriter(message.content, !!animate);
    // renderAnswer escapes every text: its output is the only HTML injected
    const html = useMemo(
        () => renderAnswer(revealed, message.documents ?? []),
        [revealed, message.documents],
    );

    return (
        <Box
            aria-live="polite"
            // screen readers wait for the whole answer instead of each word
            aria-busy={revealed !== message.content}
            sx={{
                alignSelf: 'flex-start',
                overflowWrap: 'anywhere',
                '& > :first-of-type': { marginTop: 0 },
                '& > :last-child': { marginBottom: 0 },
                '& .ai-search-citation': {
                    display: 'inline-block',
                    verticalAlign: 'baseline',
                    margin: '0 4px',
                    padding: '0 8px',
                    borderRadius: '12px',
                    bgcolor: 'grey.200',
                    color: 'text.secondary',
                    fontSize: '0.75rem',
                    cursor: 'default',
                },
                '& .ai-search-citation-more': {
                    color: 'text.secondary',
                    fontSize: '0.75rem',
                },
            }}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
};
