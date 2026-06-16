import { SensorType, Unit } from './types';

export const sensorTypes: SensorType[] = [
  'AIR_TEMPERATURE',
  'AIR_HUMIDITY',
  'SOIL_MOISTURE',
  'LIGHT',
  'SOIL_TEMPERATURE',
  'CO2',
];

export const unitsBySensorType: Record<SensorType, Unit[]> = {
  AIR_TEMPERATURE: ['C', 'F'],
  SOIL_TEMPERATURE: ['C', 'F'],
  AIR_HUMIDITY: ['%'],
  SOIL_MOISTURE: ['%'],
  LIGHT: ['lux', 'fc'],
  CO2: ['ppm'],
};

export const alertStatuses = ['NEW', 'READ'] as const;
export const greenhouseStatuses = ['NO_DATA', 'OK', 'ALERT'] as const;

export const sensorTypeLabels: Record<SensorType, string> = {
  AIR_TEMPERATURE: 'AIR_TEMPERATURE',
  AIR_HUMIDITY: 'AIR_HUMIDITY',
  SOIL_MOISTURE: 'SOIL_MOISTURE',
  LIGHT: 'LIGHT',
  SOIL_TEMPERATURE: 'SOIL_TEMPERATURE',
  CO2: 'CO₂',
};
