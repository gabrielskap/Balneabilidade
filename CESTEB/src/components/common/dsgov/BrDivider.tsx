import React from "react";
import { BrDivider as SerproBrDivider } from "@govbr-ds/webcomponents-react";

export interface BrDividerProps {
  vertical?: boolean;
  dashed?: boolean;
  className?: string;
}

/**
 * BrDivider - Componente Divisor Oficial do DSGov
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/divider?tab=visao-geral
 */
export const BrDivider: React.FC<BrDividerProps> = ({
  vertical = false,
  dashed = false,
  className = "",
}) => {
  return (
    <SerproBrDivider
      orientation={vertical ? "vertical" : "horizontal"}
      borderStyle={dashed ? "dashed" : "solid"}
      className={className}
    />
  );
};

export default BrDivider;

