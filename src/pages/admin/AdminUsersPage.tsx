import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../../api/services';
import { AsyncState } from '../../components/AsyncState';
import { PageHeader } from '../../components/PageHeader';
import { StatusChip } from '../../components/StatusChip';
import { Role, User } from '../../types';
import { useLocale } from '../../hooks/useLocale';
import { LocalizedErrorValue } from '../../components/localizedErrorUtils';
import { useAuth } from '../../state/AuthContext';

export function AdminUsersPage() {
  const { t } = useTranslation();
  const auth = useAuth();
  const { formatDateTime } = useLocale();
  const [items, setItems] = useState<User[]>([]);
  const [role, setRole] = useState<Role | ''>('');
  const [isBlocked, setIsBlocked] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LocalizedErrorValue>(null);

  const load = useCallback(() =>
    adminApi
      .users({ role, isBlocked })
      .then(setItems)
      .catch((err) => setError({ type: 'api', error: err }))
      .finally(() => setLoading(false)), [isBlocked, role]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetFilters = () => {
    setRole('');
    setIsBlocked('');
  };

  return (
    <>
      <PageHeader title={t('users')} />
      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField select label={t('role')} value={role} onChange={(e) => setRole(e.target.value as Role | '')} sx={{ minWidth: 160 }}>
            <MenuItem value="">{t('allRoles')}</MenuItem>
            <MenuItem value="user">{t('roleUsers')}</MenuItem>
            <MenuItem value="admin">{t('roleAdmins')}</MenuItem>
          </TextField>
          <TextField select label={t('blocked')} value={isBlocked} onChange={(e) => setIsBlocked(e.target.value)} sx={{ minWidth: 180 }}>
            <MenuItem value="">{t('all')}</MenuItem>
            <MenuItem value="true">{t('blockedUsers')}</MenuItem>
            <MenuItem value="false">{t('activeUsers')}</MenuItem>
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
                  <TableCell>{t('email')}</TableCell>
                  <TableCell>{t('fullName')}</TableCell>
                  <TableCell>{t('role')}</TableCell>
                  <TableCell>{t('blocked')}</TableCell>
                  <TableCell>{t('date')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((user) => {
                const isSelf = user.user_id === auth.userId;

                return (
                  <TableRow key={user.user_id}>
                    <TableCell>{user.user_id}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.full_name}</TableCell>
                    <TableCell>
                      <TextField
                        select
                        size="small"
                        value={user.role}
                        disabled={isSelf}
                        onChange={async (e) => {
                          if (!window.confirm(t('confirmChangeUserRole'))) return;
                          try {
                            setError(null);
                            await adminApi.changeRole(user.user_id, e.target.value as Role);
                            await load();
                          } catch (err) {
                            setError({ type: 'api', error: err });
                          }
                        }}
                      >
                        <MenuItem value="user">{t('roleLabel.user')}</MenuItem>
                        <MenuItem value="admin">{t('roleLabel.admin')}</MenuItem>
                      </TextField>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Switch
                          checked={user.is_blocked}
                          disabled={isSelf}
                          onChange={async (e) => {
                            try {
                              setError(null);
                              await adminApi.blockUser(user.user_id, e.target.checked);
                              await load();
                            } catch (err) {
                              setError({ type: 'api', error: err });
                            }
                          }}
                        />
                        <StatusChip value={user.is_blocked} booleanVariant="blocked" />
                      </Stack>
                    </TableCell>
                    <TableCell>{formatDateTime(user.created_at)}</TableCell>
                  </TableRow>
                );
                })}
              </TableBody>
            </Table>
          ) : (
            <Typography color="text.secondary" sx={{ p: 3 }}>
              {t('noUsersFound')}
            </Typography>
          )}
        </Paper>
      </AsyncState>
    </>
  );
}
