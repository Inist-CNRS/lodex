import { useEffect, useState } from 'react';
import { Box, IconButton, InputAdornment, Typography } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import type { Tenant } from './types';
import { useUpdateTenant } from './useUpdateTenant';
import { Field, RootDialog } from './RootDialog';

type UpdateTenantDialogProps = {
    isOpen: boolean;
    tenant: Tenant | null;
    handleClose(): void;
    handleLogout(): void;
};

const UpdateTenantDialog = ({
    isOpen,
    tenant,
    handleClose,
    handleLogout,
}: UpdateTenantDialogProps) => {
    const [description, setDescription] = useState('');
    const [author, setAuthor] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isPasswordShown, setIsPasswordShown] = useState(false);

    const { mutate: updateTenant, isLoading } = useUpdateTenant({
        handleLogout,
        onSuccess: handleClose,
    });

    useEffect(() => {
        if (isOpen) {
            setDescription(tenant?.description || '');
            setAuthor(tenant?.author || '');
            setUsername(tenant?.username || '');
            setPassword(tenant?.password || '');
            setIsPasswordShown(false);
        }
    }, [isOpen, tenant]);

    const handleSubmit = () => {
        if (!tenant) {
            return;
        }
        updateTenant({
            id: tenant._id,
            tenant: { description, author, username, password },
        });
    };

    return (
        <RootDialog
            open={isOpen}
            onClose={handleClose}
            title={`Modifier l'instance ${tenant?.name ?? ''}`}
            confirmLabel="Enregistrer"
            isConfirmDisabled={!username || !password || isLoading}
            onConfirm={handleSubmit}
        >
            <Field
                id="tenant-description-field"
                label="Description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
            />
            <Field
                id="tenant-author-field"
                label="Auteur"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
            />
            <Box>
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                        gap: 2,
                    }}
                >
                    <Field
                        id="tenant-username-field"
                        label="Nom d'utilisateur"
                        required
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                    />
                    <Field
                        id="tenant-password-field"
                        label="Mot de passe"
                        required
                        type={isPasswordShown ? 'text' : 'password'}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        InputProps={{
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton
                                        size="small"
                                        edge="end"
                                        aria-label={
                                            isPasswordShown
                                                ? 'Masquer le mot de passe'
                                                : 'Afficher le mot de passe'
                                        }
                                        onClick={() =>
                                            setIsPasswordShown(!isPasswordShown)
                                        }
                                    >
                                        {isPasswordShown ? (
                                            <VisibilityOffIcon fontSize="small" />
                                        ) : (
                                            <VisibilityIcon fontSize="small" />
                                        )}
                                    </IconButton>
                                </InputAdornment>
                            ),
                        }}
                    />
                </Box>
                <Typography
                    sx={{ mt: 0.75, fontSize: 12, color: 'text.secondary' }}
                >
                    Identifiants de l&apos;admin de cette instance.
                </Typography>
            </Box>
        </RootDialog>
    );
};

export default UpdateTenantDialog;
