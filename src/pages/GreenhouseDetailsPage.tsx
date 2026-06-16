import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { userApi } from '../api/services';
import { sensorTypes, unitsBySensorType } from '../constants';
import { AsyncState } from '../components/AsyncState';
import { LocalizedError } from '../components/LocalizedError';
import { LocalizedErrorValue } from '../components/localizedErrorUtils';
import { PageHeader } from '../components/PageHeader';
import { StatusChip } from '../components/StatusChip';
import { Device, Greenhouse, GreenhouseState, Sensor, SensorType, Unit } from '../types';
import { useLocale } from '../hooks/useLocale';

type SensorsByDevice = Record<number, Sensor[]>;
type ThresholdDrafts = Record<number, { threshold_min: string; threshold_max: string }>;
type ValidationKey = 'requiredField' | 'thresholdOrderInvalid';
type DeviceFormErrors = {
  deviceIdentifier?: 'requiredField';
  accessToken?: 'requiredField';
};
type SensorFieldErrors = Partial<Record<'name' | 'thresholdMin' | 'thresholdMax', ValidationKey>>;
type ThresholdFieldErrors = Partial<Record<'threshold_min' | 'threshold_max', ValidationKey>>;
type SensorFormState = {
  name: string;
  type: SensorType;
  unit: Unit;
  thresholdMin: string;
  thresholdMax: string;
};

const emptySensorForm: SensorFormState = {
  name: '',
  type: 'AIR_TEMPERATURE',
  unit: 'C',
  thresholdMin: '',
  thresholdMax: '',
};

