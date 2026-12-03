import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import EditIcon from '@mui/icons-material/Edit';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import {
    Box,
    Button,
    ButtonBase,
    Collapse,
    Stack,
    Typography,
} from '@mui/material';
import { useId, useState, type ReactNode } from 'react';

type DockPreview = {
    title: string;
    // shown next to the title, also when the preview is closed
    summary?: ReactNode;
    content: ReactNode;
    defaultOpen?: boolean;
};

type ActionDockProps = {
    isDirty: boolean;
    onCancel(): void;
    onSave(): void;
    isSaveDisabled?: boolean;
    // left of the bar, e.g. a delete button
    start?: ReactNode;
    // replaces the save buttons while nothing changed, e.g. a close button
    idleAction?: ReactNode;
    preview?: DockPreview;
};

// Bar sticking to the bottom of a form: an optional collapsible preview, and the
// save actions
export const ActionDock = ({
    isDirty,
    onCancel,
    onSave,
    isSaveDisabled = false,
    start,
    idleAction,
    preview,
}: ActionDockProps) => {
    const { translate } = useTranslate();
    const [isPreviewOpen, setIsPreviewOpen] = useState(
        preview?.defaultOpen ?? false,
    );
    const previewId = useId();

    return (
        <Box
            sx={{
                position: 'sticky',
                bottom: 0,
                zIndex: 3,
                mt: 2,
                backgroundColor: 'background.paper',
                borderTop: 1,
                borderColor: 'divider',
                boxShadow: '0 -6px 16px rgba(0,0,0,.05)',
            }}
        >
            {preview && (
                <Collapse in={isPreviewOpen}>
                    <Box
                        id={previewId}
                        sx={{
                            px: 2,
                            py: 1.5,
                            maxHeight: 270,
                            overflow: 'auto',
                            borderBottom: 1,
                            borderColor: 'divider',
                        }}
                    >
                        {preview.content}
                    </Box>
                </Collapse>
            )}
            <Stack
                direction="row"
                alignItems="center"
                flexWrap="wrap"
                gap={1}
                sx={{ px: 2, py: 1 }}
            >
                {start}
                {preview && (
                    <ButtonBase
                        onClick={() => setIsPreviewOpen((open) => !open)}
                        aria-expanded={isPreviewOpen}
                        aria-controls={previewId}
                        sx={{ gap: 1, px: 1, py: 0.5, borderRadius: 1 }}
                    >
                        {isPreviewOpen ? (
                            <ExpandMoreIcon />
                        ) : (
                            <ExpandLessIcon />
                        )}
                        <Typography sx={{ fontWeight: 500, fontSize: 13 }}>
                            {preview.title}
                        </Typography>
                    </ButtonBase>
                )}
                {preview?.summary && (
                    <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
                        {preview.summary}
                    </Box>
                )}
                <Box sx={{ flex: 1 }} />
                {isDirty ? (
                    <>
                        <Stack
                            direction="row"
                            alignItems="center"
                            gap={0.5}
                            sx={{ fontSize: 13 }}
                        >
                            <EditIcon fontSize="small" color="warning" />
                            <Box
                                component="span"
                                sx={{ display: { xs: 'none', sm: 'inline' } }}
                            >
                                {translate('unsaved_changes')}
                            </Box>
                        </Stack>
                        <Button variant="outlined" onClick={onCancel}>
                            {translate('cancel')}
                        </Button>
                        <Button
                            variant="contained"
                            onClick={onSave}
                            disabled={isSaveDisabled}
                        >
                            {translate('save')}
                        </Button>
                    </>
                ) : (
                    <>
                        <Typography
                            sx={{ fontSize: 12, color: 'text.secondary' }}
                        >
                            {translate('no_changes')}
                        </Typography>
                        {idleAction}
                    </>
                )}
            </Stack>
        </Box>
    );
};
