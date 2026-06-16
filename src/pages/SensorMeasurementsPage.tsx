import { useCallback, useEffect, useState } from 'react';
import { Button, Grid, Paper, Stack, TextField, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { userApi } from '../api/services';
import { AsyncState } from '../components/AsyncState';
import { PageHeader } from '../components/PageHeader';
import { Measurement, SensorStats } from '../types';
import { useLocale } from '../hooks/useLocale';
import { LocalizedErrorValue } from '../components/localizedErrorUtils';

type MeasurementsRouteState = {
  sensorName?: string;
  unit?: string;
};

const statConfig = [
  ['min', 'statMinimum', true],
  ['max', 'statMaximum', true],
  ['avg', 'statAverage', true],
  ['count', 'statCount', false],
] as const;

const formatNumber = (value: unknown) => {
  if (typeof value !== 'number') return String(value ?? '');
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
};

const formatStatValue = (value: unknown, unit: string | undefined, showUnit: boolean) => {
  const formatted = formatNumber(value);
  return showUnit && unit ? `${formatted} ${unit}` : formatted;
};

export function SensorMeasurementsPage() {
  const { id } = useParams();
  const sensorId = Number(id);
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = (location.state ?? {}) as MeasurementsRouteState;
  const { t } = useTranslation();
  const { formatDateTime } = useLocale();
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [stats, setStats] = useState<SensorStats | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);

  const load = useCallback(async (filters?: { from?: string; to?: string }) => {
    setError(null);
    const params = filters ?? { from: from || undefined, to: to || undefined };
    const [nextMeasurements, nextStats] = await Promise.all([
      userApi.measurements(sensorId, params),
      userApi.stats(sensorId, params),
    ]);
    setMeasurements(nextMeasurements);
    setStats(nextStats);
  }, [from, sensorId, to]);

  const resetFilters = () => {
    setFrom('');
    setTo('');
    void load({ from: undefined, to: undefined });
  };

  useEffect(() => {
    load()
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false));
  }, [load]);

  return (
    <>
      <PageHeader
        title={routeState.sensorName ? `${t('sensorMeasurements')}: ${routeState.sensorName}` : t('sensorMeasurements')}
        actions={
          <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
            {t('back')}
          </Button>
        }
      />
      <AsyncState loading={loading} error={error}>
        <Paper sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
            <TextField size="small" label={t('from')} type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
            <TextField size="small" label={t('to')} type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
            <Button variant="text" startIcon={<RestartAltIcon />} onClick={resetFilters}>
              {t('resetFilters')}
            </Button>
          </Stack>
          {measurements.length ? (
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={measurements.map((item) => ({ ...item, time: formatDateTime(item.measured_at) }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" minTickGap={28} />
                <YAxis />
                <ChartTooltip formatter={(value) => [formatStatValue(value, routeState.unit, true), t('value')]} />
                <Line type="monotone" dataKey="value" stroke="#1f7a4d" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <Typography color="text.secondary">{t('noRecentMeasurements')}</Typography>
          )}
          <Grid container spacing={2} sx={{ mt: 2 }}>
            {stats &&
              statConfig
                .filter(([key]) => stats[key] !== undefined && stats[key] !== null)
                .map(([key, labelKey, showUnit]) => (
                  <Grid item xs={6} md={3} key={key}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography color="text.secondary">{t(labelKey)}</Typography>
                      <Typography variant="h6">{formatStatValue(stats[key], routeState.unit, showUnit)}</Typography>
                    </Paper>
                  </Grid>
                ))}
          </Grid>
        </Paper>
      </AsyncState>
    </>
  );
}
