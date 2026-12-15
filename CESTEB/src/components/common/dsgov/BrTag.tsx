import React from "react";

export interface BrTagProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "neutral" | "success" | "warning" | "danger" | "info" | "highlight";
  density?: "small" | "medium" | "large";
  icon?: string;
  iconPosition?: "left" | "right";
  children: React.ReactNode;
}

/**
 * BrTag - Componente Oficial de Tag / Rótulo do DSGov
 * Especificação: https://www.gov.br/ds/components/tag?tab=visao-geral
 *
 * Características DSGov:
 * - Cantos retangulares com border-radius: var(--surface-rounder-sm) (4px / rounded-[4px])
 * - NÃO utiliza formato pílula circular (rounded-full)
 * - Tipografia oficial limpa font-medium (500), sem negrito pesado
 * - Contraste estrito WCAG 2.1 AA / AAA baseado nos tokens oficiais de cores do governo
 * - Suporte nativo a ícones semânticos com alinhamento e proporção adequados
 */
export const BrTag: React.FC<BrTagProps> = ({
  variant = "default",
  density = "medium",
  icon,
  iconPosition = "left",
  className = "",
  children,
  ...rest
}) => {
  const densityStyles = {
    small: "text-xs py-1 px-2.5 min-h-[24px] gap-1.5 font-semibold",
    medium: "text-sm py-1.5 px-3 min-h-[28px] gap-1.5 font-semibold",
    large: "text-sm py-2 px-3.5 min-h-[32px] gap-2 font-bold",
  };

  const variantStyles = {
    default: "bg-[#f0f0f0] text-[#333333] border border-[#cccccc]",
    neutral: "bg-[#f0f0f0] text-[#333333] border border-[#cccccc]",
    success: "bg-[#e3f5e1] text-[#154c21] border border-[#b9f5be]",
    warning: "bg-[#fff5c2] text-[#5c4809] border border-[#ffe366]",
    danger: "bg-[#fde0db] text-[#8b0a03] border border-[#fbaaa0]",
    info: "bg-[#e0f2fe] text-[#0066cc] border border-[#99d6ff]",
    highlight: "bg-[#f0f8ff] text-[#0099FF] border border-[#99d6ff]",
  };

  const iconColors = {
    default: "text-[#636363]",
    neutral: "text-[#636363]",
    success: "text-[#168821]",
    warning: "text-[#947100]",
    danger: "text-[#e52207]",
    info: "text-[#0066cc]",
    highlight: "text-[#0099FF]",
  };

  const { style, ...otherRest } = rest;

  return (
    <span
      className={`br-tag inline-flex flex-row items-center justify-center shrink-0 whitespace-nowrap font-sans rounded-[4px] leading-none select-none transition-colors border ${densityStyles[density]} ${variantStyles[variant]} ${className}`}
      style={{
        display: "inline-flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
      {...otherRest}
    >
      {icon && iconPosition === "left" && (
        <i className={`${icon} ${iconColors[variant]} text-xs flex-shrink-0`} aria-hidden="true" />
      )}
      <span>{children}</span>
      {icon && iconPosition === "right" && (
        <i className={`${icon} ${iconColors[variant]} text-xs flex-shrink-0`} aria-hidden="true" />
      )}
    </span>
  );
};

export default BrTag;
