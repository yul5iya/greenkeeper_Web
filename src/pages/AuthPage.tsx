import { FormEvent, useState } from 'react';
import { Box, Button, Link, Paper, Stack, TextField, Typography } from '@mui/material';
import LoginIcon from '@mui/icons-material/Login';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../state/AuthContext';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { LocalizedError } from '../components/LocalizedError';
import { LocalizedErrorValue } from '../components/localizedErrorUtils';

type AuthFieldErrors = {
  email?: 'requiredField';
  password?: 'requiredField';
  fullName?: 'requiredField';
};

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useTranslation();
  const auth = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<LocalizedErrorValue>(null);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextFieldErrors: AuthFieldErrors = {
      email: email.trim() ? undefined : 'requiredField',
      password: password.trim() ? undefined : 'requiredField',
      fullName: mode === 'register' && !fullName.trim() ? 'requiredField' : undefined,
    };
    setFieldErrors(nextFieldErrors);
    if (Object.values(nextFieldErrors).some(Boolean)) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const role =
        mode === 'login'
          ? await auth.login(email.trim(), password)
          : await auth.register({ email: email.trim(), password, fullName: fullName.trim() });
      navigate(role === 'admin' ? '/admin/users' : '/dashboard');
    } catch (err) {
      setError({ type: 'api', error: err });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        background:
          'linear-gradient(135deg, rgba(31,122,77,0.12), rgba(81,97,165,0.10)), #f6f8f7',
      }}
    >
      <Paper sx={{ width: '100%', maxWidth: 430, p: 4 }} elevation={2}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
            {t('appName')}
          </Typography>
          <LanguageSwitcher />
        </Stack>
        <Typography variant="h5" sx={{ mb: 2, fontWeight: 700 }}>
          {mode === 'login' ? t('login') : t('register')}
        </Typography>
        <Box component="form" onSubmit={submit} noValidate>
          <Stack spacing={2}>
            {mode === 'register' && (
              <TextField
                label={t('fullName')}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setFieldErrors((current) => ({ ...current, fullName: undefined }));
                }}
                error={Boolean(fieldErrors.fullName)}
                helperText={fieldErrors.fullName ? t(fieldErrors.fullName) : undefined}
                required
              />
            )}
            <TextField
              label={t('email')}
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((current) => ({ ...current, email: undefined }));
              }}
              error={Boolean(fieldErrors.email)}
              helperText={fieldErrors.email ? t(fieldErrors.email) : undefined}
              required
            />
            <TextField
              label={t('password')}
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((current) => ({ ...current, password: undefined }));
              }}
              error={Boolean(fieldErrors.password)}
              helperText={fieldErrors.password ? t(fieldErrors.password) : undefined}
              required
            />
            <LocalizedError error={error} />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={loading}
              startIcon={mode === 'login' ? <LoginIcon /> : <PersonAddIcon />}
            >
              {mode === 'login' ? t('login') : t('register')}
            </Button>
            <Typography variant="body2">
              {mode === 'login' ? (
                <Link component={RouterLink} to="/register">
                  {t('register')}
                </Link>
              ) : (
                <Link component={RouterLink} to="/login">
                  {t('login')}
                </Link>
              )}
            </Typography>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}
