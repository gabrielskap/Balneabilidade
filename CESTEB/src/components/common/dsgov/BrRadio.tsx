import React from "react";
import { BrRadio as SerproBrRadio } from "@govbr-ds/webcomponents-react";

export interface BrRadioProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  id: string;
  name: string;
  label: React.ReactNode;
  inline?: boolean;
  invalid?: boolean;
  wrapperClassName?: string;
}

/**
 * BrRadio - Componente Radio Button Oficial do DSGov
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/radio?tab=visao-geral
 */
export const BrRadio: React.FC<BrRadioProps> = ({
  id,
  name,
  label,
  inline = false,
  invalid = false,
  checked,
  onChange,
  disabled = false,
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

  const labelText = typeof label === "string" ? label : "";

  return (
    <div
      className={`dsgov-radio-container ${inline ? "inline-flex" : "flex"} items-center ${wrapperClassName}`}
    >
      <SerproBrRadio
        customId={id}
        name={name}
        label={labelText}
        checked={!!checked}
        disabled={disabled}
        value={value != null ? String(value) : ""}
        state={invalid ? "invalid" : undefined}
        className={className}
        onBrChange={handleChange}
        onBrInput={handleChange}
        onChange={handleChange}
        {...(rest as any)}
      >
        {typeof label !== "string" && label}
      </SerproBrRadio>
    </div>
  );
};

export default BrRadio;

