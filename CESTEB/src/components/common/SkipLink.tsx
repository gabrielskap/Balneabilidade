import React from "react";

interface SkipLinkProps {
  targetId?: string;
  label?: string;
}

/**
 * SkipLink - Componente de Acessibilidade Obrigatório DSGov (WCAG 2.1 AA - Critério 2.4.1)
 * Permite que usuários de teclado ou leitores de tela saltem diretamente para o conteúdo principal.
 */
export const SkipLink: React.FC<SkipLinkProps> = ({
  targetId = "conteudo-principal",
  label = "Ir para o conteúdo principal [Alt + 1]",
}) => {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-4 focus:z-50 focus:px-gov-baseh focus:py-gov-base focus:bg-gov-background-dark focus:text-gov-text-dark focus:text-gov-base focus:font-semibold focus:rounded-gov-sm focus:shadow-gov-lg focus:outline-dashed focus:outline-2 focus:outline-gov-focus focus:outline-offset-2 transition-all"
    >
      {label}
    </a>
  );
};
