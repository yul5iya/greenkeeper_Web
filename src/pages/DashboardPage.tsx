import { useCallback, useEffect, useState } from 'react';
import { Button, Divider, Grid, Paper, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DoneIcon from '@mui/icons-material/Done';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { userApi } from '../api/services';
import { AsyncState } from '../components/AsyncState';
import { PageHeader } from '../components/PageHeader';
import { StatusChip } from '../components/StatusChip';
import { LocalizedErrorValue } from '../components/localizedErrorUtils';
import { Alert, Dashboard, Device, Greenhouse, GreenhouseState, Measurement, Sensor } from '../types';
import { useLocale } from '../hooks/useLocale';

interface LatestMeasurement extends Measurement {
  greenhouseName: string;
  sensorName: string;
  unit: string;
}

interface DashboardView extends Dashboard {
  greenhouseItems: Greenhouse[];
  alertItems: Alert[];
  latestMeasurements: LatestMeasurement[];
  greenhouseNames: Record<number, string>;
  sensorNames: Record<number, string>;
}

const emptyDashboard: DashboardView = {
  greenhouses: 0,
  devices: 0,
  sensors: 0,
  alerts: 0,
  recentAlerts: [],
  greenhouseItems: [],
  alertItems: [],
  latestMeasurements: [],
  greenhouseNames: {},
  sensorNames: {},
};

const fallback = async <T,>(request: Promise<T>, value: T) => request.catch(() => value);
const optional = async <T,>(request: Promise<T>) => request.then((value) => ({ value })).catch(() => null);

const toTimestamp = (value: string) => new Date(value).getTime() || 0;

const formatThreshold = (alert: Alert, minLabel: string, maxLabel: string) => {
  const min = alert.threshold_min ?? '-';
  const max = alert.threshold_max ?? '-';
  return `${minLabel}: ${min}, ${maxLabel}: ${max}`;
};

const loadDashboard = async (): Promise<DashboardView> => {
  const [dashboard, greenhousesResult] = await Promise.all([
    fallback(userApi.dashboard(), emptyDashboard),
    optional<Greenhouse[]>(userApi.greenhouses()),
  ]);

  const greenhouses = greenhousesResult?.value ?? [];
  const greenhouseStates = await Promise.all(
    greenhouses.map((greenhouse) => optional<GreenhouseState>(userApi.greenhouseState(greenhouse.greenhouse_id))),
  );
  const greenhouseItems = greenhouses.map((greenhouse, index) => ({
    ...greenhouse,
    status: greenhouseStates[index]?.value.status ?? greenhouse.status,
  }));
  const devices = (
    await Promise.all(greenhouses.map((greenhouse) => fallback<Device[]>(userApi.devices(greenhouse.greenhouse_id), [])))
  ).flat();
  const sensors = (await Promise.all(devices.map((device) => fallback<Sensor[]>(userApi.sensors(device.device_id), [])))).flat();
  const alertsResult = await optional<Alert[]>(userApi.alerts({}));
  const alerts = [...(alertsResult?.value ?? dashboard.recentAlerts ?? [])].sort(
    (a, b) => toTimestamp(b.created_at) - toTimestamp(a.created_at),
  );
  const greenhouseNames = Object.fromEntries(
    greenhouses.map((greenhouse) => [greenhouse.greenhouse_id, greenhouse.name]),
  );
  const deviceGreenhouseIds = Object.fromEntries(devices.map((device) => [device.device_id, device.greenhouse_id]));
  const sensorNames = Object.fromEntries(sensors.map((sensor) => [sensor.sensor_id, sensor.name]));
  const measurementGroups = await Promise.all(
    sensors.map(async (sensor) => ({
      sensor,
      measurements: await fallback<Measurement[]>(userApi.measurements(sensor.sensor_id, {}), []),
    })),
  );
  const latestMeasurements = measurementGroups
    .flatMap(({ sensor, measurements }) => {
      const greenhouseId = deviceGreenhouseIds[sensor.device_id];
      return measurements.map((measurement) => ({
        ...measurement,
        greenhouseName: greenhouseNames[greenhouseId] ?? `#${greenhouseId}`,
        sensorName: sensor.name,
        unit: sensor.unit,
      }));
    })
    .sort((a, b) => toTimestamp(b.measured_at) - toTimestamp(a.measured_at))
    .slice(0, 5);

  return {
    ...dashboard,
    greenhouses: greenhousesResult ? greenhouses.length : dashboard.greenhouses,
    devices: greenhousesResult ? devices.length : dashboard.devices,
    sensors: greenhousesResult ? sensors.length : dashboard.sensors,
    alerts: alertsResult ? alerts.length : dashboard.alerts,
    recentAlerts: alerts.slice(0, 5),
    greenhouseItems,
    alertItems: alerts,
    latestMeasurements,
    greenhouseNames,
    sensorNames,
  };
};

export function DashboardPage() {
  const { t } = useTranslation();
  const { formatDateTime } = useLocale();
  const [data, setData] = useState<DashboardView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);

  const load = useCallback(() =>
    loadDashboard()
      .then(setData)
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false)), []);

  useEffect(() => {
    void load();
  }, [load]);

  const metrics = [
    [t('greenhouses'), data?.greenhouses],
    [t('devices'), data?.devices],
    [t('sensors'), data?.sensors],
    [t('alerts'), data?.alerts],
  ];

  return (
    <>
      <PageHeader
        title={t('dashboard')}
        actions={
          <>
            <Button component={RouterLink} to="/greenhouses" variant="contained" startIcon={<AddIcon />}>
              {t('addGreenhouse')}
            </Button>
            <Button component={RouterLink} to="/alerts" variant="outlined" startIcon={<NotificationsActiveIcon />}>
              {t('viewAlerts')}
            </Button>
          </>
        }
      />
      <AsyncState loading={loading} error={error}>
        <Grid container spacing={2}>
          {metrics.map(([label, value]) => (
            <Grid item xs={12} sm={6} md={3} key={String(label)}>
              <Paper sx={{ p: 3 }}>
                <Typography color="text.secondary">{label}</Typography>
                <Typography variant="h3" sx={{ fontWeight: 800 }}>
                  {typeof value === 'number' ? value : 0}
                </Typography>
              </Paper>
            </Grid>
          ))}

          <Grid item xs={12} md={5}>
            <Paper sx={{ p: 3, height: '100%' }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                {t('greenhouseStatus')}
              </Typography>
              <Stack spacing={1.5}>
                {data?.greenhouseItems.length ? (
                  data.greenhouseItems.map((greenhouse) => (
                    <Stack key={greenhouse.greenhouse_id} direction="row" spacing={2} alignItems="center">
                      <StatusChip value={greenhouse.status} />
                      <Typography sx={{ flexGrow: 1 }}>{greenhouse.name}</Typography>
                      <Button component={RouterLink} to={`/greenhouses/${greenhouse.greenhouse_id}`} size="small">
                        {t('open')}
                      </Button>
                    </Stack>
                  ))
                ) : (
                  <Typography color="text.secondary">{t('noGreenhouseStatusData')}</Typography>
                )}
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} md={7}>
            <Paper sx={{ p: 3, height: '100%' }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                {t('recentMeasurements')}
              </Typography>
              <Stack spacing={1.5} divider={<Divider flexItem />}>
                {data?.latestMeasurements.length ? (
                  data.latestMeasurements.map((measurement) => (
                    <Stack
                      key={measurement.measurement_id}
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                      alignItems={{ sm: 'center' }}
                    >
                      <Typography sx={{ flexGrow: 1 }}>
                        {measurement.greenhouseName} / {measurement.sensorName}
                      </Typography>
                      <Typography sx={{ fontWeight: 700 }}>
                        {measurement.value} {measurement.unit}
                      </Typography>
                      <Typography color="text.secondary">{formatDateTime(measurement.measured_at)}</Typography>
                    </Stack>
                  ))
                ) : (
                  <Typography color="text.secondary">{t('noRecentMeasurements')}</Typography>
                )}
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12}>
            <Paper sx={{ p: 3 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
                <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
                  {t('latestAlerts')}
                </Typography>
                <Button component={RouterLink} to="/alerts" size="small">
                  {t('viewAlerts')}
                </Button>
              </Stack>
              <Stack spacing={1.5} divider={<Divider flexItem />}>
                {data?.recentAlerts?.length ? (
                  data.recentAlerts.map((alert) => (
                    <Stack
                      key={alert.alert_id}
                      direction={{ xs: 'column', md: 'row' }}
                      spacing={1.5}
                      alignItems={{ md: 'center' }}
                    >
                      <StatusChip value={alert.status} />
                      <Typography>#{alert.alert_id}</Typography>
                      <Typography sx={{ fontWeight: 700 }}>{alert.value}</Typography>
                      <Typography sx={{ flexGrow: 1 }}>
                        {data.greenhouseNames[alert.greenhouse_id] ?? `${t('greenhouse')} #${alert.greenhouse_id}`} /{' '}
                        {data.sensorNames[alert.sensor_id] ?? `${t('sensor')} #${alert.sensor_id}`}
                      </Typography>
                      <Typography color="text.secondary">
                        {formatThreshold(alert, t('min'), t('max'))}
                      </Typography>
                      <Typography color="text.secondary">{formatDateTime(alert.created_at)}</Typography>
                      {alert.status === 'NEW' && (
                        <Button
                          size="small"
                          startIcon={<DoneIcon />}
                          onClick={async () => {
                            await userApi.markAlertRead(alert.alert_id);
                            await load();
                          }}
                        >
                          {t('markRead')}
                        </Button>
                      )}
                    </Stack>
                  ))
                ) : (
                  <Typography color="text.secondary">{t('noNewAlerts')}</Typography>
                )}
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </AsyncState>
    </>
  );
}
