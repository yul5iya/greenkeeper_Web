import { AxiosError } from 'axios';
import { TFunction } from 'i18next';

type ErrorBody = {
  message?: string | string[];
  error?: string;
};

const errorMessageKeys: Record<string, string> = {
  'invalid email or password': 'errorUnauthorized',
  'invalid credentials': 'errorUnauthorized',
  unauthorized: 'errorUnauthorized',
  'user is blocked': 'errorForbidden',
  forbidden: 'errorForbidden',
  'not found': 'errorNotFound',
  'email, password, fullname are required': 'errorRegistrationFieldsRequired',
};

const getTranslatedBackendMessage = (message: string, t: TFunction) => {
  const normalized = message.trim().toLowerCase();
  const key = errorMessageKeys[normalized];
  return key ? t(key) : message;
};

export const getApiErrorMessage = (error: unknown, t: TFunction) => {
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const data = error.response?.data as ErrorBody | undefined;
    const backendMessage = Array.isArray(data?.message) ? data?.message.join(', ') : data?.message ?? data?.error;

    if (backendMessage) return getTranslatedBackendMessage(backendMessage, t);
    if (status === 400) return t('errorBadRequest');
    if (status === 401) return t('errorUnauthorized');
    if (status === 403) return t('errorForbidden');
    if (status === 404) return t('errorNotFound');
    if (status && status >= 500) return t('errorServer');
  }

  return error instanceof Error ? error.message : t('errorUnknown');
};
