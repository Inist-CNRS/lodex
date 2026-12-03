import { useEffect, useState, type FormEvent } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Container,
    Stack,
    TextField,
    Typography,
} from '@mui/material';

import {
    checkForbiddenNames,
    cleanUpTenantName,
    forbiddenNamesMessage,
    getTenantMaxSize,
} from '@lodex/common';

// Images to replace in src/app/custom/assets/start/
const WELCOME_IMAGE = '/start/welcome.svg';
const SUCCESS_IMAGE = '/start/success.svg';

const Illustration = ({ src }: { src: string }) => (
    <Box
        component="img"
        // @ts-expect-error TS2339
        src={`${window.__JS_HOST__ ?? ''}${src}`}
        alt=""
        sx={{ width: '100%', maxWidth: 420, height: 'auto' }}
    />
);

const StartInstance = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [createdFor, setCreatedFor] = useState('');

    // @ts-expect-error TS2339
    const dbName: string = window.__DBNAME__;
    const isForbiddenName = checkForbiddenNames(name);

    useEffect(() => {
        document.title = 'Lodex - Créer mon instance';
    }, []);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setError('');
        setIsSubmitting(true);
        try {
            const response = await fetch('/startInstance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email }),
            });
            if (response.ok) {
                setCreatedFor(email);
                return;
            }
            const body = await response.json().catch(() => null);
            setError(
                body?.error ??
                    'La création de l’instance a échoué. Veuillez réessayer plus tard.',
            );
        } catch {
            setError(
                'Le serveur est injoignable. Veuillez vérifier votre connexion.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    if (createdFor) {
        return (
            <Container
                maxWidth="sm"
                sx={{
                    minHeight: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    gap: 3,
                    py: 4,
                }}
            >
                <Illustration src={SUCCESS_IMAGE} />
                <Box role="status">
                    <Typography variant="h4" component="h1" gutterBottom>
                        Consultez votre boîte mail
                    </Typography>
                    <Typography>
                        Votre instance est créée. Le lien pour y accéder et le
                        mot de passe ont été envoyés à{' '}
                        <strong>{createdFor}</strong>.
                    </Typography>
                </Box>
            </Container>
        );
    }

    return (
        <Container
            maxWidth="lg"
            sx={{
                minHeight: '100%',
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                alignContent: 'center',
                alignItems: 'center',
                justifyItems: 'center',
                gap: { xs: 4, md: 8 },
                py: 4,
            }}
        >
            <Illustration src={WELCOME_IMAGE} />
            <Stack
                component="form"
                onSubmit={handleSubmit}
                spacing={3}
                sx={{ width: '100%', maxWidth: 480 }}
            >
                <Typography variant="h4" component="h1">
                    Créer mon instance Lodex
                </Typography>
                {error && <Alert severity="error">{error}</Alert>}
                <TextField
                    id="start-instance-name"
                    label="Nom de l’instance"
                    value={name}
                    onChange={(event) =>
                        setName(cleanUpTenantName(event.target.value, dbName))
                    }
                    error={isForbiddenName}
                    helperText={`Il apparaîtra dans l’adresse de votre instance. Seuls les lettres minuscules, les chiffres et le tiret "-" sont autorisés (${getTenantMaxSize(dbName)} caractères maximum). Une instance ne peut pas être nommée ${forbiddenNamesMessage}.`}
                    required
                    fullWidth
                    autoFocus
                />
                <TextField
                    id="start-instance-email"
                    label="Adresse mail"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    helperText="Vous y recevrez le lien vers votre instance et son mot de passe."
                    required
                    fullWidth
                />
                <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={!name || isForbiddenName || isSubmitting}
                    startIcon={
                        isSubmitting && (
                            <CircularProgress size={20} color="inherit" />
                        )
                    }
                >
                    {isSubmitting ? 'Création en cours…' : 'Créer mon instance'}
                </Button>
            </Stack>
        </Container>
    );
};

export default StartInstance;
