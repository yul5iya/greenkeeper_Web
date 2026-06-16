import { TFunction } from 'i18next';
import { getApiErrorMessage } from '../api/errors';

export type LocalizedErrorValue =
  | { type: 'api'; error: unknown }
  | { type: 'key'; key: string }
  | null;

export const getLocalizedErrorText = (error: LocalizedErrorValue, t: TFunction) => {
  if (!error) return '';
  if (error.type === 'key') return t(error.key);
  return getApiErrorMessage(error.error, t);
};
