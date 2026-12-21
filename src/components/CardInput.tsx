import type { ChangeEventHandler, FocusEventHandler, ReactNode } from "react";

interface Props {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  inputMode?: "text" | "numeric" | "decimal";
  autoComplete?: string;
  maxLength?: number;
  disabled?: boolean;
  /** Content rendered inside the input on the right, e.g. a card badge. */
  adornment?: ReactNode;
  /** Content rendered left of the input, e.g. a currency selector. */
  prefix?: ReactNode;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onBlur: FocusEventHandler<HTMLInputElement>;
}

/** Labelled input with an error message linked through aria-describedby. */
export function CardInput({
  id,
  label,
  value,
  error,
  hint,
  placeholder,
  inputMode = "text",
  autoComplete,
  maxLength,
  disabled,
  adornment,
  prefix,
  onChange,
  onBlur,
}: Props) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`field${error ? " field-invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="input-row">
        {prefix}
        <div className="input-wrap">
          <input
            id={id}
            name={id}
            type="text"
            value={value}
            inputMode={inputMode}
            autoComplete={autoComplete}
            placeholder={placeholder}
            maxLength={maxLength}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            onChange={onChange}
            onBlur={onBlur}
          />
          {adornment ? <span className="adornment">{adornment}</span> : null}
        </div>
      </div>
      {hint && !error ? (
        <p id={hintId} className="hint">
          {hint}
        </p>
      ) : null}
      <p id={errorId} className="error" role={error ? "alert" : undefined}>
        {error ?? ""}
      </p>
    </div>
  );
}
