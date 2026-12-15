import React from "react";
import { BrButton } from "./dsgov";
import { useBalneabilidade } from "../../context/BalneabilidadeContext";
import { formatSpecText } from "../../utils/specRefs";

export type GovMessageSeverity = "info" | "success" | "warning" | "danger";

export interface GovMessageProps {
  severity?: GovMessageSeverity;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  onClose?: () => void;
  className?: string;
  /** Quando true, exibe o aviso apenas quando o modo de referências/avisos técnicos estiver ativo */
  specNotice?: boolean;
}

const iconMap: Record<GovMessageSeverity, string> = {
  info: "fas fa-info-circle",
  success: "fas fa-check-circle",
  warning: "fas fa-exclamation-triangle",
  danger: "fas fa-times-circle",
};

/**
 * GovMessage - Componente de Mensagem / Alerta do Padrão Digital de Governo (DSGov)
 * Utiliza o Web Component oficial SERPRO (@govbr-ds/webcomponents-react)
 * Especificação: https://gov.br/ds/components/message?tab=visao-geral
 */
export const GovMessage: React.FC<GovMessageProps> = ({
  severity = "info",
  title,
  children,
  action,
  onClose,
  className = "",
  specNotice = false,
}) => {
  const { showSpecRefs } = useBalneabilidade();

  if (specNotice && !showSpecRefs) {
    return null;
  }

  const resolvedTitle = title ? formatSpecText(title, showSpecRefs) : undefined;
  const resolvedChildren =
    typeof children === "string" ? formatSpecText(children, showSpecRefs) : children;

  const iconClass = iconMap[severity];

  return (
    <div className={`br-message ${severity} ${className}`} role="alert">
      <div className="icon">
        <i className={`${iconClass} fa-lg`} aria-hidden="true" />
      </div>
      <div className="content">
        {resolvedTitle && <span className="message-title">{resolvedTitle} </span>}
        <span className="message-body">{resolvedChildren}</span>
        {action && <div className="mt-2">{action}</div>}
      </div>
      {onClose && (
        <div className="close">
          <BrButton
            circle
            density="small"
            variant="tertiary"
            onClick={onClose}
            aria-label="Fechar a mensagem de alerta"
            icon="fas fa-times"
          />
        </div>
      )}
    </div>
  );
};

export default GovMessage;

