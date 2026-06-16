import { Alert, Box, CircularProgress } from '@mui/material';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { getLocalizedErrorText, LocalizedErrorValue } from './localizedErrorUtils';

export function AsyncState({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error?: string | LocalizedErrorValue;
  children: ReactNode;
}) {
  const { t } = useTranslation();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{typeof error === 'string' ? error : getLocalizedErrorText(error, t)}</Alert>;
  }

  return <>{children}</>;
}
