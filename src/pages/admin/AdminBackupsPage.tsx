import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  Button,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DownloadIcon from '@mui/icons-material/Download';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/services';
import { AsyncState } from '../../components/AsyncState';
import { PageHeader } from '../../components/PageHeader';
import { Backup } from '../../types';
import { useLocale } from '../../hooks/useLocale';
import { LocalizedErrorValue } from '../../components/localizedErrorUtils';
import { LocalizedError } from '../../components/LocalizedError';

export function AdminBackupsPage() {
  const { t } = useTranslation();
  const { formatDateTime } = useLocale();
  const [items, setItems] = useState<Backup[]>([]);
  const [limit, setLimit] = useState(50);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);
  const [actionError, setActionError] = useState<LocalizedErrorValue>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!Number.isFinite(limit) || limit < 1 || limit > 100) {
      setActionError({ type: 'key', key: 'invalidBackupLimit' });
      setLoading(false);
      return Promise.resolve();
    }

    setActionError(null);
    return adminApi
      .backups({ limit })
      .then(setItems)
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false));
  }, [limit]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (!Number.isFinite(limit) || limit < 1 || limit > 100) {
      setActionError({ type: 'key', key: 'invalidBackupLimit' });
      return;
    }
    try {
      setActionError(null);
      await adminApi.createBackup(comment);
      setComment('');
      await load();
      setSuccessMessage(t('backupCreated'));
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  const resetFilters = () => {
    setLimit(50);
    setActionError(null);
  };

  const downloadBackup = async (backup: Backup) => {
    try {
      setActionError(null);
      const blob = await adminApi.downloadBackup(backup.backup_id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup-${backup.backup_id}.sql`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError({ type: 'api', error: err });
    }
  };

  return (
    <>
      <PageHeader title={t('backups')} />
      <Paper component="form" onSubmit={create} sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            label={t('limit')}
            type="number"
            value={limit}
            inputProps={{ min: 1, max: 100 }}
            onChange={(e) => setLimit(Number(e.target.value))}
          />
          <TextField label={t('comment')} value={comment} onChange={(e) => setComment(e.target.value)} sx={{ flexGrow: 1 }} />
          <Button variant="text" startIcon={<RestartAltIcon />} onClick={resetFilters}>
            {t('resetFilters')}
          </Button>
          <Button type="submit" variant="contained" startIcon={<AddIcon />}>
            {t('createBackup')}
          </Button>
        </Stack>
      </Paper>
      <LocalizedError error={actionError} onClose={() => setActionError(null)} />
      <AsyncState loading={loading} error={error}>
        <Paper>
          {items.length ? (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>{t('date')}</TableCell>
                  <TableCell>{t('comment')}</TableCell>
                  <TableCell>{t('download')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((backup) => (
                  <TableRow key={backup.backup_id}>
                    <TableCell>{backup.backup_id}</TableCell>
                    <TableCell>{formatDateTime(backup.created_at)}</TableCell>
                    <TableCell>{backup.comment}</TableCell>
                    <TableCell>
                      <Button startIcon={<DownloadIcon />} onClick={() => void downloadBackup(backup)}>
                        {t('download')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Typography color="text.secondary" sx={{ p: 3 }}>
              {t('noBackupsFound')}
            </Typography>
          )}
        </Paper>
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
