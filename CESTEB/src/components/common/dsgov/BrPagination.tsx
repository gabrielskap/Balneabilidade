import React from "react";
import { BrButton } from "./BrButton";

export interface BrPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
  onItemsPerPageChange?: (perPage: number) => void;
  itemsPerPageOptions?: number[];
  className?: string;
}

/**
 * BrPagination - Componente de Paginação Oficial do DSGov
 * Especificação: https://gov.br/ds/components/pagination?tab=visao-geral
 */
export const BrPagination: React.FC<BrPaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
  onItemsPerPageChange,
  itemsPerPageOptions = [10, 20, 50],
  className = "",
}) => {
  if (totalPages <= 1 && !totalItems) return null;

  const pages: number[] = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <nav
      className={`br-pagination flex flex-wrap items-center justify-between gap-4 py-3 px-4 border-t border-gov-border bg-gov-gray-2 text-sm text-gov-text ${className}`}
      aria-label="Paginação da tabela"
    >
      {/* Contagem de itens */}
      <div className="flex items-center gap-3">
        {totalItems !== undefined && (
          <span className="text-xs text-gov-text-muted">
            Total de <strong>{totalItems}</strong> registros
          </span>
        )}
        {itemsPerPage && onItemsPerPageChange && (
          <div className="flex items-center gap-2 text-xs text-gov-text-muted">
            <span>Exibir</span>
            <select
              value={itemsPerPage}
              onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
              aria-label="Itens por página"
              className="bg-white border border-gov-border text-xs px-2 py-1 focus:outline-none rounded-[4px]"
            >
              {itemsPerPageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} por página
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Controles de página */}
      <ul className="flex items-center gap-1 list-none m-0 p-0">
        <li>
          <BrButton
            circle
            density="small"
            variant="tertiary"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Ir para a página anterior"
            icon="fas fa-angle-left"
          />
        </li>

        {pages.map((p) => {
          const isActive = p === currentPage;
          return (
            <li key={p}>
              <a
                role="button"
                tabIndex={0}
                onClick={() => onPageChange(p)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPageChange(p);
                  }
                }}
                aria-current={isActive ? "page" : undefined}
                aria-label={`Página ${p}`}
                className={`page ${isActive ? "active" : ""}`}
              >
                {p}
              </a>
            </li>
          );
        })}

        <li>
          <BrButton
            circle
            density="small"
            variant="tertiary"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="Ir para a próxima página"
            icon="fas fa-angle-right"
          />
        </li>
      </ul>
    </nav>
  );
};

export default BrPagination;

