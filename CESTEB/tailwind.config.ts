import type { Config } from "tailwindcss";

/**
 * Tokens DSGov extraídos diretamente de:
 * node_modules/@govbr-ds/core/dist/core-tokens.css
 */

// ==========================================
// 1. TOKENS PRIMITIVOS (Escala Bruta)
// ==========================================
const primitiveTokens = {
  // Família Azul Institucional (Blue Warm Vivid)
  "gov-blue-warm-vivid": {
    90: "#071d41", // Azul institucional SERPRO/Gov.br
    80: "#0c326f",
    70: "#1351b4", // Azul padrão interativo
    60: "#155bcb",
    50: "#2670e8",
    40: "#5992ed",
    30: "#81aefc",
    20: "#adcdff",
    10: "#d4e5ff",
    5: "#edf5ff",
  },
  // Família Azul Standard (Blue)
  "gov-blue": {
    90: "#11181d",
    80: "#1f303e",
    70: "#274863",
    60: "#2c608a",
    50: "#2378c3",
    40: "#4f97d1",
    30: "#73b3e7",
    20: "#aacdec",
    10: "#dbe8fb",
    5: "#eff6fb",
  },
  // Família Verde Sucesso (Green Cool Vivid)
  "gov-green-cool-vivid": {
    80: "#19311e",
    70: "#154c21", // Texto de alto contraste sobre fundo claro
    60: "#216e1f",
    50: "#168821", // Sucesso / Própria padrão
    40: "#29a334",
    30: "#47c152",
    20: "#7fe188",
    10: "#b9f5be",
    5: "#e3f5e1", // Fundo alternativo sucesso
  },
  // Família Amarelo Alerta (Yellow Vivid)
  "gov-yellow-vivid": {
    80: "#422d19",
    70: "#5c4809", // Texto de alto contraste sobre fundo claro
    60: "#776017",
    50: "#947100",
    40: "#b38c00",
    30: "#d9aa00",
    20: "#ffcd07", // Alerta / Atenção padrão
    10: "#ffe366",
    5: "#fff5c2", // Fundo alternativo alerta
  },
  // Família Dourado Foco (Gold Vivid)
  "gov-gold-vivid": {
    80: "#3b2b15",
    70: "#5c410a",
    60: "#7a591a",
    50: "#997324",
    40: "#c2850c", // Cor do anel de foco DSGov (WCAG)
    30: "#e09f19",
    20: "#ffbe2e", // Foco em superfícies escuras
    10: "#ffd966",
    5: "#fff2cc",
  },
  // Família Vermelho Perigo (Red Vivid)
  "gov-red-vivid": {
    80: "#5c1111",
    70: "#8b0a03", // Texto de alto contraste sobre fundo claro
    60: "#b50909",
    50: "#e52207", // Perigo / Imprópria padrão
    40: "#f04e38",
    30: "#f67765",
    20: "#fbaaa0",
    10: "#fde0db", // Fundo alternativo perigo
    5: "#faece9",
  },
  // Família Cinza Neutro (Gray)
  "gov-gray": {
    90: "#1b1b1b",
    80: "#333333", // Texto padrão de leitura
    70: "#555555",
    60: "#636363",
    50: "#777777",
    40: "#9e9d9d",
    30: "#b5b5b5",
    20: "#cccccc", // Borda padrão
    10: "#e6e6e6",
    5: "#f0f0f0", // Fundo alternativo
  },
  // Família Pura (Pure)
  "gov-pure": {
    0: "#ffffff",
    100: "#000000",
  },
};

