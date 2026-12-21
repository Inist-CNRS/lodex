import { useEffect } from 'react';
import { useRouteMatch } from 'react-router-dom';
import { useController, useFormContext } from 'react-hook-form';
import { FilterAlt } from '@mui/icons-material';
import ArticleIcon from '@mui/icons-material/Article';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import EqualizerIcon from '@mui/icons-material/Equalizer';
import HomeIcon from '@mui/icons-material/Home';
import SearchIcon from '@mui/icons-material/Search';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { ToggleChip, ToggleChips } from '../ui';

// the pages where the field is shown, as icons in the field lists
const SCOPES = [
    { value: 'home', label: 'home_tooltip', Icon: HomeIcon },
    { value: 'document', label: 'document_tooltip', Icon: ArticleIcon },
    {
        value: 'subRessource',
        label: 'subRessource_tooltip',
        Icon: DocumentScannerIcon,
    },
    { value: 'search', label: 'search_tooltip', Icon: SearchIcon },
    { value: 'facet', label: 'facet_tooltip', Icon: FilterAlt },
    { value: 'chart', label: 'chart_tooltip', Icon: EqualizerIcon },
];

export const FieldToggleInternalScopeComponent = ({
    name,
    labelId,
}: {
    name: string;
    labelId?: string;
}) => {
    const { translate } = useTranslate();
    const matches = useRouteMatch<{
        fieldName: string;
        filter: string;
        subresourceId?: string;
    }>();

    const { control } = useFormContext();
    const { field } = useController({
        name,
        control,
    });

    useEffect(() => {
        if (
            !field ||
            Array.isArray(field?.value) ||
            matches.params.fieldName !== 'new' ||
            field.value?.length > 0
        ) {
            return;
        }

        if (matches.params.filter === 'dataset') {
            field.onChange(['home']);
            return;
        }

        if (matches.params.subresourceId) {
            field.onChange(['subRessource']);
            return;
        }

        if (matches.params.filter === 'document') {
            field.onChange(['document']);
            return;
        }

        if (matches.params.filter === 'graphic') {
            field.onChange(['chart']);
            return;
        }
    }, [field, matches]);

    const values: string[] = field.value ?? [];
    return (
        <ToggleChips labelId={labelId}>
            {SCOPES.map(({ value, label, Icon }) => (
                <ToggleChip
                    key={value}
                    label={translate(label)}
                    icon={<Icon />}
                    isSelected={values.includes(value)}
                    onToggle={() =>
                        field.onChange(
                            values.includes(value)
                                ? values.filter((v) => v !== value)
                                : [...values, value],
                        )
                    }
                />
            ))}
        </ToggleChips>
    );
};

export default FieldToggleInternalScopeComponent;
