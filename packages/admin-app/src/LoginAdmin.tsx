import OpenInNewIcon from '@mui/icons-material/OpenInNew';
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
import { useTranslate } from '@lodex/frontend-common/i18n/I18NContext';
import { useLogin } from '@lodex/frontend-common/user/api/login';

// The admin's own page: the public site keeps the shared Login card
const LoginAdmin = () => {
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
        <Box display="flex" flexDirection="column" gap={0.75}>
            <Typography
                component="label"
                htmlFor={id}
                sx={{ fontSize: 13, fontWeight: 500 }}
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
            sx={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 2,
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
                sx={{
                    width: '100%',
                    maxWidth: 360,
                    p: 3,
                    borderRadius: 3,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                }}
            >
                <Box>
                    <Typography
                        id="login_title"
                        component="h1"
                        sx={{ fontSize: 20, fontWeight: 600 }}
                    >
                        {translate('Login')}
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                        {translate('admin_subheader')}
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
                    disabled={!canSubmit}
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
                    href="/instances"
                    underline="hover"
                    sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        alignSelf: 'center',
                        gap: 0.75,
                        fontSize: 13,
                        color: 'text.secondary',
                    }}
                >
                    <OpenInNewIcon sx={{ fontSize: 16 }} />
                    {translate('root_panel_link')}
                </Link>
            </Paper>
        </Box>
    );
};

export default LoginAdmin;
