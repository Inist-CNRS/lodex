import { Box } from '@mui/material';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

export const AiSearchThinking = () => {
    const { translate } = useTranslate();

    return (
        <Box
            role="status"
            aria-live="polite"
            sx={{
                alignSelf: 'flex-start',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'text.secondary',
                '@keyframes ai-search-dot': {
                    '0%, 80%, 100%': { opacity: 0.2 },
                    '40%': { opacity: 1 },
                },
                '& .ai-search-dot': {
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: 'text.secondary',
                    animation: 'ai-search-dot 1.2s infinite ease-in-out',
                },
                '@media (prefers-reduced-motion: reduce)': {
                    '& .ai-search-dot': { animation: 'none', opacity: 0.6 },
                },
                '& .ai-search-dot:nth-of-type(2)': { animationDelay: '0.2s' },
                '& .ai-search-dot:nth-of-type(3)': { animationDelay: '0.4s' },
            }}
        >
            <Box sx={{ display: 'flex', gap: '4px' }} aria-hidden="true">
                <span className="ai-search-dot" />
                <span className="ai-search-dot" />
                <span className="ai-search-dot" />
            </Box>
            <span>{translate('ai_search_thinking')}…</span>
        </Box>
    );
};
