import { FormControl, InputLabel, MenuItem, Select } from '@mui/material';
import { useTranslation } from 'react-i18next';

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <FormControl size="small" sx={{ minWidth: 118 }}>
      <InputLabel id="language-label">{t('language')}</InputLabel>
      <Select
        labelId="language-label"
        value={i18n.language}
        label={t('language')}
        onChange={(event) => {
          const language = event.target.value;
          localStorage.setItem('greenkeeper.lang', language);
          void i18n.changeLanguage(language);
        }}
      >
        <MenuItem value="uk">Українська</MenuItem>
        <MenuItem value="en">English</MenuItem>
      </Select>
    </FormControl>
  );
}
