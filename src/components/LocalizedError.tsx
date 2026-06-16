import { Alert } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { getLocalizedErrorText, LocalizedErrorValue } from './localizedErrorUtils';

export function LocalizedError({
  error,
  onClose,
}: {
  error: LocalizedErrorValue;
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  if (!error) return null;

  return (
    <Alert severity="error" onClose={onClose}>
      {getLocalizedErrorText(error, t)}
    </Alert>
  );
}
