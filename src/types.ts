export type Role = 'user' | 'admin';
export type AlertStatus = 'NEW' | 'READ';
export type GreenhouseStatus = 'NO_DATA' | 'OK' | 'ALERT';
export type SensorType =
  | 'AIR_TEMPERATURE'
  | 'AIR_HUMIDITY'
  | 'SOIL_MOISTURE'
  | 'LIGHT'
  | 'SOIL_TEMPERATURE'
  | 'CO2';

export type Unit = 'C' | 'F' | '%' | 'lux' | 'fc' | 'ppm';

export interface User {
  user_id: number;
  email: string;
  full_name: string;
  role: Role;
  is_blocked: boolean;
  language?: string;
  time_zone?: string;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user?: User;
}

export interface JwtPayload {
  userId: number;
  role: Role;
  exp?: number;
}

export interface Greenhouse {
  greenhouse_id: number;
  user_id: number;
  name: string;
  description?: string;
  created_at: string;
  status?: GreenhouseStatus;
}

export interface GreenhouseState {
  status: GreenhouseStatus;
  alertsCount?: number;
  sensorsCount?: number;
  lastMeasurementAt?: string;
  [key: string]: unknown;
}

export interface Device {
  device_id: number;
  greenhouse_id: number;
  device_identifier: string;
  access_token?: string;
  is_active: boolean;
  created_at: string;
}

export interface Sensor {
  sensor_id: number;
  device_id: number;
  type: SensorType;
  unit: Unit;
  name: string;
  threshold_min: number | null;
  threshold_max: number | null;
  is_active: boolean;
}

export interface Measurement {
  measurement_id: number;
  sensor_id: number;
  value: number;
  measured_at: string;
}

export interface SensorStats {
  min?: number;
  max?: number;
  avg?: number;
  count?: number;
  from?: string;
  to?: string;
  [key: string]: unknown;
}

export interface Alert {
  alert_id: number;
  sensor_id: number;
  greenhouse_id: number;
  user_id: number;
  value: number;
  threshold_min: number | null;
  threshold_max: number | null;
  status: AlertStatus;
  created_at: string;
}

export interface Dashboard {
  greenhouses?: number;
  devices?: number;
  sensors?: number;
  alerts?: number;
  recentAlerts?: Alert[];
  [key: string]: unknown;
}

export interface SystemLog {
  systemlog_id: number;
  user_id: number | null;
  timestamp: string;
  level: string;
  action: string;
  details?: string;
}

export interface Backup {
  backup_id: number;
  user_id: number;
  created_at: string;
  comment?: string;
  file_path?: string;
}
