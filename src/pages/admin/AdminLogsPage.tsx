import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  MenuItem,
} from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { useTranslation } from 'react-i18next';
import { TFunction } from 'i18next';
import { adminApi } from '../../api/services';
import { AsyncState } from '../../components/AsyncState';
import { PageHeader } from '../../components/PageHeader';
import { SystemLog } from '../../types';
import { useLocale } from '../../hooks/useLocale';
import { LocalizedErrorValue } from '../../components/localizedErrorUtils';
import { LocalizedError } from '../../components/LocalizedError';

const logLevels = ['SECURITY', 'ADMIN', 'ERROR'] as const;

const parseDetails = (details?: string) => {
  if (!details) return '';
  try {
    return JSON.parse(details) as Record<string, unknown>;
  } catch {
    return details;
  }
};

const formatDetailValue = (value: unknown, t: TFunction) => {
  if (typeof value === 'boolean') return t(`logDetailValue.${String(value)}`, String(value));
  if (typeof value === 'string') return t(`logDetailValue.${value}`, value);
  if (value === null || value === undefined) return '-';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
};

function LogDetails({ details }: { details?: string }) {
  const { t } = useTranslation();
  const parsed = parseDetails(details);

  if (!parsed) return null;

  if (typeof parsed === 'string') {
    return (
      <Typography sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {parsed}
      </Typography>
    );
  }

  return (
    <Box component="dl" sx={{ m: 0 }}>
      {Object.entries(parsed).map(([key, value]) => (
        <Box key={key} sx={{ display: 'grid', gridTemplateColumns: 'minmax(120px, max-content) 1fr', gap: 1 }}>
          <Typography component="dt" color="text.secondary" sx={{ fontSize: 13 }}>
            {t(`logDetailKey.${key}`, key)}
          </Typography>
          <Typography component="dd" sx={{ m: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 13 }}>
            {formatDetailValue(value, t)}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

export function AdminLogsPage() {
  const { t } = useTranslation();
  const { formatDateTime } = useLocale();
  const [items, setItems] = useState<SystemLog[]>([]);
  const [level, setLevel] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [limit, setLimit] = useState(100);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);
  const [validationError, setValidationError] = useState<LocalizedErrorValue>(null);

  const load = useCallback(() => {
    if (!Number.isFinite(limit) || limit < 1 || limit > 500) {
      setValidationError({ type: 'key', key: 'invalidLimit' });
      setLoading(false);
      return Promise.resolve();
    }
    if (from && to && new Date(from).getTime() > new Date(to).getTime()) {
      setValidationError({ type: 'key', key: 'invalidDateRange' });
      setLoading(false);
      return Promise.resolve();
    }

    setValidationError(null);
    return adminApi
      .logs({ level, from: from || undefined, to: to || undefined, limit })
      .then(setItems)
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false));
  }, [from, level, limit, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetFilters = () => {
    setLevel('');
    setFrom('');
    setTo('');
    setLimit(100);
  };

  return (
    <>
      <PageHeader title={t('logs')} />
      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField select label={t('level')} value={level} onChange={(e) => setLevel(e.target.value)} sx={{ minWidth: 220 }}>
            <MenuItem value="">{t('allLevels')}</MenuItem>
            {logLevels.map((item) => (
              <MenuItem key={item} value={item}>
                {t(`logLevel.${item}`)}
              </MenuItem>
            ))}
          </TextField>
          <TextField label={t('from')} type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField label={t('to')} type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField
            label={t('limit')}
            type="number"
            value={limit}
            inputProps={{ min: 1, max: 500 }}
            onChange={(e) => setLimit(Number(e.target.value))}
          />
          <Button variant="text" startIcon={<RestartAltIcon />} onClick={resetFilters}>
            {t('resetFilters')}
          </Button>
        </Stack>
      </Paper>
      <LocalizedError error={validationError} onClose={() => setValidationError(null)} />
      <AsyncState loading={loading} error={error}>
        <Paper>
          {items.length ? (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>{t('date')}</TableCell>
                  <TableCell>{t('level')}</TableCell>
                  <TableCell>{t('action')}</TableCell>
                  <TableCell>{t('details')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((log) => (
                  <TableRow key={log.systemlog_id}>
                    <TableCell>{log.systemlog_id}</TableCell>
                    <TableCell>{formatDateTime(log.timestamp)}</TableCell>
                    <TableCell>{t(`logLevel.${log.level}`, log.level)}</TableCell>
                    <TableCell>{t(`logAction.${log.action}`, log.action)}</TableCell>
                    <TableCell>
                      <LogDetails details={log.details} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Typography color="text.secondary" sx={{ p: 3 }}>
              {t('noLogsFound')}
            </Typography>
          )}
        </Paper>
      </AsyncState>
    </>
  );
}
