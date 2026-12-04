import { type ReactNode } from 'react';
import { formatAdminStyle } from '../../adminStyles';

import Box from '@mui/material/Box';
import { useTranslate } from '../../../../i18n/I18NContext';

type FormatFieldSetProps = {
    children: ReactNode;
    title: string;
    defaultExpanded?: boolean;
    id: string;
};

// A group of settings, framed with its title. defaultExpanded is kept for the
// callers: every group is open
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
            sx={{
                m: 0,
                p: 1.5,
                pt: 1,
                minWidth: 0,
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
            }}
        >
            <Box
                component="legend"
                id={id}
                sx={{ px: 0.5, fontSize: 12, color: 'text.secondary' }}
            >
                {translate(title)}
            </Box>
            <Box
                display="flex"
                flexWrap="wrap"
                justifyContent="space-between"
                gap={2}
                style={formatAdminStyle.box}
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
