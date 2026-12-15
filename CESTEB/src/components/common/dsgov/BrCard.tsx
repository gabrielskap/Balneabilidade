import React from "react";
import { BrCard as SerproBrCard } from "@govbr-ds/webcomponents-react";

export interface BrCardProps {
  id?: string;
  interactive?: boolean;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
  onClick?: () => void;
}

/**
 * BrCard - Componente de Cartão Oficial do DSGov
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/card?tab=visao-geral
 */
export const BrCard: React.FC<BrCardProps> = ({
  id,
  interactive = false,
  disabled = false,
  className = "",
  children,
  onClick,
}) => {
  return (
    <SerproBrCard
      customId={id}
      interactive={interactive}
      disabled={disabled}
      className={className}
      onClick={onClick}
    >
      <div className="p-4">{children}</div>
    </SerproBrCard>
  );
};

export default BrCard;
