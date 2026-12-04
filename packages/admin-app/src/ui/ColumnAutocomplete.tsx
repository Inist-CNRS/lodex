import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    Autocomplete,
    Box,
    Paper,
    TextField,
    type PaperProps,
} from '@mui/material';
import { createContext, useContext, useMemo, useState } from 'react';

// A dataset can have hundreds of columns: the list shows the first ones only
export const MAX_SHOWN_OPTIONS = 50;

const monospace = {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 12.5,
};

export const normalize = (value: string) =>
    value
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();

const MatchContext = createContext({ matches: 0, total: 0, query: '' });

// Stable component (not recreated on each keystroke): the counts come from the context
const OptionsPaper = ({ children, ...props }: PaperProps) => {
    const { translate } = useTranslate();
    const { matches, total, query } = useContext(MatchContext);
    return (
        <Paper {...props}>
            <Box
                sx={{
                    px: 2,
                    pt: 1,
                    fontSize: 12,
                    color: 'text.secondary',
                }}
            >
                {translate('autocomplete_count', { count: matches, total })}
                {query && ` « ${query} »`}
            </Box>
            {children}
            {matches > MAX_SHOWN_OPTIONS && (
                <Box
                    sx={{
                        px: 2,
                        pb: 1,
                        fontSize: 12,
                        color: 'text.secondary',
                    }}
                >
                    {translate('autocomplete_more', {
                        count: matches - MAX_SHOWN_OPTIONS,
                    })}
                </Box>
            )}
        </Paper>
    );
};

const Highlighted = ({ text, query }: { text: string; query: string }) => {
    const normalizedText = normalize(text);
    const start = query ? normalizedText.indexOf(normalize(query)) : -1;
    // decomposed accents make the normalized text shorter: its indexes would
    // not point to the same letters of the text
    if (start < 0 || normalizedText.length !== text.length) {
        return <>{text}</>;
    }
    const end = start + query.length;
    return (
        <>
            {text.slice(0, start)}
            <Box component="mark" sx={{ background: 'none', fontWeight: 700 }}>
                {text.slice(start, end)}
            </Box>
            {text.slice(end)}
        </>
    );
};

type CommonProps = {
    label: string;
    options: string[];
    required?: boolean;
    disabled?: boolean;
    placeholder?: string;
    error?: string;
    id?: string;
};

type SingleProps = CommonProps & {
    multiple?: false;
    value: string | null;
    onChange(value: string | null): void;
};

type MultipleProps = CommonProps & {
    multiple: true;
    value: string[];
    onChange(value: string[]): void;
};

// Picks one or several columns among a possibly long list
export const ColumnAutocomplete = (props: SingleProps | MultipleProps) => {
    const {
        label,
        options,
        required = false,
        disabled = false,
        placeholder,
        error,
        id,
    } = props;
    const [input, setInput] = useState({ text: '', isSearch: false });
    // in single mode the input also shows the chosen value: that is not a search
    const query = input.isSearch ? input.text : '';

    const matching = useMemo(() => {
        const selected = props.multiple ? props.value : [];
        const normalizedQuery = normalize(query.trim());
        return options.filter(
            (option) =>
                !selected.includes(option) &&
                normalize(option).includes(normalizedQuery),
        );
    }, [options, query, props.multiple, props.value]);

    return (
        <MatchContext.Provider
            value={{
                matches: matching.length,
                total: options.length,
                query: query.trim(),
            }}
        >
            <Autocomplete<string, boolean>
                id={id}
                multiple={props.multiple}
                options={options}
                value={props.value}
                onChange={(_event, value) =>
                    props.multiple
                        ? props.onChange((value as string[]) ?? [])
                        : props.onChange((value as string | null) ?? null)
                }
                inputValue={input.text}
                onInputChange={(_event, text, reason) =>
                    setInput({ text, isSearch: reason === 'input' })
                }
                filterOptions={() => matching.slice(0, MAX_SHOWN_OPTIONS)}
                disableCloseOnSelect={props.multiple}
                disabled={disabled}
                PaperComponent={OptionsPaper}
                sx={{ '& .MuiAutocomplete-input': monospace }}
                renderOption={(optionProps, option) => (
                    <li {...optionProps} key={option} style={monospace}>
                        <Highlighted text={option} query={query.trim()} />
                    </li>
                )}
                renderInput={(params) => (
                    <TextField
                        {...params}
                        label={label}
                        required={required}
                        placeholder={placeholder}
                        error={!!error}
                        helperText={error}
                    />
                )}
            />
        </MatchContext.Provider>
    );
};
