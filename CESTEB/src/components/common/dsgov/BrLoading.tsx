import React from "react";
import { BrLoading as SerproBrLoading } from "@govbr-ds/webcomponents-react";

export interface BrLoadingProps {
  label?: string;
  mode?: "spinner" | "progress";
  density?: "small" | "medium" | "large";
  value?: number;
  className?: string;
}

/**
 * BrLoading - Componente de Carregamento Oficial do DSGov
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/loading?tab=visao-geral
 */
export const BrLoading: React.FC<BrLoadingProps> = ({
  label,
  mode = "spinner",
  density = "medium",
  value = 0,
  className = "",
}) => {
  return (
    <SerproBrLoading
      label={label}
      mode={mode}
      density={density}
      value={value}
      className={className}
    />
  );
};

export default BrLoading;
