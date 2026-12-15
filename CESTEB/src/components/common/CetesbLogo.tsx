import React from "react";

export type CetesbLogoVariant = "principal" | "secundaria" | "horizontal" | "symbol";
export type CetesbLogoTheme = "light" | "dark";

export interface CetesbLogoProps {
  /**
   * Versão da marca conforme Item 5 do Manual de Identidade Visual:
   * - 'principal': Símbolo + "CETESB" + "Companhia Ambiental do Estado de São Paulo"
   * - 'secundaria': Símbolo + "CETESB"
   * - 'horizontal': Símbolo ao lado com tipografia institucional (ideal para Navbar)
   * - 'symbol': Apenas o símbolo de 3 ondas
   */
  variant?: CetesbLogoVariant;

  /**
   * Versão cromática conforme Item 8.1 do Manual:
   * - 'light': para fundo claro (símbolo azul #0099FF, texto preto #000000)
   * - 'dark': para fundo escuro (símbolo azul #0099FF, texto branco #FFFFFF)
   */
  theme?: CetesbLogoTheme;

  /**
   * Altura desejada em pixels ou string CSS (ex: 40, "48px")
   */
  height?: number | string;

  /**
   * Classes CSS adicionais
   */
  className?: string;

  /**
   * Rótulo de acessibilidade (alt / aria-label)
   */
  ariaLabel?: string;
}

/**
 * CetesbLogo - Componente Vetorial Oficial da Marca CETESB
 * 
 * Em estrita conformidade com o Manual de Identidade Visual CETESB:
 * - Item 5: Tipografia da marca em Helvetica Bold (ou Arial Bold).
 * - Item 7: Respeito às proporções e entrelinhas mínimas (>= 0,6px).
 * - Item 8.1: Azul Institucional Oficial #0099FF (RGB 0/153/255, CMYK 100/0/0/0).
 *   Fundo escuro: palavra "CETESB" em branco (#FFFFFF) e desenho em azul.
 *   Fundo claro: palavra "CETESB" em preto (#000000) e desenho em azul.
 */
export const CetesbLogo: React.FC<CetesbLogoProps> = ({
  variant = "horizontal",
  theme = "light",
  height = 44,
  className = "",
  ariaLabel = "CETESB - Companhia Ambiental do Estado de São Paulo",
}) => {
  const blueColor = "#0099FF";
  const textColor = theme === "dark" ? "#FFFFFF" : "#000000";
  const subtextColor = theme === "dark" ? "#cccccc" : "#333333";

  // Símbolo das 3 faixas geométricas oficiais da CETESB
  const renderSymbol = (size = 100) => (
    <svg
      viewBox="0 0 216 216"
      width={size}
      height={size}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flex-shrink-0"
      aria-hidden="true"
    >
      {/* Faixa Superior 1 */}
      <polygon
        fill={blueColor}
        points="
          0,0 53,0 71,53 145,53 163,0 216,0 
          216,44 163,44 145,97 71,97 53,44 0,44
        "
      />
      {/* Faixa Intermediária 2 */}
      <polygon
        fill={blueColor}
        points="
          0,56 53,56 71,109 145,109 163,56 216,56 
          216,100 163,100 145,153 71,153 53,100 0,100
        "
      />
      {/* Faixa Inferior 3 (com afunilamento central trapezoidal/chevron) */}
      <polygon
        fill={blueColor}
        points="
          0,112 53,112 71,165 145,165 163,112 216,112 
          216,156 163,156 145,212 71,212 53,156 0,156
        "
      />
    </svg>
  );

  if (variant === "symbol") {
    return (
      <div
        className={`inline-flex items-center justify-center flex-shrink-0 ${className}`}
        style={{ height }}
        role="img"
        aria-label={ariaLabel}
      >
        {renderSymbol(typeof height === "number" ? height : parseInt(height, 10) || 44)}
      </div>
    );
  }

  if (variant === "principal") {
    return (
      <div
        className={`inline-flex flex-col items-center text-center select-none ${className}`}
        style={{ height }}
        role="img"
        aria-label={ariaLabel}
      >
        <div className="flex-1 flex items-center justify-center">
          {renderSymbol(64)}
        </div>
        <div className="mt-2.5">
          <span
            style={{
              fontFamily: "'Helvetica Bold', 'Helvetica', 'Arial', sans-serif",
              color: textColor,
              letterSpacing: "0.04em",
            }}
            className="block text-2xl font-bold tracking-wider leading-none"
          >
            CETESB
          </span>
          <p
            style={{
              fontFamily: "'Helvetica', 'Arial', sans-serif",
              color: subtextColor,
            }}
            className="text-[11px] leading-tight mt-1 font-medium max-w-[210px]"
          >
            Companhia Ambiental do Estado de São Paulo
          </p>
        </div>
      </div>
    );
  }

  if (variant === "secundaria") {
    return (
      <div
        className={`inline-flex flex-col items-center text-center select-none ${className}`}
        style={{ height }}
        role="img"
        aria-label={ariaLabel}
      >
        <div className="flex-1 flex items-center justify-center">
          {renderSymbol(56)}
        </div>
        <div className="mt-2">
          <span
            style={{
              fontFamily: "'Helvetica Bold', 'Helvetica', 'Arial', sans-serif",
              color: textColor,
              letterSpacing: "0.04em",
            }}
            className="block text-xl font-bold tracking-wider leading-none"
          >
            CETESB
          </span>
        </div>
      </div>
    );
  }

  // Versão Horizontal (Preferencial para Header e Navegação de Sistemas)
  return (
    <div
      className={`inline-flex items-center gap-3 select-none flex-shrink-0 ${className}`}
      style={{ height }}
      role="img"
      aria-label={ariaLabel}
    >
      <div className="flex-shrink-0 flex items-center">
        {renderSymbol(typeof height === "number" ? Math.max(32, height - 6) : 38)}
      </div>
      <div className="flex flex-col justify-center leading-tight">
        <span
          style={{
            fontFamily: "'Helvetica Bold', 'Helvetica', 'Arial', sans-serif",
            color: textColor,
            letterSpacing: "0.04em",
          }}
          className="text-lg sm:text-xl font-bold tracking-tight block"
        >
          CETESB
        </span>
        <span
          style={{
            fontFamily: "'Helvetica', 'Arial', sans-serif",
            color: subtextColor,
          }}
          className="text-[11px] sm:text-xs font-normal leading-none mt-0.5 truncate hidden sm:block"
        >
          Companhia Ambiental do Estado de São Paulo
        </span>
      </div>
    </div>
  );
};

export default CetesbLogo;
