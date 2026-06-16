import { Chip } from '@mui/material';
import { useTranslation } from 'react-i18next';

const statusColors: Record<string, 'default' | 'error' | 'success'> = {
  OK: 'success',
  READ: 'success',
  NO: 'success',
  ACTIVE: 'success',
  BLOCKED: 'error',
  ALERT: 'error',
  NEW: 'error',
  YES: 'error',
  INACTIVE: 'default',
};

export function StatusChip({
  value,
  booleanVariant = 'yesNo',
}: {
  value?: string | boolean | null;
  booleanVariant?: 'yesNo' | 'active' | 'blocked';
}) {
  const { t } = useTranslation();
  const text =
    typeof value === 'boolean'
      ? booleanVariant === 'active'
        ? value
          ? 'ACTIVE'
          : 'INACTIVE'
        : booleanVariant === 'blocked'
          ? value
            ? 'BLOCKED'
            : 'ACTIVE'
          : value
            ? 'YES'
            : 'NO'
      : value || 'NO_DATA';
  const color = statusColors[text] ?? 'default';
  const label = t(`statusLabel.${text}`, text);
  return <Chip size="small" label={label} color={color} variant={color === 'default' ? 'outlined' : 'filled'} />;
}