// ==========================================
// 2. TOKENS SEMÂNTICOS (Camada de Aplicação)
// ==========================================
const semanticTokens = {
  // Cor Institucional CETESB Oficial (#0099FF) - Manual da Marca Item 8.1
  "cetesb": {
    DEFAULT: "#0099FF", // Azul Institucional Oficial CETESB (RGB 0/153/255, CMYK 100/0/0/0)
    hover: "#0080e6",
    dark: "#0066cc",
    darker: "#004d99",
    light: "#33adff",
    pastel: "#e0f2fe",
    bg: "#f0f8ff",
    border: "#99d6ff",
    // Variações Neutras Oficiais do Manual (Item 8.1)
    "dark-bg": "#3C3C3B", // Fundo Escuro Oficial (RGB 60/60/59, CMYK 66/57/55/60)
  },

  // Paleta de Cores de Apoio Oficial CETESB - Manual da Marca Item 12 (Natureza)
  "cetesb-apoio": {
    // Água e Céu
    "azul-agua": "#009FE3",      // RGB 0/159/227, CMYK 100/0/0/0
    "azul-profundo": "#1A5F89",  // RGB 26/95/137, CMYK 89/56/26/10
    "azul-celeste": "#089DDE",   // RGB 8/157/222, CMYK 76/22/0/0
    // Vegetação e Sustentabilidade
    "verde-petroleo": "#014550", // RGB 1/69/80, CMYK 93/52/48/46
    "verde-esmeralda": "#00A27F",// RGB 0/162/127, CMYK 79/8/61/0
    "verde-claro": "#A2E571",    // RGB 162/229/113, CMYK 43/0/70/0
    // Sol e Vitalidade
    "laranja": "#FCA001",        // RGB 252/160/1, CMYK 0/44/94/0
    "amarelo": "#FFC80B",        // RGB 255/200/11, CMYK 0/23/92/0
    "coral": "#EA4D2A",          // RGB 234/77/42, CMYK 0/81/86/0
    // Solo e Meio Ambiente
    "marrom-escuro": "#5E3B1B",  // RGB 94/59/27, CMYK 40/65/88/58
    "marrom-claro": "#997052",   // RGB 153/112/82, CMYK 31/50/63/27
  },

  // Primária / Ação (Alinhada ao Azul Oficial CETESB #0099FF)
  "gov-primary": {
    DEFAULT: "#0099FF", // Azul Oficial CETESB
    hover: "#0080e6",   // Hover institucional
    darken: {
      "01": "#0066cc",
      "02": "#071d41", // --color-primary-darken-02 DSGov
    },
    lighten: {
      "01": "#33adff",
      "02": "#66c2ff",
    },
    pastel: {
      "01": "#c5d4eb", // --color-primary-pastel-01 DSGov
      "02": "#e0f2fe", // Pastel azul suave CETESB (#0099FF)
    },
  },

  // Superfície / Fundo
  "gov-background": {
    DEFAULT: "#ffffff", // --background / --background-light (var(--pure-0))
    alternative: "#f0f0f0", // --background-alternative (var(--gray-5))
    dark: "#071d41", // --background-dark (var(--blue-warm-vivid-90))
  },

  // Texto / Leitura
  "gov-text": {
    DEFAULT: "#333333", // --color-light (var(--gray-80))
    dark: "#ffffff", // --color-dark (var(--pure-0))
    muted: "#636363", // var(--gray-60)
    subtle: "#777777", // var(--gray-50)
  },

  // Bordas
  "gov-border": {
    DEFAULT: "#cccccc", // --border-color (var(--gray-20))
    alternative: "#9e9d9d", // --border-color-alternative (var(--gray-40))
  },

  // Interativo
  "gov-interactive": {
    DEFAULT: "#1351b4", // --interactive-light (var(--blue-warm-vivid-70))
    light: "#1351b4",
    dark: "#c5d4eb", // --interactive-dark (var(--blue-warm-20))
    alternative: "#168821", // --interactive-alternative (var(--green-cool-vivid-50))
    visited: "#0c326f", // --visited-light (var(--blue-warm-vivid-80))
    active: "#0c326f", // --active (var(--blue-warm-vivid-80))
    selected: "#2670e8", // --selected (var(--blue-warm-vivid-50))
  },

  // Anel de Foco (WCAG 2.1 AA)
  "gov-focus": {
    DEFAULT: "#c2850c", // --focus-color-light (var(--gold-vivid-40))
    dark: "#ffbe2e", // --focus-color-dark (var(--gold-vivid-20))
  },

  // Feedback do DSGov
  "gov-feedback": {
    info: {
      DEFAULT: "#155bcb", // --info (var(--blue-warm-vivid-60))
      bg: "#d4e5ff", // --info-alternative (var(--blue-warm-vivid-10))
      text: "#0c326f",
    },
    success: {
      DEFAULT: "#168821", // --success (var(--green-cool-vivid-50))
      bg: "#e3f5e1", // --success-alternative (var(--green-cool-vivid-5))
      text: "#154c21", // var(--green-cool-vivid-70)
    },
    warning: {
      DEFAULT: "#ffcd07", // --warning (var(--yellow-vivid-20))
      bg: "#fff5c2", // --warning-alternative (var(--yellow-vivid-5))
      text: "#5c4809", // var(--yellow-vivid-70)
    },
    danger: {
      DEFAULT: "#e52207", // --danger (var(--red-vivid-50))
      bg: "#fde0db", // --danger-alternative (var(--red-vivid-10))
      text: "#8b0a03", // var(--red-vivid-70)
    },
  },

  // Mapeamento Específico Balneabilidade CETESB
  "gov-status": {
    propria: {
      DEFAULT: "#168821", // Mapeia para --success (var(--green-cool-vivid-50))
      bg: "#e3f5e1", // Mapeia para --success-alternative (var(--green-cool-vivid-5))
      text: "#154c21", // Contraste 7.84:1 (WCAG AAA)
      border: "#168821",
    },
    atencao: {
      DEFAULT: "#ffcd07", // Mapeia para --warning (var(--yellow-vivid-20))
      bg: "#fff5c2", // Mapeia para --warning-alternative (var(--yellow-vivid-5))
      text: "#5c4809", // Contraste 7.22:1 (WCAG AAA)
      border: "#ffcd07",
    },
    impropria: {
      DEFAULT: "#e52207", // Mapeia para --danger (var(--red-vivid-50))
      bg: "#fde0db", // Mapeia para --danger-alternative (var(--red-vivid-10))
      text: "#8b0a03", // Contraste 8.12:1 (WCAG AAA)
      border: "#e52207",
    },
  },
};

