import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { Box, Stack, Typography } from '@mui/material';

const mono = {
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: 12,
};

type PreviewProps = {
    isPending?: boolean;
    // values already turned into strings
    lines: string[];
};

const Status = ({ isPending }: { isPending?: boolean }) => {
    const { translate } = useTranslate();
    return (
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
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
                        fontSize: 11.5,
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

type EnrichmentPreviewProps = PreviewProps & {
    // the source column(s), above the values
    sourceColumn?: string;
    // under the values, what they are
    description?: string;
};

// The values sent to the web service, in the open preview of the dock (also
// used by the precomputed form)
const EnrichmentPreview = ({
    isPending,
    lines,
    sourceColumn,
    description,
}: EnrichmentPreviewProps) => {
    const { translate } = useTranslate();
    return (
        <Stack id="value-preview" gap={1}>
            {sourceColumn && (
                <Box
                    component="code"
                    sx={{
                        ...mono,
                        alignSelf: 'flex-start',
                        color: 'primary.dark',
                        px: 1,
                        py: 0.25,
                        borderRadius: 1,
                        backgroundColor: 'action.hover',
                    }}
                >
                    {sourceColumn}
                </Box>
            )}
            {lines.length > 0 ? (
                <Box
                    component="ol"
                    sx={{
                        m: 0,
                        p: 0,
                        listStyle: 'none',
                        display: 'grid',
                        gap: 0.5,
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
                                border: 1,
                                borderColor: 'divider',
                                borderRadius: 1,
                                backgroundColor: 'common.white',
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
            <Typography
                sx={{
                    fontSize: 11.5,
                    color: 'text.secondary',
                    fontStyle: 'italic',
                }}
            >
                {description ?? translate('enrichment_preview_description')}
            </Typography>
        </Stack>
    );
};

export default EnrichmentPreview;
