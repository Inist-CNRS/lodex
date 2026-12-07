import CloseIcon from '@mui/icons-material/Close';
import {
    Box,
    Button,
    Dialog,
    IconButton,
    Stack,
    TextField,
    Typography,
    useMediaQuery,
    type TextFieldProps,
    type Theme,
} from '@mui/material';
import { useId, type FormEvent, type ReactNode } from 'react';

type RootDialogProps = {
    open: boolean;
    onClose(): void;
    title: ReactNode;
    children: ReactNode;
    onConfirm(): void;
    confirmLabel: string;
    isConfirmDisabled?: boolean;
    // a deletion: the confirm button in red
    danger?: boolean;
};

// The dialogs of the redesigned admin (admin-app/src/ui/FormDialog.tsx): a
// title with its close button, the fields, then "Annuler" and the confirm
// button. A form, so Enter confirms
export const RootDialog = ({
    open,
    onClose,
    title,
    children,
    onConfirm,
    confirmLabel,
    isConfirmDisabled = false,
    danger = false,
}: RootDialogProps) => {
    const titleId = useId();
    const isPhone = useMediaQuery((theme: Theme) =>
        theme.breakpoints.down('sm'),
    );
    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (!isConfirmDisabled) {
            onConfirm();
        }
    };
    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullScreen={isPhone}
            maxWidth="sm"
            fullWidth
            aria-labelledby={titleId}
            PaperProps={{
                component: 'form',
                noValidate: true,
                onSubmit: handleSubmit,
                sx: { borderRadius: { sm: 3 } },
            }}
        >
            <Stack
                direction="row"
                alignItems="center"
                gap={1}
                sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
            >
                <Typography
                    id={titleId}
                    component="h2"
                    sx={{
                        fontSize: 15,
                        fontWeight: 600,
                        flex: 1,
                        overflowWrap: 'anywhere',
                    }}
                >
                    {title}
                </Typography>
                <IconButton
                    onClick={onClose}
                    aria-label="Fermer"
                    size="small"
                    sx={{
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1.5,
                    }}
                >
                    <CloseIcon />
                </IconButton>
            </Stack>
            <Box
                sx={{
                    p: 2,
                    display: 'grid',
                    alignContent: 'start',
                    gap: 2,
                    overflowY: 'auto',
                    flex: 1,
                }}
            >
                {children}
            </Box>
            <Stack
                direction="row"
                justifyContent="flex-end"
                gap={1}
                sx={{ px: 2, py: 1.25, borderTop: 1, borderColor: 'divider' }}
            >
                <Button variant="outlined" onClick={onClose}>
                    Annuler
                </Button>
                <Button
                    type="submit"
                    variant="contained"
                    color={danger ? 'error' : 'primary'}
                    disabled={isConfirmDisabled}
                >
                    {confirmLabel}
                </Button>
            </Stack>
        </Dialog>
    );
};

type FieldProps = Omit<TextFieldProps, 'label'> & {
    id: string;
    label: string;
};

// A text field with its label above, as on the admin forms
export const Field = ({ id, label, required, ...props }: FieldProps) => (
    <Box display="flex" flexDirection="column" gap={0.75} minWidth={0}>
        <Typography
            component="label"
            htmlFor={id}
            sx={{ fontSize: 13, fontWeight: 500 }}
        >
            {label}
            {required ? ' *' : ''}
        </Typography>
        <TextField
            id={id}
            size="small"
            fullWidth
            required={required}
            autoComplete="off"
            {...props}
        />
    </Box>
);
