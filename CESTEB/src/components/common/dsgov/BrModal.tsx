import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { BrButton } from "./BrButton";

export interface BrModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  size?: "xsmall" | "small" | "medium" | "large" | "auto";
}

/**
 * BrModal - Componente Modal Oficial do DSGov
 * Especificação: https://www.gov.br/ds/components/modal?tab=visao-geral
 */
export const BrModal: React.FC<BrModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth,
  size = "medium",
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Bloquear scroll do body, gerenciar foco acessível (EST-007) e fechar ao teclar Esc
  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const defaultMaxWidth =
    maxWidth ||
    (size === "large"
      ? "680px"
      : size === "small"
        ? "420px"
        : size === "xsmall"
          ? "320px"
          : "600px");

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] w-screen h-screen min-h-screen flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-fadeIn"
      style={{ margin: 0, top: 0, left: 0, right: 0, bottom: 0 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="br-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`br-modal ${size ? `is-${size}` : "is-medium"} w-full bg-white shadow-2xl transition-all transform animate-scaleUp focus:outline-none`}
        style={{ maxWidth: defaultMaxWidth }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header oficial DSGov */}
        <div className="br-modal-header border-b border-gov-border/60 pb-3.5 pt-4 px-6 relative bg-white">
          <div
            id="br-modal-title"
            className="modal-title font-heading font-semibold text-lg text-gov-background-dark m-0 pr-10"
          >
            {title}
          </div>
          {subtitle && (
            <p className="text-xs text-gov-text-muted mt-1 leading-normal pr-10">
              {subtitle}
            </p>
          )}
          <div className="close absolute right-4 top-4">
            <BrButton
              circle
              density="small"
              variant="tertiary"
              onClick={onClose}
              aria-label="Fechar janela modal"
              className="text-gov-text-muted hover:text-gov-background-dark"
              icon="fas fa-times"
            />
          </div>
        </div>

        {/* Body oficial DSGov */}
        <div className="br-modal-body p-6 max-h-[75vh] overflow-y-auto m-0 bg-white">
          {children}
        </div>

        {/* Footer oficial DSGov */}
        {footer && (
          <div className="br-modal-footer flex items-center justify-end gap-3 px-6 py-4 border-t border-gov-border/60 bg-gov-gray-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(modalContent, document.body)
    : modalContent;
};

export default BrModal;
