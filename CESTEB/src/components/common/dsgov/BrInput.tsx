import React, { useEffect, useId, useRef } from "react";

export interface BrInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  id?: string;
  label?: string;
  helpText?: string;
  status?: "success" | "danger" | "warning" | "info";
  density?: "small" | "medium" | "large";
  icon?: string;
  onClear?: () => void;
  wrapperClassName?: string;
}

/**
 * BrInput - Componente de Entrada de Texto do Padrão Digital de Governo (DSGov)
 * Renderizado em Light DOM para compatibilidade total com leitores, impressão e CopyToFigma.
 */
export const BrInput: React.FC<BrInputProps> = ({
  id: propId,
  label,
  helpText,
  status,
  density = "medium",
  icon,
  onClear,
  value,
  defaultValue,
  onChange,
  wrapperClassName = "",
  className = "",
  disabled = false,
  placeholder,
  type = "text",
  ...rest
}) => {
  const autoId = useId();
  const id = propId || autoId;
  const inputRef = useRef<HTMLInputElement>(null);

  const stringValue =
    value !== undefined && value !== null
      ? String(value)
      : defaultValue !== undefined && defaultValue !== null
        ? String(defaultValue)
        : "";

  // Mantém o atributo HTML `value` sincronizado no DOM para ferramentas como CopyToFigma
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.setAttribute("value", stringValue);
    }
  }, [stringValue]);

  const heightClass =
    density === "small" ? "h-8 text-xs" : density === "large" ? "h-12 text-base" : "h-10 text-sm";

  const borderClass =
    status === "danger"
      ? "border-[#e52207] focus:border-[#e52207]"
      : status === "success"
        ? "border-[#168821] focus:border-[#168821]"
        : status === "warning"
          ? "border-[#ffcd07] focus:border-[#ffcd07]"
          : "border-[#888888] focus:border-[#1351b4]";

  return (
    <div className={`dsgov-input-container flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-semibold text-[#333333] leading-tight"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <i
            className={`${icon} absolute left-3 text-[#555555] text-sm pointer-events-none`}
            aria-hidden="true"
          />
        )}
        <input
          ref={inputRef}
          id={id}
          type={type}
          value={value}
          defaultValue={value === undefined ? defaultValue : undefined}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          className={`w-full rounded-[4px] border bg-white text-[#333333] placeholder-[#757575] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1351b4]/25 ${heightClass} ${borderClass} ${
            icon ? "pl-9" : "px-3"
          } ${onClear && stringValue ? "pr-9" : "pr-3"} ${
            disabled ? "bg-[#ededed] text-[#555555] cursor-not-allowed" : ""
          } ${className}`}
          {...rest}
        />
        {onClear && stringValue && !disabled && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Limpar campo"
            className="absolute right-2.5 text-[#555555] hover:text-[#333333] p-1"
          >
            <i className="fas fa-times text-xs" aria-hidden="true" />
          </button>
        )}
      </div>
      {helpText && (
        <p
          className={`feedback text-xs ${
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

export default BrInput;
