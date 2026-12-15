import React from "react";
import { BrButton as SerproBrButton } from "@govbr-ds/webcomponents-react";

export interface BrButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "tertiary";
  density?: "small" | "medium" | "large";
  circle?: boolean;
  block?: boolean;
  loading?: boolean;
  icon?: string;
  iconPosition?: "left" | "right";
  children?: React.ReactNode;
}

/**
 * BrButton - Componente de Botão do Padrão Digital de Governo (DSGov)
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/button?tab=visao-geral
 */
export const BrButton: React.FC<BrButtonProps> = ({
  variant = "tertiary",
  density = "medium",
  circle = false,
  block = false,
  loading = false,
  icon,
  iconPosition = "left",
  className = "",
  disabled = false,
  children,
  onClick,
  type = "button",
  ...rest
}) => {
  const shape = circle ? "circle" : block ? "block" : undefined;

  return (
    <SerproBrButton
      emphasis={variant}
      density={density}
      shape={shape}
      loading={loading}
      disabled={disabled}
      type={type as any}
      className={className}
      onClick={onClick}
      onBrClick={onClick}
      {...(rest as any)}
    >
      {icon && iconPosition === "left" && (
        <i className={`${icon} ${children ? "mr-1.5" : ""}`} aria-hidden="true" />
      )}
      {children}
      {icon && iconPosition === "right" && (
        <i className={`${icon} ${children ? "ml-1.5" : ""}`} aria-hidden="true" />
      )}
    </SerproBrButton>
  );
};

export default BrButton;

