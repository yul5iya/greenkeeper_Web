import { useTranslation } from 'react-i18next';

export const useLocale = () => {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'uk' ? 'uk-UA' : 'en-US';
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const collator = new Intl.Collator(locale, { sensitivity: 'base' });

  return {
    locale,
    dir: i18n.dir(),
    formatDateTime: (value?: string | null) => (value ? dateTime.format(new Date(value)) : ''),
    collator,
  };
};
