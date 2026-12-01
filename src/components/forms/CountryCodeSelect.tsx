'use client'

import { useState } from 'react'

import {
  COUNTRY_DIAL_CODES,
  DEFAULT_COUNTRY_ISO,
  flagEmoji,
} from '@/data/countryCodes'

type CountryCodeSelectProps = {
  /** Dial code, e.g. "+91". */
  value: string
  onChange: (_dialCode: string) => void
  className?: string
  disabled?: boolean
  id?: string
}

/**
 * Country calling-code picker. Keeps track of the chosen country (several countries
 * share a code, e.g. +1) while reporting only the dial code. The closed select shows
 * just "🇮🇳 +91" so it fits beside the number; the list shows full country names, and
 * typing a country name jumps to it.
 */
export function CountryCodeSelect({
  value,
  onChange,
  className = '',
  disabled,
  id,
}: CountryCodeSelectProps) {
  const [iso, setIso] = useState(
    () =>
      COUNTRY_DIAL_CODES.find((country) => country.dial === value)?.iso ?? DEFAULT_COUNTRY_ISO,
  )
  const selected =
    COUNTRY_DIAL_CODES.find((country) => country.iso === iso && country.dial === value) ??
    COUNTRY_DIAL_CODES.find((country) => country.dial === value)

  return (
    <div className={`relative shrink-0 ${className}`}>
      {/* Compact face shown on top of the native select (which stays fully accessible). */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 text-sm text-slate-900"
      >
        <span>{selected ? flagEmoji(selected.iso) : '🌐'}</span>
        <span className="tabular-nums">{value || '+'}</span>
        <span className="ml-auto text-slate-400">▾</span>
      </span>
      <select
        id={id}
        aria-label="Country calling code"
        autoComplete="tel-country-code"
        disabled={disabled}
        className="h-full w-full cursor-pointer appearance-none rounded-xl opacity-0"
        value={selected?.iso ?? ''}
        onChange={(event) => {
          const country = COUNTRY_DIAL_CODES.find((item) => item.iso === event.target.value)
          if (!country) return
          setIso(country.iso)
          onChange(country.dial)
        }}
      >
        {COUNTRY_DIAL_CODES.map((country) => (
          <option key={country.iso} value={country.iso}>
            {flagEmoji(country.iso)} {country.name} ({country.dial})
          </option>
        ))}
      </select>
    </div>
  )
}
