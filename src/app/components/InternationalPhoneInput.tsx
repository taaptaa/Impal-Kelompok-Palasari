import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageProvider';
import { getPhoneCountries } from '../data/phone-countries';

function digitsOnly(value: string) {
  return value.replace(/\D/g, '');
}

function normalizeNationalDigits(country: { iso2: string }, value: string) {
  const nationalDigits = digitsOnly(value);
  return country.iso2 === 'ID' && nationalDigits.startsWith('0') ? nationalDigits.slice(1) : nationalDigits;
}

function toInternational(country: { iso2: string; callingDigits: string }, localNumber: string) {
  const nationalDigits = normalizeNationalDigits(country, localNumber);
  return nationalDigits ? `+${country.callingDigits}${nationalDigits}` : '';
}

export function InternationalPhoneInput({
  id, name, value, onChange, required = false, disabled = false, placeholder, describedBy, invalid = false,
}: {
  id: string;
  name?: string;
  value?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  describedBy?: string;
  invalid?: boolean;
}) {
  const { locale, tr } = useLanguage();
  const countries = useMemo(() => getPhoneCountries(locale), [locale]);
  const [countryIso, setCountryIso] = useState('ID');
  const [localNumber, setLocalNumber] = useState('');
  const currentCountry = countries.find(country => country.iso2 === countryIso) ?? countries.find(country => country.iso2 === 'ID')!;

  useEffect(() => {
    if (!value) {
      setLocalNumber('');
      return;
    }
    const digits = digitsOnly(value);
    const matches = value.trim().startsWith('+')
      ? countries.filter(country => digits.startsWith(country.callingDigits)).sort((a, b) => b.callingDigits.length - a.callingDigits.length)
      : [];
    const country = matches.find(match => match.iso2 === countryIso)
      ?? matches.find(match => match.iso2 === 'ID')
      ?? matches[0]
      ?? currentCountry;
    const nationalDigits = normalizeNationalDigits(country, matches.length ? digits.slice(country.callingDigits.length) : digits);
    setCountryIso(country.iso2);
    setLocalNumber(nationalDigits);
    const canonical = toInternational(country, nationalDigits);
    if (canonical && canonical !== value && value.trim() === value) onChange?.(canonical);
  }, [value, countries]);

  function updateCountry(nextIso: string) {
    const nextCountry = countries.find(country => country.iso2 === nextIso) ?? currentCountry;
    const nextNumber = normalizeNationalDigits(nextCountry, localNumber);
    setCountryIso(nextCountry.iso2);
    setLocalNumber(nextNumber);
    onChange?.(toInternational(nextCountry, nextNumber));
  }

  function updateLocalNumber(rawValue: string) {
    if (rawValue.trimStart().startsWith('+')) {
      const pastedDigits = digitsOnly(rawValue);
      const matches = countries.filter(country => pastedDigits.startsWith(country.callingDigits)).sort((a, b) => b.callingDigits.length - a.callingDigits.length);
      const country = matches.find(match => match.iso2 === 'ID') ?? matches[0];
      if (country) {
        const nationalDigits = normalizeNationalDigits(country, pastedDigits.slice(country.callingDigits.length));
        setCountryIso(country.iso2);
        setLocalNumber(nationalDigits);
        onChange?.(toInternational(country, nationalDigits));
        return;
      }
    }
    const nextNumber = normalizeNationalDigits(currentCountry, rawValue);
    setLocalNumber(nextNumber);
    onChange?.(toInternational(currentCountry, nextNumber));
  }

  return <div className="sl-phone-input">
    <select
      id={`${id}-country`}
      className="sl-phone-country"
      value={currentCountry.iso2}
      onChange={event => updateCountry(event.target.value)}
      disabled={disabled}
      aria-label={tr('Negara dan kode telepon', 'Country and calling code')}
      autoComplete="country-name"
    >
      {countries.map(country => <option key={country.iso2} value={country.iso2}>
        {country.callingCode} · {country.iso2} · {country.name}
      </option>)}
    </select>
    <input
      id={id}
      className="sl-phone-number"
      type="tel"
      inputMode="tel"
      autoComplete="tel-national"
      value={localNumber}
      onChange={event => updateLocalNumber(event.target.value)}
      required={required}
      disabled={disabled}
      maxLength={Math.max(1, 15 - currentCountry.callingDigits.length)}
      placeholder={placeholder}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
    />
    {name && <input type="hidden" name={name} value={toInternational(currentCountry, localNumber)} />}
  </div>;
}
