import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import DoneIcon from '@mui/icons-material/Done';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { useTranslation } from 'react-i18next';
import { userApi } from '../api/services';
import { alertStatuses } from '../constants';
import { AsyncState } from '../components/AsyncState';
import { PageHeader } from '../components/PageHeader';
import { StatusChip } from '../components/StatusChip';
import { LocalizedErrorValue } from '../components/localizedErrorUtils';
import { Alert, AlertStatus, Device, Greenhouse, Sensor } from '../types';
import { useLocale } from '../hooks/useLocale';

type SensorInfo = Pick<Sensor, 'name' | 'unit'>;

const fallback = async <T,>(request: Promise<T>, value: T) => request.catch(() => value);

export function AlertsPage() {
  const { t } = useTranslation();
  const { formatDateTime } = useLocale();
  const [items, setItems] = useState<Alert[]>([]);
  const [greenhouses, setGreenhouses] = useState<Greenhouse[]>([]);
  const [greenhouseNames, setGreenhouseNames] = useState<Record<number, string>>({});
  const [sensorInfo, setSensorInfo] = useState<Record<number, SensorInfo>>({});
  const [status, setStatus] = useState<AlertStatus | ''>('');
  const [greenhouseId, setGreenhouseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);

  const load = useCallback(() =>
    userApi
      .alerts({ status, greenhouseId })
      .then(setItems)
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false)), [greenhouseId, status]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const loadMetadata = async () => {
      const nextGreenhouses = await userApi.greenhouses();
      const devices = (
        await Promise.all(
          nextGreenhouses.map((greenhouse) => fallback<Device[]>(userApi.devices(greenhouse.greenhouse_id), [])),
        )
      ).flat();
      const sensors = (
        await Promise.all(devices.map((device) => fallback<Sensor[]>(userApi.sensors(device.device_id), [])))
      ).flat();

      setGreenhouses(nextGreenhouses);
      setGreenhouseNames(Object.fromEntries(nextGreenhouses.map((greenhouse) => [greenhouse.greenhouse_id, greenhouse.name])));
      setSensorInfo(Object.fromEntries(sensors.map((sensor) => [sensor.sensor_id, { name: sensor.name, unit: sensor.unit }])));
    };

    loadMetadata().catch((err) => setError({ type: 'api', error: err }));
  }, []);

  const resetFilters = () => {
    setStatus('');
    setGreenhouseId('');
  };

  return (
    <>
      <PageHeader title={t('alerts')} />
      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField select label={t('status')} value={status} onChange={(e) => setStatus(e.target.value as AlertStatus | '')} sx={{ minWidth: 180 }}>
            <MenuItem value="">{t('noData')}</MenuItem>
            {alertStatuses.map((item) => (
              <MenuItem key={item} value={item}>
                {t(`statusLabel.${item}`)}
              </MenuItem>
            ))}
          </TextField>
          <TextField select label={t('greenhouse')} value={greenhouseId} onChange={(e) => setGreenhouseId(e.target.value)} sx={{ minWidth: 220 }}>
            <MenuItem value="">{t('noData')}</MenuItem>
            {greenhouses.map((greenhouse) => (
              <MenuItem key={greenhouse.greenhouse_id} value={String(greenhouse.greenhouse_id)}>
                {greenhouse.name}
              </MenuItem>
            ))}
          </TextField>
          <Button variant="text" startIcon={<RestartAltIcon />} onClick={resetFilters}>
            {t('resetFilters')}
          </Button>
        </Stack>
      </Paper>
      <AsyncState loading={loading} error={error}>
        <Paper>
          {items.length ? (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>{t('status')}</TableCell>
                  <TableCell>{t('value')}</TableCell>
                  <TableCell>{t('greenhouse')}</TableCell>
                  <TableCell>{t('sensor')}</TableCell>
                  <TableCell>{t('thresholdMin')}</TableCell>
                  <TableCell>{t('thresholdMax')}</TableCell>
                  <TableCell>{t('date')}</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((alert) => {
                  const sensor = sensorInfo[alert.sensor_id];
                  const unit = sensor?.unit ? ` ${sensor.unit}` : '';

                  return (
                    <TableRow key={alert.alert_id}>
                      <TableCell>{alert.alert_id}</TableCell>
                      <TableCell>
                        <StatusChip value={alert.status} />
                      </TableCell>
                      <TableCell>{`${alert.value}${unit}`}</TableCell>
                      <TableCell>{greenhouseNames[alert.greenhouse_id] ?? `${t('greenhouse')} #${alert.greenhouse_id}`}</TableCell>
                      <TableCell>{sensor?.name ?? `${t('sensor')} #${alert.sensor_id}`}</TableCell>
                      <TableCell>{alert.threshold_min === null ? '-' : `${alert.threshold_min}${unit}`}</TableCell>
                      <TableCell>{alert.threshold_max === null ? '-' : `${alert.threshold_max}${unit}`}</TableCell>
                      <TableCell>{formatDateTime(alert.created_at)}</TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          startIcon={<DoneIcon />}
                          disabled={alert.status === 'READ'}
                          onClick={async () => {
                            await userApi.markAlertRead(alert.alert_id);
                            await load();
                          }}
                        >
                          {alert.status === 'READ' ? t('alreadyRead') : t('markRead')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <Typography color="text.secondary" sx={{ p: 3 }}>
              {t('noAlertsFound')}
            </Typography>
          )}
        </Paper>
      </AsyncState>
    </>
  );
}
