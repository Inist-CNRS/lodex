import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Divider,
    Link,
    Paper,
    TextField,
    Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { useTranslate } from '../i18n/I18NContext';
import { useLogin } from './api/login';

type LoginCardProps = {
    // translation keys
    subheader: string;
    linkLabel: string;
    linkHref: string;
};

// The login page of the admin and of the public site: a small card in the
// middle of the page, with a link to the other back office below it
export const LoginCard = ({
    subheader,
    linkLabel,
    linkHref,
}: LoginCardProps) => {
    const { translate } = useTranslate();
    const { login, error, isLoading } = useLogin();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const canSubmit = !!username && !!password && !isLoading;

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (canSubmit) {
            login({ username, password });
        }
    };

    const field = (
        id: string,
        label: string,
        value: string,
        onChange: (value: string) => void,
        props: { type?: string; autoComplete: string; autoFocus?: boolean },
    ) => (
        <Box display="flex" flexDirection="column" gap="6px">
            <Typography
                component="label"
                htmlFor={id}
                sx={{ fontSize: 14, fontWeight: 500 }}
            >
                {translate(label)} *
            </Typography>
            <TextField
                id={id}
                name={id}
                size="small"
                fullWidth
                required
                value={value}
                onChange={(event) => onChange(event.target.value)}
                {...props}
            />
        </Box>
    );

    return (
        <Box
            style={{ padding: 16 }}
            sx={{
                // sizes in px: the public site's theme has its own spacing unit
                flex: 1,
                minHeight: '70vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'grey.100',
            }}
        >
            <Paper
                component="form"
                id="login_form"
                aria-labelledby="login_title"
                noValidate
                onSubmit={handleSubmit}
                variant="outlined"
                // a style, not sx: the public site's theme drops the padding
                style={{ padding: 24 }}
                sx={{
                    width: '100%',
                    maxWidth: 360,
                    backgroundColor: '#fff',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                }}
            >
                <Box>
                    <Typography
                        id="login_title"
                        component="h1"
                        sx={{ fontSize: 24, fontWeight: 600 }}
                    >
                        {translate('Login')}
                    </Typography>
                    <Typography sx={{ fontSize: 16, color: 'text.secondary' }}>
                        {translate(subheader)}
                    </Typography>
                </Box>
                {error && (
                    <Alert severity="error">{translate(error.message)}</Alert>
                )}
                {field('username', 'Username', username, setUsername, {
                    autoComplete: 'username',
                    autoFocus: true,
                })}
                {field('password', 'Password', password, setPassword, {
                    type: 'password',
                    autoComplete: 'current-password',
                })}
                <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    disableElevation
                    disabled={!canSubmit}
                    sx={{ textTransform: 'none', borderRadius: '6px' }}
                    startIcon={
                        isLoading ? (
                            <CircularProgress size={16} color="inherit" />
                        ) : undefined
                    }
                >
                    {translate('Sign in')}
                </Button>
                <Divider />
                <Link
                    href={linkHref}
                    underline="hover"
                    sx={{
                        alignSelf: 'center',
                        fontSize: 14,
                        color: 'text.secondary',
                    }}
                >
                    {translate(linkLabel)}
                </Link>
            </Paper>
        </Box>
    );
};

export default LoginCard;
