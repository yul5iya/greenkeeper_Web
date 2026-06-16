import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Grid,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { userApi } from '../api/services';
import { AsyncState } from '../components/AsyncState';
import { LocalizedError } from '../components/LocalizedError';
import { LocalizedErrorValue } from '../components/localizedErrorUtils';
import { PageHeader } from '../components/PageHeader';
import { StatusChip } from '../components/StatusChip';
import { Greenhouse, GreenhouseState } from '../types';
import { useLocale } from '../hooks/useLocale';

const optional = async <T,>(request: Promise<T>) => request.then((value) => ({ value })).catch(() => null);

type GreenhouseFormErrors = {
  name?: 'requiredField';
  description?: 'requiredField';
};

export function GreenhousesPage() {
  const { t } = useTranslation();
  const { formatDateTime, collator } = useLocale();
  const [items, setItems] = useState<Greenhouse[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);
  const [actionError, setActionError] = useState<LocalizedErrorValue>(null);
  const [formErrors, setFormErrors] = useState<GreenhouseFormErrors>({});
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const load = useCallback(() =>
    userApi
      .greenhouses()
      .then(async (greenhouses) => {
        const states = await Promise.all(
          greenhouses.map((greenhouse) => optional<GreenhouseState>(userApi.greenhouseState(greenhouse.greenhouse_id))),
        );
        setItems(
          greenhouses.map((greenhouse, index) => ({
            ...greenhouse,
            status: states[index]?.value.status ?? greenhouse.status,
          })),
        );
      })
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false)), []);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(() => [...items].sort((a, b) => collator.compare(a.name, b.name)), [collator, items]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextFormErrors: GreenhouseFormErrors = {
      name: name.trim() ? undefined : 'requiredField',
      description: description.trim() ? undefined : 'requiredField',
    };
    setFormErrors(nextFormErrors);
    if (Object.values(nextFormErrors).some(Boolean)) {
      return;
    }
    try {
      setActionError(null);
      await userApi.createGreenhouse({ name: name.trim(), description: description.trim() });
      setName('');
      setDescription('');
      await load();
      setSuccessMessage(t('greenhouseCreated'));
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  return (
    <>
      <PageHeader title={t('greenhouses')} />
      <AsyncState loading={loading} error={error}>
        <Grid container spacing={2}>
          {actionError && (
            <Grid item xs={12}>
              <LocalizedError error={actionError} onClose={() => setActionError(null)} />
            </Grid>
          )}
          <Grid item xs={12} md={4}>
            <Paper component="form" onSubmit={submit} noValidate sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                {t('createGreenhouse')}
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label={t('name')}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormErrors((current) => ({ ...current, name: undefined }));
                  }}
                  error={Boolean(formErrors.name)}
                  helperText={formErrors.name ? t(formErrors.name) : undefined}
                  required
                />
                <TextField
                  label={t('description')}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setFormErrors((current) => ({ ...current, description: undefined }));
                  }}
                  error={Boolean(formErrors.description)}
                  helperText={formErrors.description ? t(formErrors.description) : undefined}
                  multiline
                  rows={3}
                  required
                />
                <Button type="submit" variant="contained" startIcon={<AddIcon />}>
                  {t('create')}
                </Button>
              </Stack>
            </Paper>
          </Grid>
          <Grid item xs={12} md={8}>
            <Grid container spacing={2}>
              {sorted.length ? sorted.map((greenhouse) => (
                <Grid item xs={12} sm={6} key={greenhouse.greenhouse_id}>
                  <Paper sx={{ p: 2 }}>
                    <Stack spacing={1}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography
                          component={RouterLink}
                          to={`/greenhouses/${greenhouse.greenhouse_id}`}
                          variant="h6"
                          sx={{ color: 'inherit', fontWeight: 700, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                        >
                          {greenhouse.name}
                        </Typography>
                        <StatusChip value={greenhouse.status} />
                      </Stack>
                      <Typography color="text.secondary">{greenhouse.description || t('noData')}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {formatDateTime(greenhouse.created_at)}
                      </Typography>
                      <Stack direction="row" justifyContent="flex-end">
                        <Tooltip title={t('open')}>
                          <IconButton component={RouterLink} to={`/greenhouses/${greenhouse.greenhouse_id}`}>
                            <OpenInNewIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={t('delete')}>
                          <IconButton
                            color="error"
                            onClick={async () => {
                              if (!window.confirm(t('confirmDeleteGreenhouse'))) return;
                              try {
                                setActionError(null);
                                await userApi.deleteGreenhouse(greenhouse.greenhouse_id);
                                await load();
                              } catch (err) {
                                setActionError({ type: 'api', error: err });
                              }
                            }}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>
                  </Paper>
                </Grid>
              )) : (
                <Grid item xs={12}>
                  <Paper sx={{ p: 3 }}>
                    <Typography color="text.secondary">{t('noGreenhouses')}</Typography>
                  </Paper>
                </Grid>
              )}
            </Grid>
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
