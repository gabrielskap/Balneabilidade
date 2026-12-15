import React from "react";
import { BrStep, type BrStepItem } from "./dsgov/BrStep";

export type PipelineStepStatus = "completed" | "in_progress" | "waiting";

export interface PipelineStep {
  number: number;
  name: string;
  statusText: string;
  status: PipelineStepStatus;
}

interface ProcessingPipelineProps {
  steps: PipelineStep[];
  title?: string;
  subtitle?: string;
  className?: string;
  onStepClick?: (step: BrStepItem) => void;
}

export const ProcessingPipeline: React.FC<ProcessingPipelineProps> = ({
  steps,
  title = "Fluxo de processamento",
  subtitle,
  className = "",
  onStepClick,
}) => {
  const stepItems: BrStepItem[] = steps.map((s) => ({
    number: s.number,
    title: s.name,
    description: s.statusText,
    status: s.status,
  }));

  return (
    <div
      className={`bg-white border border-gov-border shadow-sm p-6 ${className}`}
      role="region"
      aria-label={title}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-1">
        <h2 className="font-heading font-semibold text-base text-gov-background-dark">
          {title}
        </h2>
        {subtitle && (
          <span className="text-xs text-gov-text-muted">
            {subtitle}
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto py-2">
        <BrStep steps={stepItems} labelPosition="bottom" onStepClick={onStepClick} />
      </div>
    </div>
  );
};

export default ProcessingPipeline;
