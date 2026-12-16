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
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';

// Images à remplacer par des dessins avec le professeur lodex
const WELCOME_IMAGE = '/start/welcome.svg';
const SUCCESS_IMAGE = '/start/success.svg';

// The server answers error codes, not sentences: they are translated here,
// in the browser language (translations.tsv)
const ERROR_KEYS: Record<string, string> = {
    forbidden: 'start_instance_error_forbidden',
    name_required: 'start_instance_error_name_required',
    email_required: 'start_instance_error_email_required',
    email_invalid: 'start_instance_error_email_invalid',
    name_not_allowed: 'start_instance_error_name_not_allowed',
    name_taken: 'start_instance_error_name_taken',
    too_many_requests: 'start_instance_error_too_many_requests',
    daily_quota_exceeded: 'start_instance_error_daily_quota_exceeded',
    creation_failed: 'start_instance_error_creation_failed',
};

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
    const { translate } = useTranslate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [createdFor, setCreatedFor] = useState('');

    // unknown or missing code: the generic message
    const translateError = (body: any): string => {
        const key = ERROR_KEYS[body?.error];
        if (!key) {
            return translate('start_instance_error');
        }
        // extra fields of the body (name, minutes…) interpolate the message
        return translate(key, body);
    };

    // @ts-expect-error TS2339
    const dbName: string = window.__DBNAME__;
    const isForbiddenName = checkForbiddenNames(name);

    useEffect(() => {
        document.title = translate('start_instance_document_title');
    }, [translate]);

    useEffect(() => {
        // the form stays usable without it: any failure is ignored
        fetch('/startInstance', { headers: { Accept: 'application/json' } })
            .then((response) => (response.ok ? response.json() : null))
            .then((session) => {
                if (session?.email) {
                    // never overwrite what has already been typed
                    setEmail((typed) => typed || session.email);
                }
            })
            .catch(() => {});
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
                // the server answers with the address the password was sent
                // to: the session one, which may differ from the typed one
                const data = await response.json().catch(() => null);
                setCreatedFor(data?.email || email);
                return;
            }
            if (response.status === 401) {
                window.location.assign(
                    `/auth/login?returnTo=${encodeURIComponent('/instances/start/')}`,
                );
                return;
            }
            const body = await response.json().catch(() => null);
            setError(translateError(body));
        } catch {
            setError(translate('start_instance_server_unreachable'));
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
                        {translate('start_instance_success_title')}
                    </Typography>
                    <Typography>
                        {translate('start_instance_success_message')}{' '}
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
                    {translate('start_instance_heading')}
                </Typography>
                {error && <Alert severity="error">{error}</Alert>}
                <TextField
                    id="start-instance-name"
                    label={translate('start_instance_name_label')}
                    value={name}
                    onChange={(event) =>
                        setName(cleanUpTenantName(event.target.value, dbName))
                    }
                    error={isForbiddenName}
                    helperText={translate('start_instance_name_helper', {
                        maxSize: getTenantMaxSize(dbName),
                        forbiddenNames: forbiddenNamesMessage,
                    })}
                    required
                    fullWidth
                    autoFocus
                />
                <TextField
                    id="start-instance-email"
                    label={translate('start_instance_email_label')}
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    helperText={translate('start_instance_email_helper')}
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
                    {isSubmitting
                        ? translate('start_instance_submitting')
                        : translate('start_instance_submit')}
                </Button>
            </Stack>
        </Container>
    );
};

export default StartInstance;
