import React from "react";

export interface BrStepItem {
  number: number;
  title: string;
  description?: string;
  status?: "completed" | "in_progress" | "waiting" | "active" | "disabled";
  icon?: string;
  disabled?: boolean;
}

export interface BrStepProps {
  steps: BrStepItem[];
  activeStep?: number;
  labelPosition?: "bottom" | "top" | "left" | "right";
  isVertical?: boolean;
  scroll?: boolean;
  className?: string;
  onStepClick?: (step: BrStepItem) => void;
}

/**
 * BrStep - Componente Step Oficial do DSGov
 * Especificação: https://www.gov.br/ds/components/step?tab=visao-geral
 */
export const BrStep: React.FC<BrStepProps> = ({
  steps,
  activeStep,
  labelPosition = "bottom",
  isVertical = false,
  scroll = false,
  className = "",
  onStepClick,
}) => {
  return (
    <div
      className={`br-step ${isVertical ? "vertical" : ""} ${className}`}
      data-label={labelPosition}
      data-scroll={scroll ? "" : undefined}
      role="region"
      aria-label="Etapas do processo"
    >
      <div className="step-progress">
        {steps.map((item) => {
          const isCompleted =
            item.status === "completed" ||
            (activeStep !== undefined && item.number < activeStep);
          const isActive =
            item.status === "in_progress" ||
            item.status === "active" ||
            (activeStep !== undefined && item.number === activeStep);
          const isDisabled =
            item.disabled ||
            item.status === "waiting" ||
            item.status === "disabled" ||
            (activeStep !== undefined && item.number > activeStep);

          const alertAttr = isCompleted ? "success" : undefined;

          return (
            <button
              key={item.number}
              type="button"
              className={`step-progress-btn ${isActive ? "active" : ""}`}
              step-num={isCompleted ? "" : item.number}
              data-alert={alertAttr}
              disabled={isDisabled && !onStepClick}
              onClick={() => onStepClick && onStepClick(item)}
              aria-current={isActive ? "step" : undefined}
              title={`${item.title} - ${item.description || (isCompleted ? "Concluído" : isActive ? "Em andamento" : "Aguardando")}`}
            >
              {isCompleted ? (
                <span className="step-icon text-cetesb font-bold text-sm">
                  <i className="fas fa-check" aria-hidden="true" />
                </span>
              ) : item.icon ? (
                <span className="step-icon text-sm">
                  <i className={item.icon} aria-hidden="true" />
                </span>
              ) : null}

              <span className="step-info text-center select-none">
                <span className="step-title font-semibold text-xs sm:text-sm text-gov-background-dark block leading-tight">
                  {item.title}
                </span>
                {item.description && (
                  <span
                    className={`step-description text-[11px] block mt-0.5 leading-tight ${
                      isCompleted
                        ? "text-[#00A27F] font-semibold"
                        : isActive
                        ? "text-cetesb font-semibold"
                        : "text-gov-text-muted"
                    }`}
                  >
                    {item.description}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BrStep;
