import { Box, Typography, alpha, type Theme } from '@mui/material';
import type { AiSearchMessage } from '@lodex/common';
import { AiSearchAnswer } from './AiSearchAnswer';
import { AiSearchDebugCalls } from './AiSearchDebugCalls';
import { AiSearchThinking } from './AiSearchThinking';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

const formatTime = (
    createdAt: AiSearchMessage['createdAt'],
    locale: string,
) => {
    const date = new Date(createdAt);
    return Number.isNaN(date.getTime())
        ? ''
        : date.toLocaleTimeString(locale, {
              hour: '2-digit',
              minute: '2-digit',
          });
};

// a column too: the alignSelf of each message still puts the questions on
// the right and the answers on the left. The highlight of a message found by
// the search (only where the words found cannot be) shows at once and fades
// out when removed (a media query: the page is server-rendered)
const messageBox = (theme: Theme) => ({
    display: 'flex',
    flexDirection: 'column',
    borderRadius: '12px',
    '@media (prefers-reduced-motion: no-preference)': {
        transition: 'background-color 600ms',
    },
    // the words found are highlighted instead, where the browser can
    '@supports not selector(::highlight(a))': {
        '&[data-highlighted]': {
            backgroundColor: alpha(theme.palette.primary.main, 0.15),
            transition: 'none',
        },
    },
});

type AiSearchMessageListProps = {
    messages: AiSearchMessage[];
    animateMessageId?: string | null;
    onTyped?: () => void;
    // a message found by the search of the discussions, shown for a while
    highlightedMessageId?: string | null;
};

export const AiSearchMessageList = ({
    messages,
    animateMessageId,
    onTyped,
    highlightedMessageId,
}: AiSearchMessageListProps) => {
    const { translate, locale } = useTranslate();

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {messages.map((message) => (
                <Box
                    key={message.id}
                    data-message-id={message.id}
                    data-highlighted={
                        message.id === highlightedMessageId || undefined
                    }
                    sx={messageBox}
                >
                    {message.role === 'user' ? (
                        <Box sx={{ alignSelf: 'flex-end', maxWidth: '80%' }}>
                            <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ display: 'block', textAlign: 'right' }}
                            >
                                {formatTime(message.createdAt, locale)}
                            </Typography>
                            <Typography
                                sx={{
                                    bgcolor: 'grey.200',
                                    borderRadius: '12px',
                                    padding: '8px 16px',
                                    whiteSpace: 'pre-wrap',
                                    overflowWrap: 'anywhere',
                                }}
                            >
                                {message.content}
                            </Typography>
                        </Box>
                    ) : message.status === 'pending' ? (
                        <AiSearchThinking />
                    ) : message.status === 'error' ? (
                        <Typography sx={{ alignSelf: 'flex-start' }}>
                            {translate(
                                message.error ?? 'ai_search_answer_error',
                            )}
                        </Typography>
                    ) : (
                        <AiSearchAnswer
                            message={message}
                            animate={message.id === animateMessageId}
                            onTyped={onTyped}
                        />
                    )}
                    {message.debug && (
                        <AiSearchDebugCalls debug={message.debug} />
                    )}
                </Box>
            ))}
        </Box>
    );
};
