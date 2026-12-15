import React from "react";
import { BrSwitch as SerproBrSwitch } from "@govbr-ds/webcomponents-react";

export interface BrSwitchProps {
  id: string;
  label?: string;
  checked?: boolean;
  onChange?: (e: any) => void;
  enabledText?: string;
  disabledText?: string;
  density?: "small" | "medium";
  disabled?: boolean;
  wrapperClassName?: string;
  className?: string;
}

/**
 * BrSwitch - Componente de Interruptor Oficial do DSGov
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/switch?tab=visao-geral
 */
export const BrSwitch: React.FC<BrSwitchProps> = ({
  id,
  label = "",
  checked = false,
  onChange,
  enabledText = "Ativo",
  disabledText = "Inativo",
  density = "medium",
  disabled = false,
  wrapperClassName = "",
  className = "",
}) => {
  const handleChange = (e: any) => {
    if (onChange) {
      onChange(e);
    }
  };

  return (
    <div className={`dsgov-switch-container ${wrapperClassName}`}>
      <SerproBrSwitch
        customId={id}
        label={label}
        labelOn={enabledText}
        labelOff={disabledText}
        checked={checked}
        disabled={disabled}
        density={density}
        className={className}
        onChange={handleChange}
        onCheckedChange={handleChange}
      />
    </div>
  );
};

export default BrSwitch;

