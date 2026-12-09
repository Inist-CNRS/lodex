import {
    Alert,
    Box,
    Link,
    Typography,
    type SxProps,
    type Theme,
    type TypographyProps,
} from '@mui/material';
import type { FileObject } from 'mui-file-dropzone';
import {
    getModelImportHelpKey,
    getModelTitleKey,
    type CatalogModel,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    DatasetSourceInput,
    type DatasetSourceTab,
} from '../upload/DatasetSourceInput';
import { hasTranslation } from './hasTranslation';
import { asideCardSx } from './ModelDetails';

// A long help (a query example) stops at 5 lines and "…"; clicking it, or
// focusing it with the keyboard, shows it all until it loses the focus. Not on
// hover: the input below would jump under the pointer. The frame (padding,
// border) goes on frameSx, around the clamped text: a padding on the clamped
// text would show the top of the 6th line.
export const ImportHelp = ({
    frameSx,
    ...props
}: TypographyProps & { frameSx?: SxProps<Theme> }) => (
    <Box sx={frameSx}>
        <Typography
            {...props}
            tabIndex={0}
            sx={{
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: 5,
                overflow: 'hidden',
                whiteSpace: 'pre-line',
                overflowWrap: 'anywhere',
                '&:focus': { WebkitLineClamp: 'unset' },
            }}
        />
    </Box>
);

// the aside of the data step: how to import the model's data
export const DataHelp = ({ model }: { model: CatalogModel }) => {
    const { translate } = useTranslate();
    const importHelpKey = getModelImportHelpKey(model.id);
    return (
        <Box sx={asideCardSx}>
            <Typography variant="h2" fontSize={16} fontWeight={700}>
                {translate('site_wizard_expected_data_by', {
                    name: translate(getModelTitleKey(model.id)),
                })}
            </Typography>
            {hasTranslation(importHelpKey) && (
                <ImportHelp
                    fontSize={14}
                    lineHeight={1.6}
                    color="text.secondary"
                >
                    {translate(importHelpKey)}
                </ImportHelp>
            )}
            <Box display="flex" flexDirection="column" gap={0.5} fontSize={14}>
                {model.doc && (
                    <Link
                        href={model.doc}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ py: 1 }}
                    >
                        {translate('site_wizard_documentation_link')}
                    </Link>
                )}
                {model.demo && (
                    <Link
                        href={model.demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ py: 1 }}
                    >
                        {translate('site_wizard_demo_link')}
                    </Link>
                )}
            </Box>
        </Box>
    );
};

type DataStepProps = {
    tab: DatasetSourceTab;
    onTabChange: (tab: DatasetSourceTab) => void;
    files: FileObject[];
    onFilesChange: (files: FileObject[]) => void;
    url: string;
    onUrlChange: (url: string) => void;
    text: string;
    onTextChange: (text: string) => void;
    tabs?: DatasetSourceTab[];
    // the files of a failed generation, lost with a reload
    lostFileNames?: string[];
    acceptedFiles?: string[];
};

export const DataStep = ({
    lostFileNames = [],
    ...inputProps
}: DataStepProps) => {
    const { translate } = useTranslate();
    return (
        <Box
            display="flex"
            flexDirection="column"
            sx={{
                // over the input's own sizes
                '&& .MuiTab-root': { minHeight: 40 },
                '&& .dropzone, && .droppingLoader': { minHeight: 240 },
            }}
        >
            <Typography
                color="text.secondary"
                fontSize={16}
                lineHeight={1.55}
                maxWidth={600}
                sx={{ mb: 3 }}
            >
                {translate('site_wizard_data_intro')}
            </Typography>
            {inputProps.tab === 'file' &&
                inputProps.files.length === 0 &&
                lostFileNames.length > 0 && (
                    <Alert severity="info" sx={{ mb: 1.5 }}>
                        {translate('site_wizard_select_files_again', {
                            files: lostFileNames.join(', '),
                        })}
                    </Alert>
                )}
            {/* The loader comes from the model: hide the "choose the loader"
                descriptions, and the formats list from the dropzone */}
            <DatasetSourceInput
                {...inputProps}
                hideDescriptions
                narrow
                fileHintKey="upload_max_size"
            />
        </Box>
    );
};
