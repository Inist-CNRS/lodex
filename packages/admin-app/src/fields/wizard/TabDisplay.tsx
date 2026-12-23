import { Box, Stack, Typography } from '@mui/material';
import { useId } from 'react';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import FieldCaption from '../FieldCaption';
import FieldComposedOf from '../FieldComposedOf';
import FieldDisplayInput from '../FieldDisplay';
import FieldFormatInput from '../FieldFormatInput';
import FieldWidthInput from '../FieldWidthInput';
import { groupTitleSx, twoColumnsSx } from './TabGeneral';

interface TabDisplayComponentProps {
    keepMeta?: boolean;
    filter: string;
    fields: unknown[];
    subresourceId?: string;
}

export const TabDisplayComponent = ({
    keepMeta = true,
    filter,
    fields,
    subresourceId,
}: TabDisplayComponentProps) => {
    const { translate } = useTranslate();
    const linksTitleId = useId();
    return (
        <>
            {/* the visibility first, on its own: the width is another matter */}
            {keepMeta && <FieldDisplayInput />}
            <Box sx={twoColumnsSx}>
                <FieldWidthInput />
            </Box>
            {/* the groups are told apart by a larger gap than their inputs */}
            <Stack
                component="section"
                aria-labelledby={linksTitleId}
                gap={1.5}
                sx={{ mt: 1 }}
            >
                <Typography component="h3" id={linksTitleId} sx={groupTitleSx}>
                    {translate('field_links')}
                </Typography>
                <FieldCaption
                    // @ts-expect-error TS2322
                    fields={fields}
                    scope={filter}
                    subresourceId={subresourceId}
                />
                <FieldComposedOf
                    // @ts-expect-error TS2322
                    fields={fields}
                    scope={filter}
                    subresourceId={subresourceId}
                />
            </Stack>
            <Box sx={{ mt: 1 }}>
                <FieldFormatInput />
            </Box>
        </>
    );
};

export default TabDisplayComponent;
