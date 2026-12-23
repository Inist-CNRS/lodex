import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import CloseIcon from '@mui/icons-material/Close';
import { Box, IconButton, Stack, Typography } from '@mui/material';

const mono = {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 13,
};

type PreviewProps = {
    isPending?: boolean;
    // values already turned into strings
    lines: string[];
};

const Status = ({ isPending }: { isPending?: boolean }) => {
    const { translate } = useTranslate();
    return (
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {translate(isPending ? 'loading' : 'preview_no_data')}
        </Typography>
    );
};

// The first values, next to the title of the closed preview
export const PreviewSummary = ({ isPending, lines }: PreviewProps) => {
    if (isPending || !lines.length) {
        return <Status isPending={isPending} />;
    }
    return (
        <Stack
            direction="row"
            alignItems="center"
            gap={0.75}
            sx={{ minWidth: 0, display: { xs: 'none', sm: 'flex' } }}
        >
            {lines.slice(0, 3).map((line, index) => (
                <Box
                    key={index}
                    component="code"
                    title={line}
                    sx={{
                        ...mono,
                        fontSize: 13,
                        maxWidth: 190,
                        minWidth: 40,
                        px: 0.875,
                        py: 0.25,
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}
                >
                    {line}
                </Box>
            ))}
            {lines.length > 3 && (
                <Box component="span" sx={{ color: 'text.secondary' }}>
                    …
                </Box>
            )}
        </Stack>
    );
};

type ValuePreviewProps = PreviewProps & {
    // a heading, when the preview stands in the form and not in the dock
    title?: string;
    // under the values, what they are
    description?: string;
    // a cross beside the title, when the preview can be closed
    onClose?(): void;
};

const CloseButton = ({ onClose }: { onClose(): void }) => {
    const { translate } = useTranslate();
    return (
        <IconButton
            size="small"
            aria-label={translate('hide_data_preview')}
            onClick={onClose}
            // in the corner, without pushing the title down
            sx={{ my: -0.5, mr: -0.5, color: 'text.secondary' }}
        >
            <CloseIcon fontSize="small" />
        </IconButton>
    );
};

// The values of a form (enrichment, precomputed, field), in the open preview of
// its dock
export const ValuePreview = ({
    isPending,
    title,
    lines,
    description,
    onClose,
}: ValuePreviewProps) => (
    <Stack id="value-preview" gap={1}>
        {(title || onClose) && (
            <Stack direction="row" alignItems="flex-start" gap={1}>
                <Typography
                    component="h4"
                    sx={{
                        flex: 1,
                        fontSize: 14,
                        fontWeight: 600,
                        color: 'text.primary',
                    }}
                >
                    {title}
                </Typography>
                {onClose && <CloseButton onClose={onClose} />}
            </Stack>
        )}
        {lines.length > 0 ? (
            <Box
                component="ol"
                sx={{
                    m: 0,
                    p: 0,
                    listStyle: 'none',
                }}
            >
                {lines.map((line, index) => (
                    <Box
                        component="li"
                        key={index}
                        title={line}
                        sx={{
                            ...mono,
                            display: 'grid',
                            gridTemplateColumns: '18px minmax(0, 1fr)',
                            gap: 1.5,
                            px: 1,
                            py: 0.75,
                            // no frame: a line between the values
                            '& + &': { borderTop: 1, borderColor: 'divider' },
                        }}
                    >
                        <Box
                            component="span"
                            sx={{
                                color: 'text.secondary',
                                textAlign: 'right',
                            }}
                        >
                            {index + 1}
                        </Box>
                        <Box
                            component="span"
                            sx={{
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                wordBreak: 'break-word',
                            }}
                        >
                            {line}
                        </Box>
                    </Box>
                ))}
            </Box>
        ) : (
            <Status isPending={isPending} />
        )}
        {description && (
            <Typography
                sx={{
                    fontSize: 13,
                    color: 'text.secondary',
                    fontStyle: 'italic',
                }}
            >
                {description}
            </Typography>
        )}
    </Stack>
);
