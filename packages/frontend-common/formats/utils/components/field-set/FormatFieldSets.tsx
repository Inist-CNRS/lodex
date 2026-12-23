import { type ReactNode } from 'react';

import Box from '@mui/material/Box';
import { useTranslate } from '../../../../i18n/I18NContext';

type FormatFieldSetProps = {
    children: ReactNode;
    title: string;
    defaultExpanded?: boolean;
    id: string;
};

// A group of settings under its title, with no frame: the look of the other
// groups of the field page. defaultExpanded is kept for the callers: every
// group is open
export const FormatFieldSet = ({
    children,
    title,
    id,
}: FormatFieldSetProps) => {
    const { translate } = useTranslate();
    return (
        <Box
            component="fieldset"
            aria-labelledby={id}
            sx={{ m: 0, p: 0, minWidth: 0, border: 0 }}
        >
            <Box
                component="legend"
                id={id}
                sx={{
                    p: 0,
                    mb: 1.5,
                    fontSize: 16,
                    fontWeight: 600,
                    color: 'text.primary',
                }}
            >
                {translate(title)}
            </Box>
            <Box
                display="flex"
                flexWrap="wrap"
                justifyContent="space-between"
                gap={2}
            >
                {children}
            </Box>
        </Box>
    );
};

type FormatDefaultParamsFieldSetProps = {
    children: React.ReactNode;
    defaultExpanded?: boolean;
};

export const FormatDefaultParamsFieldSet = ({
    children,
    defaultExpanded,
}: FormatDefaultParamsFieldSetProps) => {
    return (
        <FormatFieldSet
            title="format_default_params"
            id="format-field-set-default-param"
            defaultExpanded={defaultExpanded}
        >
            {children}
        </FormatFieldSet>
    );
};

type FormatDataParamsFieldSetProps = {
    children: ReactNode;
    defaultExpanded?: boolean;
};

export const FormatDataParamsFieldSet = ({
    children,
    defaultExpanded,
}: FormatDataParamsFieldSetProps) => {
    return (
        <FormatFieldSet
            title="format_data_params"
            id="format-field-set-data-param"
            defaultExpanded={defaultExpanded}
        >
            {children}
        </FormatFieldSet>
    );
};

type FormatChartParamsFieldSetProps = {
    children: ReactNode;
    defaultExpanded?: boolean;
};

export const FormatChartParamsFieldSet = ({
    children,
    defaultExpanded,
}: FormatChartParamsFieldSetProps) => {
    return (
        <FormatFieldSet
            title="format_chart_params"
            id="format-field-set-chart-param"
            defaultExpanded={defaultExpanded}
        >
            {children}
        </FormatFieldSet>
    );
};

type FormatSubFormatParamsFieldSetProps = {
    children: ReactNode;
    defaultExpanded?: boolean;
};

export const FormatSubFormatParamsFieldSet = ({
    children,
    defaultExpanded,
}: FormatSubFormatParamsFieldSetProps) => {
    return (
        <FormatFieldSet
            title="format_sub_format_params"
            id="format-field-set-sub-format-param"
            defaultExpanded={defaultExpanded}
        >
            {children}
        </FormatFieldSet>
    );
};
