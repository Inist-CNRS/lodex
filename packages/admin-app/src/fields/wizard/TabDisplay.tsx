import FieldCaption from '../FieldCaption';
import FieldComposedOf from '../FieldComposedOf';
import FieldDisplayInput from '../FieldDisplay';
import FieldFormatInput from '../FieldFormatInput';
import FieldWidthInput from '../FieldWidthInput';
import { Box } from '@mui/material';
import { twoColumnsSx } from './TabGeneral';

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
}: TabDisplayComponentProps) => (
    <>
        <Box sx={twoColumnsSx}>
            {keepMeta ? <FieldDisplayInput /> : <span />}
            <FieldWidthInput />
        </Box>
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
        <FieldFormatInput />
    </>
);

export default TabDisplayComponent;
