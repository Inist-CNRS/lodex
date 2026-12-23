import { Icon, IconButton, TextField } from '@mui/material';
import { useEffect, useRef } from 'react';
import compose from 'recompose/compose';
import { translate } from '@lodex/frontend-common/i18n/I18NContext';

import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';

interface SearchBarProps {
    className: string;
    p: any;
    value: string;
    onChange(...args: unknown[]): unknown;
    onClear(...args: unknown[]): unknown;
    maxWidth?: number;
}

const SearchBar = ({
    className = 'searchbar',
    p: polyglot,
    value,
    onChange,
    onClear,
    maxWidth,
}: SearchBarProps) => {
    const refTextField = useRef(null);
    const hasInitialFocus = useRef(false);

    useEffect(() => {
        setTimeout(() => {
            if (!refTextField?.current) {
                return;
            }

            // @ts-expect-error TS2531
            refTextField.current.focus();
        }, 300);
    }, [refTextField]);

    return (
        <TextField
            fullWidth
            ref={refTextField}
            className={className}
            sx={{ maxWidth: maxWidth }}
            placeholder={polyglot.t('search')}
            onChange={onChange}
            onFocus={(event) => {
                if (!event || !event.target) {
                    return;
                }
                if (!hasInitialFocus.current) {
                    event.target.select();
                    hasInitialFocus.current = true;
                }
            }}
            value={value}
            variant="outlined"
            InputProps={{
                startAdornment: (
                    <Icon sx={{ mr: 2 }}>
                        <SearchIcon />
                    </Icon>
                ),

                endAdornment: (
                    <IconButton
                        className="searchbar-clear"
                        title={polyglot.t('clear')}
                        onClick={onClear}
                    >
                        <Icon>
                            <ClearIcon />
                        </Icon>
                    </IconButton>
                ),
            }}
        />
    );
};

// @ts-expect-error TS2345
export default compose(translate)(SearchBar);
