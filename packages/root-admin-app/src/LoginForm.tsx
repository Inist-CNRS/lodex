import { useState, type FormEvent } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Paper,
    Typography,
} from '@mui/material';
import { ROOT_ROLE } from '@lodex/common';
import { Field } from './RootDialog';

// As the admin's login page (admin-app/src/LoginAdmin.tsx), in blue
const LoginForm = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const canSubmit = !!username && !!password && !isLoading;

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (!canSubmit) {
            return;
        }
        setError('');
        setIsLoading(true);
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            if (data.role === ROOT_ROLE) {
                localStorage.setItem('root-admin-user', JSON.stringify(data));
                window.location.href = '/instances';
                return;
            }
            setError(
                "Cet utilisateur n'a pas accès à la gestion des instances",
            );
        } catch (error) {
            console.error('Error:', error);
            setError("Nom d'utilisateur ou mot de passe incorrect");
        }
        setIsLoading(false);
    };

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
                        Se connecter
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                        à la gestion des instances.
                    </Typography>
                </Box>
                {error && <Alert severity="error">{error}</Alert>}
                <Field
                    id="username"
                    name="username"
                    label="Nom d'utilisateur"
                    required
                    autoFocus
                    autoComplete="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                />
                <Field
                    id="password"
                    name="password"
                    label="Mot de passe"
                    required
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                />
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
                    Connexion
                </Button>
            </Paper>
        </Box>
    );
};

export default LoginForm;
