import React from "react";
import { BrCheckbox as SerproBrCheckbox } from "@govbr-ds/webcomponents-react";

export interface BrCheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  id: string;
  label: React.ReactNode;
  inline?: boolean;
  invalid?: boolean;
  wrapperClassName?: string;
}

/**
 * BrCheckbox - Componente Checkbox Oficial do DSGov
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/checkbox?tab=visao-geral
 */
export const BrCheckbox: React.FC<BrCheckboxProps> = ({
  id,
  label,
  inline = false,
  invalid = false,
  checked,
  onChange,
  disabled = false,
  name,
  value,
  wrapperClassName = "",
  className = "",
  ...rest
}) => {
  const handleChange = (e: any) => {
    if (onChange) {
      onChange(e);
    }
  };

  // Se label for string simples, passa diretamente; se for ReactNode, usa slot ou label nativo
  const labelText = typeof label === "string" ? label : "";

  return (
    <div
      className={`dsgov-checkbox-container ${inline ? "inline-flex" : "flex"} items-center ${wrapperClassName}`}
    >
      <SerproBrCheckbox
        customId={id}
        label={labelText}
        checked={!!checked}
        disabled={disabled}
        name={name || id}
        value={value != null ? String(value) : ""}
        state={invalid ? "invalid" : undefined}
        className={className}
        onBrChange={handleChange}
        onBrInput={handleChange}
        onChange={handleChange}
        {...(rest as any)}
      >
        {typeof label !== "string" && label}
      </SerproBrCheckbox>
    </div>
  );
};

export default BrCheckbox;

