import { useEffect, useState } from 'react';
import { Alert, Checkbox, FormControlLabel } from '@mui/material';
import type { Tenant } from './types';
import { useRemoveTenant } from './useRemoveTenant';
import { Field, RootDialog } from './RootDialog';

type DeleteTenantDialogProps = {
    isOpen: boolean;
    tenant: Tenant | null;
    onClose(): void;
    onError(): void;
};

const DeleteTenantDialog = ({
    isOpen,
    tenant,
    onClose,
    onError,
}: DeleteTenantDialogProps) => {
    const [name, setName] = useState('');
    const [deleteDatabase, setDeleteDatabase] = useState(true);

    const { mutate: removeTenant, isLoading } = useRemoveTenant({
        onSuccess: onClose,
        onError,
    });

    useEffect(() => {
        if (isOpen) {
            setName('');
            setDeleteDatabase(true);
        }
    }, [isOpen]);

    const isNameTyped = !!tenant && name === tenant.name;

    return (
        <RootDialog
            open={isOpen}
            onClose={onClose}
            title={
                <>
                    Supprimer l&apos;instance <b>{tenant?.name}</b>
                </>
            }
            confirmLabel="Supprimer"
            danger
            isConfirmDisabled={!isNameTyped || isLoading}
            onConfirm={() =>
                tenant &&
                removeTenant({
                    id: tenant._id,
                    name: tenant.name!,
                    deleteDatabase,
                })
            }
        >
            <Alert severity="error">
                Le site et l&apos;admin de cette instance ne seront plus
                accessibles.
            </Alert>
            <Field
                id="tenant-name-field"
                label="Taper le nom de l'instance pour confirmer la suppression"
                required
                autoFocus
                placeholder={tenant?.name}
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={!!name && !isNameTyped}
            />
            <FormControlLabel
                control={
                    <Checkbox
                        checked={deleteDatabase}
                        onChange={() => setDeleteDatabase(!deleteDatabase)}
                        color="error"
                    />
                }
                label="Supprimer la base de données correspondante"
            />
        </RootDialog>
    );
};

export default DeleteTenantDialog;