const parseRequiredNumber = (value: string) => {
  if (value.trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export function GreenhouseDetailsPage() {
  const { id } = useParams();
  const greenhouseId = Number(id);
  const { t } = useTranslation();
  const { formatDateTime, collator } = useLocale();
  const [greenhouse, setGreenhouse] = useState<Greenhouse | null>(null);
  const [state, setState] = useState<GreenhouseState | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [sensorsByDevice, setSensorsByDevice] = useState<SensorsByDevice>({});
  const [thresholdDrafts, setThresholdDrafts] = useState<ThresholdDrafts>({});
  const [sensorForms, setSensorForms] = useState<Record<number, SensorFormState>>({});
  const [deviceIdentifier, setDeviceIdentifier] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [deviceFormErrors, setDeviceFormErrors] = useState<DeviceFormErrors>({});
  const [sensorFormErrors, setSensorFormErrors] = useState<Record<number, SensorFieldErrors>>({});
  const [thresholdErrors, setThresholdErrors] = useState<Record<number, ThresholdFieldErrors>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);
  const [actionError, setActionError] = useState<LocalizedErrorValue>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadGreenhouse = useCallback(async () => {
    setError(null);
    const [nextGreenhouse, nextState, nextDevices] = await Promise.all([
      userApi.greenhouse(greenhouseId),
      userApi.greenhouseState(greenhouseId),
      userApi.devices(greenhouseId),
    ]);
    const sensorGroups = await Promise.all(
      nextDevices.map(async (device) => ({
        deviceId: device.device_id,
        sensors: await userApi.sensors(device.device_id),
      })),
    );
    const nextSensorsByDevice = Object.fromEntries(
      sensorGroups.map(({ deviceId, sensors }) => [deviceId, sensors]),
    ) as SensorsByDevice;
    const nextThresholdDrafts = Object.fromEntries(
      sensorGroups.flatMap(({ sensors }) =>
        sensors.map((sensor) => [
          sensor.sensor_id,
          {
            threshold_min: sensor.threshold_min?.toString() ?? '',
            threshold_max: sensor.threshold_max?.toString() ?? '',
          },
        ]),
      ),
    ) as ThresholdDrafts;

    setGreenhouse(nextGreenhouse);
    setState(nextState);
    setDevices(nextDevices);
    setSensorsByDevice(nextSensorsByDevice);
    setThresholdDrafts(nextThresholdDrafts);
    setSensorForms((current) =>
      Object.fromEntries(nextDevices.map((device) => [device.device_id, current[device.device_id] ?? emptySensorForm])),
    );
  }, [greenhouseId]);

  useEffect(() => {
    loadGreenhouse()
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false));
  }, [loadGreenhouse]);

  const sortedDevices = useMemo(
    () => [...devices].sort((a, b) => collator.compare(a.device_identifier, b.device_identifier)),
    [collator, devices],
  );

  const createDevice = async (event: FormEvent) => {
    event.preventDefault();
    const nextFormErrors: DeviceFormErrors = {
      deviceIdentifier: deviceIdentifier.trim() ? undefined : 'requiredField',
      accessToken: accessToken.trim() ? undefined : 'requiredField',
    };
    setDeviceFormErrors(nextFormErrors);
    if (Object.values(nextFormErrors).some(Boolean)) {
      return;
    }
    try {
      setActionError(null);
      await userApi.createDevice({
        greenhouseId,
        deviceIdentifier: deviceIdentifier.trim(),
        accessToken: accessToken.trim(),
      });
      setDeviceIdentifier('');
      setAccessToken('');
      setDeviceFormErrors({});
      await loadGreenhouse();
      setSuccessMessage(t('deviceCreated'));
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  const updateSensorForm = (deviceId: number, patch: Partial<SensorFormState>) => {
    setSensorForms((current) => {
      const next = { ...(current[deviceId] ?? emptySensorForm), ...patch };
      return { ...current, [deviceId]: next };
    });
    setSensorFormErrors((current) => {
      const nextErrors = { ...(current[deviceId] ?? {}) };
      if ('name' in patch) nextErrors.name = undefined;
      if ('thresholdMin' in patch) nextErrors.thresholdMin = undefined;
      if ('thresholdMax' in patch) nextErrors.thresholdMax = undefined;
      return { ...current, [deviceId]: nextErrors };
    });
  };

  const createSensor = async (event: FormEvent, deviceId: number) => {
    event.preventDefault();
    const form = sensorForms[deviceId] ?? emptySensorForm;
    const min = parseRequiredNumber(form.thresholdMin);
    const max = parseRequiredNumber(form.thresholdMax);
    const nextFormErrors: SensorFieldErrors = {
      name: form.name.trim() ? undefined : 'requiredField',
      thresholdMin: min === null ? 'requiredField' : undefined,
      thresholdMax: max === null ? 'requiredField' : undefined,
    };
    if (min === null || max === null) {
      setSensorFormErrors((current) => ({ ...current, [deviceId]: nextFormErrors }));
      return;
    }
    if (Object.values(nextFormErrors).some(Boolean)) {
      setSensorFormErrors((current) => ({ ...current, [deviceId]: nextFormErrors }));
      return;
    }
    if (min >= max) {
      setSensorFormErrors((current) => ({
        ...current,
        [deviceId]: { ...nextFormErrors, thresholdMax: 'thresholdOrderInvalid' },
      }));
      return;
    }
    try {
      setActionError(null);
      await userApi.createSensor({
        deviceId,
        type: form.type,
        unit: form.unit,
        name: form.name.trim(),
        thresholdMin: min,
        thresholdMax: max,
      });
      setSensorForms((current) => ({ ...current, [deviceId]: emptySensorForm }));
      setSensorFormErrors((current) => ({ ...current, [deviceId]: {} }));
      await loadGreenhouse();
      setSuccessMessage(t('sensorCreated'));
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  const updateThresholdDraft = (sensorId: number, field: 'threshold_min' | 'threshold_max', value: string) => {
    setThresholdDrafts((current) => ({
      ...current,
      [sensorId]: {
        threshold_min: current[sensorId]?.threshold_min ?? '',
        threshold_max: current[sensorId]?.threshold_max ?? '',
        [field]: value,
      },
    }));
    setThresholdErrors((current) => ({
      ...current,
      [sensorId]: { ...(current[sensorId] ?? {}), [field]: undefined },
    }));
  };

  const saveThresholds = async (sensor: Sensor) => {
    const draft = thresholdDrafts[sensor.sensor_id] ?? { threshold_min: '', threshold_max: '' };
    const min = parseRequiredNumber(draft.threshold_min);
    const max = parseRequiredNumber(draft.threshold_max);
    const nextFieldErrors: ThresholdFieldErrors = {
      threshold_min: min === null ? 'requiredField' : undefined,
      threshold_max: max === null ? 'requiredField' : undefined,
    };
    if (min === null || max === null) {
      setThresholdErrors((current) => ({ ...current, [sensor.sensor_id]: nextFieldErrors }));
      return;
    }
    if (min >= max) {
      setThresholdErrors((current) => ({
        ...current,
        [sensor.sensor_id]: { ...nextFieldErrors, threshold_max: 'thresholdOrderInvalid' },
      }));
      return;
    }
    try {
      setActionError(null);
      await userApi.updateThresholds(sensor.sensor_id, {
        thresholdMin: min,
        thresholdMax: max,
      });
      setThresholdErrors((current) => ({ ...current, [sensor.sensor_id]: {} }));
      await loadGreenhouse();
      setSuccessMessage(t('thresholdsUpdated'));
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  const deleteDevice = async (deviceId: number) => {
    if (!window.confirm(t('confirmDeleteDevice'))) return;
    try {
      setActionError(null);
      await userApi.deleteDevice(deviceId);
      await loadGreenhouse();
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  const deleteSensor = async (sensorId: number) => {
    if (!window.confirm(t('confirmDeleteSensor'))) return;
    try {
      setActionError(null);
      await userApi.deleteSensor(sensorId);
      await loadGreenhouse();
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  return (
    <>
      <PageHeader
        title={greenhouse?.name ?? t('greenhouseDetails')}
        actions={
          <Button component={RouterLink} to="/greenhouses" variant="outlined" startIcon={<ArrowBackIcon />}>
            {t('backToGreenhouses')}
          </Button>
        }
      />
      <AsyncState loading={loading} error={error}>
        <Grid container spacing={2}>
          {actionError && (
            <Grid item xs={12}>
              <LocalizedError error={actionError} onClose={() => setActionError(null)} />
            </Grid>
          )}
          <Grid item xs={12}>
            <Paper sx={{ p: 3 }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
                <Stack spacing={1} sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {t('greenhouseSummary')}
                  </Typography>
                  <Typography>{greenhouse?.description || t('noData')}</Typography>
                  <Typography color="text.secondary">
                    {t('createdAt')}: {greenhouse ? formatDateTime(greenhouse.created_at) : t('noData')}
                  </Typography>
                </Stack>
                <StatusChip value={state?.status ?? greenhouse?.status} />
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper component="form" onSubmit={createDevice} noValidate sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                {t('createDevice')}
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label={t('deviceIdentifier')}
                  value={deviceIdentifier}
                  onChange={(event) => {
                    setDeviceIdentifier(event.target.value);
                    setDeviceFormErrors((current) => ({ ...current, deviceIdentifier: undefined }));
                  }}
                  error={Boolean(deviceFormErrors.deviceIdentifier)}
                  helperText={deviceFormErrors.deviceIdentifier ? t(deviceFormErrors.deviceIdentifier) : undefined}
                  required
                />
                <TextField
                  label={t('accessToken')}
                  value={accessToken}
                  onChange={(event) => {
                    setAccessToken(event.target.value);
                    setDeviceFormErrors((current) => ({ ...current, accessToken: undefined }));
                  }}
                  error={Boolean(deviceFormErrors.accessToken)}
                  helperText={deviceFormErrors.accessToken ? t(deviceFormErrors.accessToken) : undefined}
                  required
                />
                <Button type="submit" variant="contained" startIcon={<AddIcon />}>
                  {t('create')}
                </Button>
              </Stack>
            </Paper>
          </Grid>

          <Grid item xs={12} md={8}>
            <Stack spacing={2}>
              {sortedDevices.length ? (
                sortedDevices.map((device) => {
                  const sensors = [...(sensorsByDevice[device.device_id] ?? [])].sort((a, b) =>
                    collator.compare(a.name, b.name),
                  );
                  const form = sensorForms[device.device_id] ?? emptySensorForm;
                  const formErrors = sensorFormErrors[device.device_id] ?? {};

                  return (
                    <Paper key={device.device_id} sx={{ p: 3 }}>
                      <Stack spacing={2}>
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                          <Stack spacing={0.5} sx={{ flexGrow: 1 }}>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                              {device.device_identifier}
                            </Typography>
                            <Typography color="text.secondary">
                              {t('createdAt')}: {formatDateTime(device.created_at)}
                            </Typography>
                          </Stack>
                          <StatusChip value={device.is_active} booleanVariant="active" />
                          <Tooltip title={t('delete')}>
                            <IconButton color="error" onClick={() => void deleteDevice(device.device_id)}>
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </Stack>

                        <Paper
                          variant="outlined"
                          component="form"
                          onSubmit={(event) => createSensor(event, device.device_id)}
                          noValidate
                          sx={{ p: 2 }}
                        >
                          <Typography sx={{ mb: 2, fontWeight: 700 }}>{t('createSensor')}</Typography>
                          <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                              <TextField
                                fullWidth
                                label={t('name')}
                                value={form.name}
                                onChange={(event) => updateSensorForm(device.device_id, { name: event.target.value })}
                                error={Boolean(formErrors.name)}
                                helperText={formErrors.name ? t(formErrors.name) : undefined}
                                required
                              />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                              <TextField
                                fullWidth
                                select
                                label={t('type')}
                                value={form.type}
                                onChange={(event) => {
                                  const nextType = event.target.value as SensorType;
                                  updateSensorForm(device.device_id, { type: nextType, unit: unitsBySensorType[nextType][0] });
                                }}
                              >
                                {sensorTypes.map((type) => (
                                  <MenuItem key={type} value={type}>
                                    {t(`sensorType.${type}`)}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </Grid>
                            <Grid item xs={12} sm={4}>
                              <TextField
                                fullWidth
                                select
                                label={t('unit')}
                                value={form.unit}
                                onChange={(event) => updateSensorForm(device.device_id, { unit: event.target.value as Unit })}
                              >
                                {unitsBySensorType[form.type].map((unit) => (
                                  <MenuItem key={unit} value={unit}>
                                    {unit}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </Grid>
                            <Grid item xs={12} sm={4}>
                              <TextField
                                fullWidth
                                label={t('thresholdMin')}
                                type="number"
                                value={form.thresholdMin}
                                onChange={(event) => updateSensorForm(device.device_id, { thresholdMin: event.target.value })}
                                error={Boolean(formErrors.thresholdMin)}
                                helperText={formErrors.thresholdMin ? t(formErrors.thresholdMin) : undefined}
                                required
                              />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                              <TextField
                                fullWidth
                                label={t('thresholdMax')}
                                type="number"
                                value={form.thresholdMax}
                                onChange={(event) => updateSensorForm(device.device_id, { thresholdMax: event.target.value })}
                                error={Boolean(formErrors.thresholdMax)}
                                helperText={formErrors.thresholdMax ? t(formErrors.thresholdMax) : undefined}
                                required
                              />
                            </Grid>
                            <Grid item xs={12}>
                              <Button type="submit" variant="contained" startIcon={<AddIcon />}>
                                {t('create')}
                              </Button>
                            </Grid>
                          </Grid>
                        </Paper>

                        <Stack spacing={1.5}>
                          <Typography sx={{ fontWeight: 700 }}>{t('sensors')}</Typography>
                          {sensors.length ? (
                            sensors.map((sensor) => {
                              const draft = thresholdDrafts[sensor.sensor_id] ?? { threshold_min: '', threshold_max: '' };
                              const thresholdFieldErrors = thresholdErrors[sensor.sensor_id] ?? {};
                              return (
                                <Paper key={sensor.sensor_id} variant="outlined" sx={{ p: 2 }}>
                                  <Grid container spacing={2} alignItems="center">
                                    <Grid item xs={12} md={3}>
                                      <Typography sx={{ fontWeight: 700 }}>{sensor.name}</Typography>
                                      <Typography color="text.secondary">{t(`sensorType.${sensor.type}`)}</Typography>
                                    </Grid>
                                    <Grid item xs={6} md={1.5}>
                                      <Typography color="text.secondary">{t('unit')}</Typography>
                                      <Typography>{sensor.unit}</Typography>
                                    </Grid>
                                    <Grid item xs={6} md={1.5}>
                                      <Typography color="text.secondary">{t('status')}</Typography>
                                      <StatusChip value={sensor.is_active} booleanVariant="active" />
                                    </Grid>
                                    <Grid item xs={12} sm={6} md={2}>
                                      <TextField
                                        fullWidth
                                        size="small"
                                        label={t('thresholdMin')}
                                        type="number"
                                        value={draft.threshold_min}
                                        onChange={(event) =>
                                          updateThresholdDraft(sensor.sensor_id, 'threshold_min', event.target.value)
                                        }
                                        error={Boolean(thresholdFieldErrors.threshold_min)}
                                        helperText={
                                          thresholdFieldErrors.threshold_min ? t(thresholdFieldErrors.threshold_min) : undefined
                                        }
                                        required
                                      />
                                    </Grid>
                                    <Grid item xs={12} sm={6} md={2}>
                                      <TextField
                                        fullWidth
                                        size="small"
                                        label={t('thresholdMax')}
                                        type="number"
                                        value={draft.threshold_max}
                                        onChange={(event) =>
                                          updateThresholdDraft(sensor.sensor_id, 'threshold_max', event.target.value)
                                        }
                                        error={Boolean(thresholdFieldErrors.threshold_max)}
                                        helperText={
                                          thresholdFieldErrors.threshold_max ? t(thresholdFieldErrors.threshold_max) : undefined
                                        }
                                        required
                                      />
                                    </Grid>
                                    <Grid item xs={12} md={2}>
                                      <Stack direction="row" justifyContent={{ xs: 'flex-start', md: 'flex-end' }}>
                                        <Tooltip title={t('editThresholds')}>
                                          <IconButton color="primary" onClick={() => void saveThresholds(sensor)}>
                                            <SaveIcon />
                                          </IconButton>
                                        </Tooltip>
                                        <Tooltip title={t('viewMeasurements')}>
                                          <IconButton
                                            component={RouterLink}
                                            to={`/sensors/${sensor.sensor_id}/measurements`}
                                            state={{ sensorName: sensor.name, unit: sensor.unit }}
                                          >
                                            <ShowChartIcon />
                                          </IconButton>
                                        </Tooltip>
                                        <Tooltip title={t('delete')}>
                                          <IconButton color="error" onClick={() => void deleteSensor(sensor.sensor_id)}>
                                            <DeleteIcon />
                                          </IconButton>
                                        </Tooltip>
                                      </Stack>
                                    </Grid>
                                  </Grid>
                                </Paper>
                              );
                            })
                          ) : (
                            <Paper variant="outlined" sx={{ p: 2 }}>
                              <Typography color="text.secondary">{t('noSensors')}</Typography>
                            </Paper>
                          )}
                        </Stack>
                      </Stack>
                    </Paper>
                  );
                })
              ) : (
                <Paper sx={{ p: 3 }}>
                  <Typography color="text.secondary">{t('noDevices')}</Typography>
                </Paper>
              )}
            </Stack>
          </Grid>
        </Grid>
      </AsyncState>
      <Snackbar
        open={Boolean(successMessage)}
        autoHideDuration={2500}
        message={successMessage}
        onClose={() => setSuccessMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
}
