import CheckIcon from '@mui/icons-material/Check';
import { alpha, Chip, Stack } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

// A choice among others that can be on at the same time, as a chip
export const ToggleChip = ({
    label,
    isSelected,
    onToggle,
    icon,
    className,
}: {
    label: ReactNode;
    isSelected: boolean;
    onToggle(): void;
    icon?: ReactElement;
    className?: string;
}) => (
    <Chip
        component="button"
        type="button"
        className={className}
        aria-pressed={isSelected}
        icon={isSelected ? <CheckIcon /> : icon}
        label={label}
        variant="outlined"
        onClick={onToggle}
        sx={{
            height: 28,
            fontSize: 12,
            borderRadius: 3.5,
            borderColor: isSelected ? 'primary.main' : 'divider',
            color: isSelected ? 'primary.dark' : 'text.primary',
            backgroundColor: (theme) =>
                isSelected
                    ? alpha(theme.palette.primary.main, 0.14)
                    : 'transparent',
            '& .MuiChip-icon': {
                fontSize: 16,
                color: isSelected ? 'primary.dark' : 'text.secondary',
            },
            '&&:hover': {
                backgroundColor: (theme) =>
                    isSelected
                        ? alpha(theme.palette.primary.main, 0.2)
                        : theme.palette.action.hover,
            },
        }}
    />
);

// The chips of one choice, wrapping
export const ToggleChips = ({
    children,
    labelId,
}: {
    children: ReactNode;
    labelId?: string;
}) => (
    <Stack
        role="group"
        aria-labelledby={labelId}
        direction="row"
        flexWrap="wrap"
        gap={0.75}
    >
        {children}
    </Stack>
);
