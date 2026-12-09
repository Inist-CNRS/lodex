import { Box, Typography } from '@mui/material';
import type { AiSearchMessage } from '@lodex/common';
import { AiSearchAnswer } from './AiSearchAnswer';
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

type AiSearchMessageListProps = {
    messages: AiSearchMessage[];
    animateMessageId?: string | null;
    onTyped?: () => void;
};

export const AiSearchMessageList = ({
    messages,
    animateMessageId,
    onTyped,
}: AiSearchMessageListProps) => {
    const { translate, locale } = useTranslate();

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {messages.map((message) =>
                message.role === 'user' ? (
                    <Box
                        key={message.id}
                        sx={{ alignSelf: 'flex-end', maxWidth: '80%' }}
                    >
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
                    <AiSearchThinking key={message.id} />
                ) : message.status === 'error' ? (
                    <Typography
                        key={message.id}
                        sx={{ alignSelf: 'flex-start' }}
                    >
                        {translate(message.error ?? 'ai_search_answer_error')}
                    </Typography>
                ) : (
                    <AiSearchAnswer
                        key={message.id}
                        message={message}
                        animate={message.id === animateMessageId}
                        onTyped={onTyped}
                    />
                ),
            )}
        </Box>
    );
};
