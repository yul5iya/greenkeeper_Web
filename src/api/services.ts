import { api } from './client';
import {
  Alert,
  AlertStatus,
  AuthResponse,
  Backup,
  Dashboard,
  Device,
  Greenhouse,
  GreenhouseState,
  Measurement,
  Role,
  Sensor,
  SensorStats,
  SensorType,
  SystemLog,
  Unit,
  User,
} from '../types';

export const unwrap = <T>(data: T | { data: T } | { items: T }): T => {
  if (data && typeof data === 'object' && 'data' in data) return data.data as T;
  if (data && typeof data === 'object' && 'items' in data) return data.items as T;
  return data as T;
};

const compactParams = <T extends Record<string, unknown>>(params: T) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null));

export const authApi = {
  register: async (payload: { email: string; password: string; fullName: string }) =>
    unwrap<AuthResponse>((await api.post('/auth/register', payload)).data),
  login: async (payload: { email: string; password: string }) =>
    unwrap<AuthResponse>((await api.post('/auth/login', payload)).data),
};

export const userApi = {
  dashboard: async () => unwrap<Dashboard>((await api.get('/dashboard')).data),
  greenhouses: async () => unwrap<Greenhouse[]>((await api.get('/greenhouses')).data),
  createGreenhouse: async (payload: { name: string; description?: string }) =>
    unwrap<Greenhouse>((await api.post('/greenhouses', payload)).data),
  greenhouse: async (id: number) => unwrap<Greenhouse>((await api.get(`/greenhouses/${id}`)).data),
  deleteGreenhouse: async (id: number) => unwrap<void>((await api.delete(`/greenhouses/${id}`)).data),
  greenhouseState: async (id: number) =>
    unwrap<GreenhouseState>((await api.get(`/greenhouses/${id}/state`)).data),
  devices: async (greenhouseId: number) =>
    unwrap<Device[]>((await api.get(`/devices/by-greenhouse/${greenhouseId}`)).data),
  createDevice: async (payload: { greenhouseId: number; deviceIdentifier: string; accessToken: string }) =>
    unwrap<Device>((await api.post('/devices', payload)).data),
  deleteDevice: async (id: number) => unwrap<void>((await api.delete(`/devices/${id}`)).data),
  sensors: async (deviceId: number) =>
    unwrap<Sensor[]>((await api.get(`/sensors/by-device/${deviceId}`)).data),
  createSensor: async (payload: {
    deviceId: number;
    type: SensorType;
    unit: Unit;
    name: string;
    thresholdMin: number;
    thresholdMax: number;
  }) => unwrap<Sensor>((await api.post('/sensors', payload)).data),
  updateThresholds: async (id: number, payload: { thresholdMin: number; thresholdMax: number }) =>
    unwrap<Sensor>((await api.patch(`/sensors/${id}/thresholds`, payload)).data),
  deleteSensor: async (id: number) => unwrap<void>((await api.delete(`/sensors/${id}`)).data),
  measurements: async (id: number, params: { from?: string; to?: string }) =>
    unwrap<Measurement[]>((await api.get(`/sensors/${id}/measurements`, { params: compactParams(params) })).data),
  stats: async (id: number, params: { from?: string; to?: string }) =>
    unwrap<SensorStats>((await api.get(`/sensors/${id}/stats`, { params: compactParams(params) })).data),
  alerts: async (params: { status?: AlertStatus | ''; greenhouseId?: string }) =>
    unwrap<Alert[]>((await api.get('/alerts', { params: compactParams(params) })).data),
  markAlertRead: async (id: number) => unwrap<Alert>((await api.patch(`/alerts/${id}/read`)).data),
};

export const adminApi = {
  users: async (params: { role?: Role | ''; isBlocked?: string }) =>
    unwrap<User[]>((await api.get('/admin/users', { params: compactParams(params) })).data),
  changeRole: async (id: number, role: Role) =>
    unwrap<User>((await api.patch(`/admin/users/${id}/role`, { role })).data),
  blockUser: async (id: number, isBlocked: boolean) =>
    unwrap<User>((await api.patch(`/admin/users/${id}/block`, { isBlocked })).data),
  logs: async (params: { level?: string; from?: string; to?: string; limit?: number }) =>
    unwrap<SystemLog[]>((await api.get('/admin/logs', { params: compactParams(params) })).data),
  backups: async (params: { limit?: number }) =>
    unwrap<Backup[]>((await api.get('/admin/backups', { params: compactParams(params) })).data),
  createBackup: async (comment?: string) =>
    unwrap<Backup>((await api.post('/admin/backups', { comment })).data),
  downloadBackup: async (id: number) => (await api.get<Blob>(`/admin/backups/${id}/download`, { responseType: 'blob' })).data,
  downloadBackupUrl: (id: number) => `${api.defaults.baseURL}/admin/backups/${id}/download`,
};
