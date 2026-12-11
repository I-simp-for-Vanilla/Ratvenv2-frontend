import { useId } from 'react';

/** options : [{ value, label }] */
export default function RadioGroup({ value, options, onChange, label }) {
    const name = useId();
    return (
        <div role="radiogroup" aria-label={label} className="radio-list">
            {options.map((o) => (
                <label key={o.value} className={`radio${value === o.value ? ' on' : ''}`}>
                    <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
                    <span>{o.label}</span>
                </label>
            ))}
        </div>
    );
}
