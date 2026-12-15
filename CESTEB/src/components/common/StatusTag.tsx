import React from "react";

export type BalneabilidadeStatus =
  | "propria"
  | "atencao"
  | "impropria"
  | "success"
  | "warning"
  | "danger";

export type StatusTagVariant = "subtle" | "solid" | "outline";
export type StatusTagSize = "sm" | "md" | "lg";

export interface StatusTagProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * Estado de classificação do ponto ou registro
   * Própria (sucesso), Atenção (alerta) ou Imprópria (perigo)
   */
  status: BalneabilidadeStatus;
  /**
   * Texto customizado (caso queira sobrescrever o rótulo padrão)
   */
  label?: string;
  /**
   * Variante visual:
   * - 'subtle': Fundo suave atenuado com texto escuro de alto contraste (Padrão DSGov WCAG AAA)
   * - 'solid': Cor de preenchimento cheia
   * - 'outline': Borda destacada com fundo branco
   */
  variant?: StatusTagVariant;
  /**
   * Tamanho / densidade da tag
   */
  size?: StatusTagSize;
  /**
   * Exibir ou ocultar o ícone semântico obrigatório
   */
  showIcon?: boolean;
}

const statusConfig: Record<
  string,
  {
    label: string;
    icon: string;
    subtle: string;
    solid: string;
    outline: string;
    iconColor: string;
  }
> = {
  propria: {
    label: "Própria",
    icon: "fas fa-check-circle",
    subtle:
      "bg-gov-status-propria-bg text-gov-status-propria-text border border-gov-status-propria/30",
    solid: "bg-gov-status-propria text-gov-pure-0 border border-gov-status-propria",
    outline:
      "bg-gov-pure-0 text-gov-status-propria-text border border-gov-status-propria",
    iconColor: "text-gov-status-propria",
  },
  atencao: {
    label: "Atenção",
    icon: "fas fa-exclamation-triangle",
    subtle:
      "bg-gov-status-atencao-bg text-gov-status-atencao-text border border-gov-status-atencao/40",
    solid: "bg-gov-status-atencao text-gov-text border border-gov-status-atencao",
    outline:
      "bg-gov-pure-0 text-gov-status-atencao-text border border-gov-status-atencao",
    iconColor: "text-gov-status-atencao-text",
  },
  impropria: {
    label: "Imprópria",
    icon: "fas fa-times-circle",
    subtle:
      "bg-gov-status-impropria-bg text-gov-status-impropria-text border border-gov-status-impropria/30",
    solid:
      "bg-gov-status-impropria text-gov-pure-0 border border-gov-status-impropria",
    outline:
      "bg-gov-pure-0 text-gov-status-impropria-text border border-gov-status-impropria",
    iconColor: "text-gov-status-impropria",
  },
};

// Aliases para suportar convenção genérica de feedback
statusConfig.success = statusConfig.propria;
statusConfig.warning = statusConfig.atencao;
statusConfig.danger = statusConfig.impropria;

const sizeClasses: Record<StatusTagSize, { container: string; icon: string }> = {
  sm: {
    container: "text-gov-sm px-2 py-0.5 gap-1 min-h-[22px]",
    icon: "text-[11px]",
  },
  md: {
    container: "text-gov-base px-2.5 py-1 gap-1.5 min-h-[28px]",
    icon: "text-[13px]",
  },
  lg: {
    container: "text-gov-lg px-3 py-1.5 gap-2 min-h-[34px]",
    icon: "text-[15px]",
  },
};

/**
 * StatusTag - Componente de Tag/Badge Retangular no padrão DSGov
 *
 * Características:
 * - Geometria retangular com cantos suaves (`rounded-gov-sm` / 4px), conforme DSGov core
 * - Ícone semântico de feedback
 * - Relação de contraste mínima > 7:1 em modo subtle (WCAG 2.1 Nível AAA)
 * - Foco visível acessível
 */
export const StatusTag: React.FC<StatusTagProps> = ({
  status,
  label,
  variant = "subtle",
  size = "md",
  showIcon = true,
  className = "",
  ...props
}) => {
  const config = statusConfig[status] || statusConfig.propria;
  const currentSize = sizeClasses[size];
  const displayLabel = label || config.label;
  const variantClass = config[variant];

  return (
    <span
      role="status"
      aria-label={`Status de balneabilidade: ${displayLabel}`}
      className={`br-tag inline-flex items-center justify-center font-medium rounded-gov-sm transition-colors focus-visible:outline-dashed focus-visible:outline-2 focus-visible:outline-gov-focus ${currentSize.container} ${variantClass} ${className}`}
      {...props}
    >
      {showIcon && (
        <i
          className={`${config.icon} ${currentSize.icon} ${
            variant === "solid" ? "text-current" : config.iconColor
          }`}
          aria-hidden="true"
        />
      )}
      <span className="leading-none tracking-normal font-sans font-semibold">
        {displayLabel}
      </span>
    </span>
  );
};

export default StatusTag;
