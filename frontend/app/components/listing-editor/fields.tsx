import type { ReactNode } from "react";
import { createContext, useContext } from "react";

export const ErrorField = createContext<string | undefined>(undefined);
function useFieldProps(name: string) {
  const invalid = useContext(ErrorField) === name;
  return {
    "aria-invalid": invalid || undefined,
    "aria-describedby": invalid ? "draft-error" : undefined,
  };
}

type Shared = { name: string; label: string; required?: boolean };
type FieldProps = Shared & {
  value?: string | number;
  type?: "text" | "number" | "time";
  min?: number;
  max?: number;
  maxLength?: number;
  money?: boolean;
  hint?: string;
};

export function Field({
  name,
  label,
  value = "",
  type = "text",
  required = true,
  min,
  max,
  maxLength = 1000,
  money,
  hint,
}: FieldProps) {
  const field = useFieldProps(name);
  const control = (
    <input
      {...field}
      name={name}
      defaultValue={value}
      type={type}
      required={required}
      min={min}
      max={max}
      maxLength={type === "text" ? maxLength : undefined}
      inputMode={money ? "decimal" : undefined}
    />
  );
  return (
    <label className="field">
      {label}
      {money ? (
        <span className="draft-amount">
          <span aria-hidden="true">PKR</span>
          {control}
        </span>
      ) : (
        control
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Area({
  name,
  label,
  value = "",
  required = true,
  rows = 3,
  maxLength = 1000,
  hint,
}: Shared & {
  value?: string;
  rows?: number;
  maxLength?: number;
  hint?: string;
}) {
  return (
    <label className="field">
      {label}
      <textarea
        {...useFieldProps(name)}
        name={name}
        defaultValue={value}
        required={required}
        rows={rows}
        maxLength={maxLength}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Select({
  name,
  label,
  value,
  options,
}: Shared & { value?: string; options: string[] }) {
  return (
    <label className="field">
      {label}
      <select
        {...useFieldProps(name)}
        name={name}
        defaultValue={value ?? options[0]}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o[0].toUpperCase() + o.slice(1).replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FieldPair({ children }: { children: ReactNode }) {
  return <div className="draft-pair">{children}</div>;
}
export function DraftSection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      tabIndex={-1}
      className="draft-section account-card"
      aria-labelledby={id + "-title"}
    >
      <div className="draft-section-title">
        <span aria-hidden="true">{String(number).padStart(2, "0")}</span>
        <h2 id={id + "-title"}>{title}</h2>
      </div>
      {children}
    </section>
  );
}
