import type { KeyboardEvent, Ref } from 'react';
import { Box, IconButton, TextField } from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type AiSearchInputProps = {
    placeholder: string;
    disabled?: boolean;
    // the page owns the draft: it must survive a layout change and a failed send
    value: string;
    onChange: (value: string) => void;
    onSend: (question: string) => void;
    // the limit checked by the API, so a longer question is never sent
    maxLength?: number;
    inputRef?: Ref<HTMLTextAreaElement>;
};

export const AiSearchInput = ({
    placeholder,
    disabled = false,
    value,
    onChange,
    onSend,
    maxLength,
    inputRef,
}: AiSearchInputProps) => {
    const { translate } = useTranslate();

    const canSend = !disabled && value.trim().length > 0;

    const send = () => {
        if (canSend) {
            onSend(value.trim());
        }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            send();
        }
    };

    return (
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
            <TextField
                fullWidth
                multiline
                maxRows={6}
                value={value}
                disabled={disabled}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={handleKeyDown}
                inputProps={{ maxLength }}
                inputRef={inputRef}
            />
            <IconButton
                aria-label={translate('ai_search_send')}
                title={translate('ai_search_send')}
                disabled={!canSend}
                onClick={send}
                sx={{
                    width: 56,
                    height: 56,
                    borderRadius: '4px',
                    color: 'success.contrastText',
                    bgcolor: 'success.main',
                    '&:hover': { bgcolor: 'success.dark' },
                    '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
                }}
            >
                <ArrowUpwardIcon />
            </IconButton>
        </Box>
    );
};
