import React, { useId } from "react";

export interface BrSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface BrSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  id?: string;
  label?: string;
  options: BrSelectOption[];
  helpText?: string;
  status?: "success" | "danger" | "warning" | "info";
  placeholder?: string;
  density?: "small" | "medium" | "large";
  wrapperClassName?: string;
}

/**
 * BrSelect - Componente de Seleção do Padrão Digital de Governo (DSGov)
 * Renderizado em Light DOM com texto visível sincronizado para compatibilidade com CopyToFigma.
 */
export const BrSelect: React.FC<BrSelectProps> = ({
  id: propId,
  label,
  options,
  helpText,
  status,
  placeholder = "Selecione uma opção",
  density = "medium",
  wrapperClassName = "",
  className = "",
  value,
  onChange,
  disabled = false,
  ...rest
}) => {
  const autoId = useId();
  const id = propId || autoId;

  const currentVal = value != null ? String(value) : "";
  const selectedOption = options.find((opt) => opt.value === currentVal);
  const displayText = selectedOption ? selectedOption.label : placeholder;

  const heightClass =
    density === "small" ? "h-8 text-xs" : density === "large" ? "h-12 text-base" : "h-10 text-sm";

  const borderClass =
    status === "danger"
      ? "border-[#e52207]"
      : status === "success"
        ? "border-[#168821]"
        : status === "warning"
          ? "border-[#ffcd07]"
          : "border-[#888888]";

  return (
    <div className={`dsgov-select-container flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-semibold text-[#333333] leading-tight"
        >
          {label}
        </label>
      )}
      <div
        className={`relative flex items-center justify-between w-full rounded-[4px] border bg-white px-3 transition-colors focus-within:border-[#1351b4] focus-within:ring-2 focus-within:ring-[#1351b4]/25 ${heightClass} ${borderClass} ${
          disabled ? "bg-[#ededed] text-[#555555] cursor-not-allowed" : "cursor-pointer"
        } ${className}`}
      >
        <span
          className={`truncate pr-6 ${
            selectedOption ? "text-[#333333] font-normal" : "text-[#757575]"
          }`}
        >
          {displayText}
        </span>
        <i
          className="fas fa-chevron-down text-xs text-[#1351b4] pointer-events-none flex-shrink-0"
          aria-hidden="true"
        />
        <select
          id={id}
          value={currentVal}
          onChange={onChange}
          disabled={disabled}
          aria-label={label || placeholder}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          {...rest}
        >
          {!selectedOption && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      {helpText && (
        <p
          className={`feedback text-xs mt-0.5 ${
            status === "danger"
              ? "text-[#8b0a03] font-medium flex items-center gap-1"
              : status === "warning"
                ? "text-[#5c4809] font-medium"
                : "text-gov-text-muted"
          }`}
        >
          {status === "danger" && <i className="fas fa-exclamation-circle" aria-hidden="true" />}
          {helpText}
        </p>
      )}
    </div>
  );
};

export default BrSelect;
