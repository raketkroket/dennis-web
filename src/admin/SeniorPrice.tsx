import { useState } from 'react';
import { TextField } from './ui';

type Props = { label: string; suffix?: string; value: number | null } & (
  { price: true; onChange: (value: number | null) => void } | { price?: false; onChange: (value: number) => void }
);

export function NumberField(props: Props) {
  const { value, label, price, suffix } = props;
  const [typing, setTyping] = useState<string | null>(null);
  const text = typing ?? (value == null || !Number.isFinite(value) ? '' : String(value).replace('.', ','));
  function update(raw: string) {
    setTyping(raw);
    const trimmed = raw.trim();
    if (price && !trimmed) return props.onChange(null);
    const amount = price && /^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(trimmed) ? trimmed.replace(/\./g, '') : trimmed;
    props.onChange(/^\d+([.,]\d{0,2})?$/.test(amount) ? Number(amount.replace(',', '.')) : NaN);
  }
  return (
    <div
      onBlur={() => {
        if (!Number.isNaN(value)) setTyping(null);
      }}
    >
      <TextField
        label={label}
        value={text}
        onChange={update}
        inputMode="decimal"
        prefix={price ? '€' : undefined}
        suffix={suffix}
        placeholder={price ? 'Op aanvraag' : undefined}
        error={Number.isNaN(value) ? 'Vul een geldig getal in met maximaal twee decimalen.' : undefined}
      />
    </div>
  );
}
