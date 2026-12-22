import { useEffect, useState } from 'react';

import {
    checkForbiddenNames,
    cleanUpTenantName,
    forbiddenNamesMessage,
    getTenantMaxSize,
} from '@lodex/common';
import { useAddTenant } from './useAddTenant';
import { Field, RootDialog } from './RootDialog';

// @ts-expect-error TS2339
const getMaxSize = (): number => getTenantMaxSize(window.__DBNAME__);

const cleanUpName = (name: string) =>
    // @ts-expect-error TS2339
    cleanUpTenantName(name, window.__DBNAME__);

type CreateTenantDialogProps = {
    isOpen: boolean;
    handleClose(): void;
    onError(): void;
};

const CreateTenantDialog = ({
    isOpen,
    handleClose,
    onError,
}: CreateTenantDialogProps) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [author, setAuthor] = useState('');

    const { mutate: createTenant, isLoading } = useAddTenant({
        onSuccess: handleClose,
        onError,
    });

    useEffect(() => {
        if (isOpen) {
            setName('');
            setDescription('');
            setAuthor('');
        }
    }, [isOpen]);

    const isForbidden = checkForbiddenNames(name);

    return (
        <RootDialog
            open={isOpen}
            onClose={handleClose}
            title="Créer une nouvelle instance"
            confirmLabel="Créer"
            isConfirmDisabled={!name || isForbidden || isLoading}
            onConfirm={() =>
                createTenant({ name: cleanUpName(name), description, author })
            }
        >
            <Field
                id="tenant-name-field"
                label="Nom"
                required
                autoFocus
                placeholder="mon-instance"
                value={name}
                onChange={(event) => setName(cleanUpName(event.target.value))}
                error={isForbidden}
                helperText={
                    isForbidden
                        ? `Une instance ne peut pas être nommée ${forbiddenNamesMessage}.`
                        : `Minuscules, chiffres et tirets, ${getMaxSize()} caractères au plus. Adresse : /instance/${name || 'mon-instance'}`
                }
                FormHelperTextProps={{ sx: { mx: 0 } }}
            />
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
        </RootDialog>
    );
};

export default CreateTenantDialog;
