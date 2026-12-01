import { Alert, alpha, Box, Typography } from '@mui/material';
import type { FileObject } from 'mui-file-dropzone';
import {
    getModelImportHelpKey,
    getModelTextPlaceholderKey,
    type CatalogModel,
} from '@lodex/common';
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import {
    DatasetSourceInput,
    type DatasetSourceTab,
} from '../upload/DatasetSourceInput';
import { hasTranslation } from './hasTranslation';
import { ModelLinks } from './ModelLinks';
import { StepTitle } from './StepTitle';

// the step title, the model links, then how to import the model's data,
// framed to stand apart from the input it explains
const DataStepIntro = ({ model }: { model: CatalogModel }) => {
    const { translate } = useTranslate();
    const importHelpKey = getModelImportHelpKey(model.id);
    return (
        <Box mb={1.5}>
            <StepTitle>{translate('site_wizard_data_title')}</StepTitle>
            <ModelLinks model={model} />
            {hasTranslation(importHelpKey) && (
                <Typography
                    fontSize={14}
                    sx={{
                        mt: 1.5,
                        px: 1.5,
                        py: 1.25,
                        whiteSpace: 'pre-line',
                        overflowWrap: 'anywhere',
                        borderLeft: 3,
                        borderColor: 'primary.main',
                        bgcolor: (theme) =>
                            alpha(theme.palette.primary.main, 0.08),
                    }}
                >
                    {translate(importHelpKey)}
                </Typography>
            )}
        </Box>
    );
};

type DataStepProps = {
    model?: CatalogModel;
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
};

// The wizard has little height (13" screens): the input fills what the
// intro leaves, and the step scrolls only below its minimum height
export const DataStep = ({
    model,
    lostFileNames = [],
    ...inputProps
}: DataStepProps) => {
    const { translate } = useTranslate();
    const textPlaceholderKey = model && getModelTextPlaceholderKey(model.id);
    return (
        <Box display="flex" flexDirection="column" height="100%">
            {model && <DataStepIntro model={model} />}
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
                textPlaceholder={
                    textPlaceholderKey && hasTranslation(textPlaceholderKey)
                        ? translate(textPlaceholderKey)
                        : undefined
                }
                hideDescriptions
                compact
                fileHintKey="upload_max_size"
            />
        </Box>
    );
};
