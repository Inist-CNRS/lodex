import MenuBookIcon from '@mui/icons-material/MenuBook';
import DeleteIcon from '@mui/icons-material/Delete';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import {
    alpha,
    Box,
    Button,
    IconButton,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import type { ReactNode } from 'react';

import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

type ChoiceCardProps = {
    icon: ReactNode;
    // nothing chosen: muted, with the choose button
    isEmpty: boolean;
    title: ReactNode;
    description?: ReactNode;
    // under the description: a category, a recommendation…
    footer?: ReactNode;
    docUrl?: string;
    onBrowse(): void;
    chooseLabel: string;
    // a secondary choose button, neutral: when choosing is optional
    isChooseSecondary?: boolean;
    onRemove?(): void;
    removeLabel?: string;
    // the browse button, for the E2E tests
    browseTestId?: string;
    // before the icon: a drag handle…
    start?: ReactNode;
    // under the card: the settings of the choice
    children?: ReactNode;
};

// A choice made in a catalog: what it is, and the button to change it
export const ChoiceCard = ({
    icon,
    isEmpty,
    title,
    description,
    footer,
    docUrl,
    onBrowse,
    chooseLabel,
    isChooseSecondary = false,
    onRemove,
    removeLabel,
    browseTestId,
    start,
    children,
}: ChoiceCardProps) => {
    const { translate } = useTranslate();
    // nothing chosen: no frame nor text, only the button to choose
    if (isEmpty) {
        return (
            <Box>
                <Button
                    variant={isChooseSecondary ? 'outlined' : 'contained'}
                    color={isChooseSecondary ? 'inherit' : 'primary'}
                    startIcon={icon}
                    onClick={onBrowse}
                    data-testid={browseTestId}
                    sx={
                        isChooseSecondary
                            ? { borderColor: 'divider', color: 'text.primary' }
                            : undefined
                    }
                >
                    {chooseLabel}
                </Button>
                {children && <Box sx={{ pt: 1.5 }}>{children}</Box>}
            </Box>
        );
    }
    return (
        <Box
            sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                backgroundColor: 'common.white',
            }}
        >
            <Stack
                direction="row"
                alignItems="center"
                flexWrap="wrap"
                gap={1.5}
                sx={{ p: 1.5 }}
            >
                {start}
                <Box
                    aria-hidden
                    sx={{
                        width: 38,
                        height: 38,
                        flexShrink: 0,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: 2,
                        color: isEmpty ? 'text.secondary' : 'primary.dark',
                        backgroundColor: (theme) =>
                            isEmpty
                                ? theme.palette.action.hover
                                : alpha(theme.palette.primary.main, 0.14),
                        '& .MuiSvgIcon-root': { fontSize: 20 },
                    }}
                >
                    {icon}
                </Box>
                <Stack
                    gap={0.5}
                    alignItems="flex-start"
                    sx={{ flex: '1 1 200px', minWidth: 0 }}
                >
                    <Typography
                        sx={{
                            fontWeight: 500,
                            fontSize: 16,
                            overflowWrap: 'anywhere',
                        }}
                    >
                        {title}
                    </Typography>
                    {description && (
                        <Typography
                            sx={{
                                fontSize: 14,
                                color: 'text.secondary',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                            }}
                        >
                            {description}
                        </Typography>
                    )}
                    {footer}
                </Stack>
                {isEmpty ? (
                    <Button
                        variant="contained"
                        size="small"
                        onClick={onBrowse}
                        data-testid={browseTestId}
                    >
                        {chooseLabel}
                    </Button>
                ) : (
                    <Stack direction="row" alignItems="center" gap={0.5}>
                        {docUrl && (
                            <Tooltip title={translate('tooltip_documentation')}>
                                <IconButton
                                    size="small"
                                    href={docUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={translate(
                                        'tooltip_documentation',
                                    )}
                                >
                                    <MenuBookIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                        {onRemove && (
                            <Tooltip title={translate('delete')}>
                                <IconButton
                                    size="small"
                                    aria-label={
                                        removeLabel ?? translate('delete')
                                    }
                                    onClick={onRemove}
                                >
                                    <DeleteIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        )}
                        <Button
                            color="inherit"
                            variant="outlined"
                            size="small"
                            startIcon={<SwapHorizIcon />}
                            onClick={onBrowse}
                            data-testid={browseTestId}
                            sx={{ borderColor: 'divider' }}
                        >
                            {translate('change')}
                        </Button>
                    </Stack>
                )}
            </Stack>
            {children && <Box sx={{ px: 1.5, pb: 1.5 }}>{children}</Box>}
        </Box>
    );
};
