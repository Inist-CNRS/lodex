import FieldCaption from '../FieldCaption';
import FieldComposedOf from '../FieldComposedOf';
import FieldDisplayInput from '../FieldDisplay';
import FieldFormatInput from '../FieldFormatInput';
import FieldWidthInput from '../FieldWidthInput';

interface TabDisplayComponentProps {
    keepMeta?: boolean;
    filter: string;
    fields: unknown[];
    subresourceId?: string;
    pageId?: string;
}

export const TabDisplayComponent = ({
    keepMeta = true,
    filter,
    fields,
    subresourceId,
    pageId,
}: TabDisplayComponentProps) => (
    <>
        {keepMeta && <FieldDisplayInput />}
        <FieldFormatInput />
        <FieldWidthInput />
        <FieldCaption
            // @ts-expect-error TS2322
            fields={fields}
            scope={filter}
            subresourceId={subresourceId}
            pageId={pageId}
        />
        <FieldComposedOf
            // @ts-expect-error TS2322
            fields={fields}
            scope={filter}
            subresourceId={subresourceId}
            pageId={pageId}
        />
    </>
);

export default TabDisplayComponent;
