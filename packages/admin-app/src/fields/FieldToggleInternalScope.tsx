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
import { alpha, ToggleButton, ToggleButtonGroup } from '@mui/material';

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
    // buttons side by side, the icon above its label, the chosen ones raised:
    // the icon picked is the one seen in the lists
    return (
        <ToggleButtonGroup
            aria-labelledby={labelId}
            value={values}
            onChange={(_, newValues: string[]) => field.onChange(newValues)}
            size="small"
            sx={{
                display: 'flex',
                flexWrap: 'wrap',
                '& .MuiToggleButton-root': {
                    // they share the row; a label stays on its own line
                    flex: '1 1 auto',
                    flexDirection: 'column',
                    gap: 0.25,
                    px: 0.75,
                    py: 0.75,
                    lineHeight: 1.3,
                    whiteSpace: 'nowrap',
                    fontSize: 13,
                    textTransform: 'none',
                    color: 'text.secondary',
                },
                '& .MuiToggleButton-root.Mui-selected': {
                    color: 'primary.dark',
                    backgroundColor: (theme) =>
                        alpha(theme.palette.primary.main, 0.14),
                },
            }}
        >
            {SCOPES.map(({ value, label, Icon }) => (
                <ToggleButton key={value} value={value}>
                    <Icon fontSize="small" />
                    {translate(label)}
                </ToggleButton>
            ))}
        </ToggleButtonGroup>
    );
};

export default FieldToggleInternalScopeComponent;
