import { lazy, Suspense, useEffect, useState } from 'react';
import { formatAdminStyle } from '../../adminStyles';
import { AllDataSets } from '../../dataSet';
import MenuItem from '@mui/material/MenuItem';
import Select, { type SelectChangeEvent } from '@mui/material/Select';
import Accordion from '@mui/material/Accordion';
import AccordionSummary from '@mui/material/AccordionSummary';
import AccordionDetails from '@mui/material/AccordionDetails';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Typography from '@mui/material/Typography';
import Loading from '../../../../components/Loading';
import { useTranslate } from '../../../../i18n/I18NContext';
import type { InteractionProps } from 'react-json-view';

const ReactJson = lazy(() => import('react-json-view'));

type FormatFieldSetPreviewProps = {
    args: Record<string, unknown>;
    showDatasetsSelector?: boolean;
    datasets: {
        name: string;
        total: number;
        values: unknown;
    }[];
    PreviewComponent: React.JSXElementConstructor<{
        dataset: unknown;
    }>;
    defaultExpanded?: boolean;
};

const FormatFieldSetPreview = ({
    args,
    showDatasetsSelector = true,
    datasets = AllDataSets,
    PreviewComponent,
    defaultExpanded = false,
}: FormatFieldSetPreviewProps) => {
    const { translate } = useTranslate();

    const [datasetName, setDatasetName] = useState('');
    const [dataset, setDataset] = useState({});

    useEffect(() => {
        if (datasets && datasets.length >= 1) {
            setDatasetName(datasets[0].name);
        }
    }, [datasets]);

    useEffect(() => {
        const newSet = datasets.find((value) => value.name === datasetName);
        if (!newSet) {
            setDataset({});
            return;
        }
        setDataset({
            total: newSet.total,
            values: newSet.values,
        });
    }, [datasets, datasetName]);

    const handleDataSetChange = (event: SelectChangeEvent<string>) => {
        setDatasetName(event.target.value);
    };

    const handleDataSetEditor = (event: InteractionProps) => {
        setDataset(event.updated_src);
    };

    return (
        // no frame: a title that opens, like the other groups of settings
        <Accordion
            defaultExpanded={defaultExpanded}
            disableGutters
            elevation={0}
            sx={{
                backgroundColor: 'transparent',
                '&::before': { display: 'none' },
            }}
        >
            <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                aria-controls="format-field-set-preview"
                id="format-field-set-preview"
                sx={{
                    p: 0,
                    minHeight: 0,
                    '& .MuiAccordionSummary-content': { m: 0 },
                }}
            >
                <Typography
                    sx={{
                        fontSize: 16,
                        fontWeight: 600,
                        color: 'text.primary',
                    }}
                >
                    {translate('format_preview')}
                </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ px: 0, pt: 1.5 }}>
                {showDatasetsSelector ? (
                    <Select
                        style={{
                            width: '100%',
                            marginBottom: '12px',
                        }}
                        value={datasetName}
                        onChange={handleDataSetChange}
                    >
                        {datasets.map((set) => (
                            <MenuItem key={set.name} value={set.name}>
                                {set.name}
                            </MenuItem>
                        ))}
                    </Select>
                ) : null}
                <fieldset
                    style={{
                        borderRadius: formatAdminStyle.fieldset.borderRadius,
                    }}
                >
                    <PreviewComponent {...args} dataset={dataset} />
                </fieldset>
                <Suspense fallback={<Loading>{translate('loading')}</Loading>}>
                    <ReactJson
                        style={{
                            borderRadius: '5px',
                            padding: '8px',
                            marginTop: '12px',
                        }}
                        src={dataset}
                        theme="monokai"
                        enableClipboard={false}
                        onEdit={handleDataSetEditor}
                        onAdd={handleDataSetEditor}
                        onDelete={handleDataSetEditor}
                        collapsed={1}
                    />
                </Suspense>
            </AccordionDetails>
        </Accordion>
    );
};

export default FormatFieldSetPreview;
