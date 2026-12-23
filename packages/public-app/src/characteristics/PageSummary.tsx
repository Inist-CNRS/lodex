import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SubjectIcon from '@mui/icons-material/Subject';
import { Button } from '@mui/material';
import { useSelector } from 'react-redux';
import { Link, Redirect } from 'react-router-dom';

import type { Field } from '@lodex/frontend-common/fields/types';
import {
    FORMATS,
    getPredicate,
} from '@lodex/frontend-common/formats/getFormat';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    fromCharacteristic,
    fromUser,
} from '@lodex/frontend-common/sharedSelectors';
import type { State } from '../reducers';
import { useCanAnnotate } from '../annotation/useCanAnnotate';
import { FieldTiles } from '../graph/FieldTiles';
import MixedChartIcon from '../graph/MixedChartIcon';
import Property from '../Property';
import { shouldDisplayField } from '../Property/shouldDisplayField';
import { useRootFields } from './useRootFields';

const getFallbackIcon = ({ format }: Pick<Field, 'format'>) =>
    FORMATS.find(({ componentName }) => componentName === format?.name)
        ?.type === 'chart'
        ? MixedChartIcon
        : SubjectIcon;

type PageSummaryProps = {
    pageId: string;
    slug: string;
    /** The field to show, none for the summary */
    fieldName?: string;
};

export const PageSummary = ({ pageId, slug, fieldName }: PageSummaryProps) => {
    const { translate } = useTranslate();
    const fields = useRootFields(pageId) as unknown as Field[];
    const fieldByName = useSelector((state: State) => state.fields.byName);
    const resource = useSelector(
        fromCharacteristic.getCharacteristicsAsResource,
    );
    const isAdmin = useSelector(fromUser.isAdmin);
    const canAnnotate = useCanAnnotate();

    if (fieldName) {
        const field = fields.find(({ name }) => name === fieldName);
        if (!field) {
            return <Redirect to={`/${slug}`} />;
        }
        return (
            <>
                <Button
                    component={Link}
                    to={`/${slug}`}
                    startIcon={<ArrowBackIcon />}
                    // the arrow starts on the left edge of the field title:
                    // its icon has 3px of blank space on the left
                    sx={{
                        paddingLeft: 0,
                        '& .MuiButton-startIcon': { marginLeft: '-3px' },
                    }}
                >
                    {translate('back_to_summary')}
                </Button>
                {/* alone on the screen: its width in the page does not apply */}
                <Property
                    field={{ ...field, width: undefined }}
                    resource={resource}
                    parents={[]}
                />
            </>
        );
    }

    const tiles = fields
        .filter((field) =>
            shouldDisplayField(
                resource,
                field,
                '',
                // @ts-expect-error TS2345
                getPredicate(field),
                isAdmin,
                canAnnotate,
            ),
        )
        .map((field) => {
            // a cloned field has the icon of its source
            const source =
                field.format?.name === 'fieldClone' &&
                fieldByName[field.format.args?.value as string];
            return source ? { ...field, format: source.format } : field;
        });

    return (
        <FieldTiles
            fields={tiles}
            getLink={(name) => `/${slug}/${name}`}
            getFallbackIcon={getFallbackIcon}
        />
    );
};
