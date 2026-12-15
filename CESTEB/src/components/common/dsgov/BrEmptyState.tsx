import React from "react";
import BrButton from "./BrButton";

export interface BrEmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * BrEmptyState - Padrão de Estado Vazio Oficial do DSGov
 * Especificação: https://www.gov.br/ds/padroes/design/emptystates
 */
export const BrEmptyState: React.FC<BrEmptyStateProps> = ({
  icon = "fas fa-search",
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center p-10 text-center bg-gov-gray-2 border border-dashed border-gov-border ${className}`}
      role="status"
    >
      <div className="w-14 h-14 rounded-full bg-gov-gray-5 flex items-center justify-center text-gov-text-muted text-2xl mb-4 border border-gov-border">
        <i className={icon} aria-hidden="true" />
      </div>
      <h4 className="text-base font-heading font-semibold text-gov-background-dark mb-1 tracking-tight">
        {title}
      </h4>
      <p className="text-sm text-gov-text-muted max-w-md mb-5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <BrButton variant="primary" density="small" onClick={onAction}>
          {actionLabel}
        </BrButton>
      )}
    </div>
  );
};

export default BrEmptyState;