const config: Config = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ...primitiveTokens,
        ...semanticTokens,
      },
      fontFamily: {
        sans: ["Montserrat", "sans-serif"],
        primary: ["Montserrat", "sans-serif"],
        montserrat: ["Montserrat", "sans-serif"],
        heading: ["Montserrat", "sans-serif"],
        display: ["Montserrat", "sans-serif"],
        futura: ["Montserrat", "sans-serif"],
        support: ["Montserrat", "sans-serif"],
        body: ["Montserrat", "sans-serif"],
        brand: ["Helvetica", "Arial", "sans-serif"],
      },
      fontSize: {
        "gov-base": ["0.9375rem", "1.5"], // Leitura base confortável e acessível
        "gov-sm": ["0.8125rem", "1.45"], // Textos secundários legíveis (nunca microscópicos)
        "gov-xs": ["0.75rem", "1.4"], // Metadados e badges mínimos
        "gov-lg": ["1.09375rem", "1.45"], // Subtítulos e botões de destaque
        "gov-xl": ["1.3125rem", "1.35"], // Títulos de seção H3
        "gov-2xl": ["1.625rem", "1.3"], // Títulos H2 e números analíticos
        "gov-3xl": ["2rem", "1.2"], // Títulos de página H1
        "gov-4xl": ["2.375rem", "1.15"], // Destaques hero
      },
      borderRadius: {
        "gov-none": "0px", // --surface-rounder-none
        "gov-sm": "4px", // --surface-rounder-sm (Padrão de tags e botões DSGov)
        "gov-md": "0px", // --surface-rounder-none (Padrão de cards DSGov = reto)
        "gov-lg": "16px", // --surface-rounder-lg
        "gov-pill": "999em", // --surface-rounder-pill
      },
      boxShadow: {
        "gov-sm": "0 1px 6px rgba(0, 0, 0, 0.16)", // --surface-shadow-sm
        "gov-md": "0 3px 6px rgba(0, 0, 0, 0.16)", // --surface-shadow-md
        "gov-lg": "0 6px 6px rgba(0, 0, 0, 0.16)", // --surface-shadow-lg
        "gov-xl": "0 9px 6px rgba(0, 0, 0, 0.16)", // --surface-shadow-xl
      },
      spacing: {
        "gov-half": "4px", // --spacing-scale-half
        "gov-base": "8px", // --spacing-scale-base
        "gov-baseh": "12px", // --spacing-scale-baseh
        "gov-2x": "16px", // --spacing-scale-2x
        "gov-2xh": "20px", // --spacing-scale-2xh
        "gov-3x": "24px", // --spacing-scale-3x
        "gov-3xh": "28px", // --spacing-scale-3xh
        "gov-4x": "32px", // --spacing-scale-4x
        "gov-4xh": "36px", // --spacing-scale-4xh
        "gov-5x": "40px", // --spacing-scale-5x
        "gov-6x": "48px", // --spacing-scale-6x
        "gov-8x": "64px", // --spacing-scale-8x
        "gov-10x": "80px", // --spacing-scale-10x
      },
    },
  },
  plugins: [],
};

export default config;
