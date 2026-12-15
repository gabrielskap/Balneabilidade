# Documentação de Tokens DSGov — Padrão Digital de Governo (CETESB)

> **Fonte da Verdade**: `@govbr-ds/core` (versão 3.7.0 instalada em `node_modules/@govbr-ds/core/dist/core-tokens.css`).  
> **Conformidade de Acessibilidade**: WCAG 2.1 Nível AA (Taxa de contraste mínima de 4.5:1 para texto normal e 3.0:1 para componentes visuais e ícones).

---

## Estrutura Arquitetural de Tokens em Duas Camadas

1. **Tokens Primitivos (Escala Bruta)**: Valores literais (Hexadecimal, unidades fixas em px/rem) organizados por famílias cromáticas (`blue`, `green`, `yellow`, `red`, `gray`, `pure`). **Não devem ser usados diretamente nas telas ou componentes**.
2. **Tokens Semânticos (Tokens de Função)**: Apontam para as variáveis primitivas e conferem significado de negócio ou usabilidade (`gov-feedback-success`, `gov-interactive`, `gov-status-propria`, etc.). **Esta é a única camada que os componentes de UI consomem**.

---

## 1. Tokens de Cores Semânticas

### 1.1 Identidade Visual CETESB (Azul Institucional Oficial - Item 8.1 do Manual)
| Nome Semântico Tailwind | Variável de Origem | Referência / Amostra | Hexadecimal | Papel e Aplicação |
| :--- | :--- | :--- | :--- | :--- |
| `cetesb` / `cetesb-default` | Marca Oficial CETESB | Manual Item 8.1 (RGB 0/153/255) | `#0099FF` | **Cor primária oficial da aplicação**, logotipo, botões de ação institucional e destaques |
| `cetesb-hover` | Variação de Interação | Escala Blue CETESB | `#0080e6` | Estado hover / foco ativo para botões e links da CETESB |
| `cetesb-dark` | Variação de Contraste | Escala Blue CETESB | `#0066cc` | Bordas e textos de alto contraste ou ênfase técnica |
| `cetesb-light` | Variação Luminosa | Escala Blue CETESB | `#33adff` | Destaques sutis e barras indicadoras secundárias |
| `cetesb-pastel` | Superfície Suave | Escala Blue CETESB | `#e0f2fe` | Fundo atenuado para tags e badges institucionais |
| `cetesb-bg` | Fundo de Seção | Escala Blue CETESB | `#f0f8ff` | Fundo alternativo muito suave para painéis e atalhos |
| `cetesb-border` | Borda Institucional | Escala Blue CETESB | `#99d6ff` | Contornos e delimitadores de componentes CETESB |
| `cetesb-dark-bg` | Fundo Escuro Oficial | Manual Item 8.1 (RGB 60/60/59) | `#3C3C3B` | Superfície oficial para aplicação em fundo escuro |

### 1.2 Paleta de Cores de Apoio (Item 12 do Manual - Natureza e Sustentabilidade)
| Nome Semântico Tailwind | Categoria | Referência RGB / CMYK | Hexadecimal | Significado e Aplicação |
| :--- | :--- | :--- | :--- | :--- |
| `cetesb-apoio-azul-agua` | Água e Céu | RGB 0/159/227, CMYK 100/0/0/0 | `#009FE3` | Variação luminosa de água e céu |
| `cetesb-apoio-azul-profundo` | Água e Céu | RGB 26/95/137, CMYK 89/56/26/10 | `#1A5F89` | Destaques analíticos marinhos profundos |
| `cetesb-apoio-azul-celeste` | Água e Céu | RGB 8/157/222, CMYK 76/22/0/0 | `#089DDE` | Indicadores de corpos hídricos costeiros |
| `cetesb-apoio-verde-petroleo` | Vegetação | RGB 1/69/80, CMYK 93/52/48/46 | `#014550` | Ecossistemas aquáticos e densidade de mata |
| `cetesb-apoio-verde-esmeralda` | Vegetação | RGB 0/162/127, CMYK 79/8/61/0 | `#00A27F` | Vegetação preservada, conformidade ambiental |
| `cetesb-apoio-verde-claro` | Vegetação | RGB 162/229/113, CMYK 43/0/70/0 | `#A2E571` | Brotos, renovação, indicadores positivos |
| `cetesb-apoio-laranja` | Sol / Vitalidade | RGB 252/160/1, CMYK 0/44/94/0 | `#FCA001` | Alertas moderados e atenção solar |
| `cetesb-apoio-amarelo` | Sol / Vitalidade | RGB 255/200/11, CMYK 0/23/92/0 | `#FFC80B` | Radiação, calor e avisos meteorológicos |
| `cetesb-apoio-coral` | Sol / Vitalidade | RGB 234/77/42, CMYK 0/81/86/0 | `#EA4D2A` | Alertas críticos e indicadores de risco térmico/solo |
| `cetesb-apoio-marrom-escuro` | Solo | RGB 94/59/27, CMYK 40/65/88/58 | `#5E3B1B` | Análises edáficas, sedimentos e solo profundo |
| `cetesb-apoio-marrom-claro` | Solo | RGB 153/112/82, CMYK 31/50/63/27 | `#997052` | Sedimentos costeiros e substrato de areia |

### 1.3 Cores Primárias do DSGov
| Nome Semântico Tailwind | Variável de Origem DSGov | Variável Primitiva / Valor | Hexadecimal | Papel e Aplicação |
| :--- | :--- | :--- | :--- | :--- |
| `gov-primary-default` | `--color-primary-default` | Alinhado ao Azul Oficial CETESB | `#0099FF` | Ação primária alinhada à identidade visual do órgão |
| `gov-primary-darken-01` | `--color-primary-darken-01` | `--blue-warm-vivid-80` | `#0c326f` | Estado hover/pressed institucional DSGov |
| `gov-primary-darken-02` | `--color-primary-darken-02` | `--blue-warm-vivid-90` | `#071d41` | Azul institucional corporativo (cabeçalhos, rodapés gov.br) |
| `gov-primary-lighten-01` | `--color-primary-lighten-01` | `--blue-warm-vivid-50` | `#2670e8` | Destaques interativos e seleções |
| `gov-primary-lighten-02` | `--color-primary-lighten-02` | `--blue-warm-vivid-40` | `#5992ed` | Destaques secundários |
| `gov-primary-pastel-01` | `--color-primary-pastel-01` | `--blue-warm-20` | `#c5d4eb` | Superfícies atenuadas e fundos selecionados |
| `gov-primary-pastel-02` | `--color-primary-pastel-02` | Escala Pastel CETESB | `#e0f2fe` | Fundo de destaque suave (#e0f2fe) |

### 1.2 Superfície, Leitura e Foco
| Nome Semântico Tailwind | Variável de Origem DSGov | Variável Primitiva / Valor | Hexadecimal | Papel e Aplicação |
| :--- | :--- | :--- | :--- | :--- |
| `gov-background` | `--background` / `--background-light` | `--pure-0` | `#ffffff` | Fundo padrão de tela e cartões |
| `gov-background-alternative` | `--background-alternative` | `--gray-5` | `#f0f0f0` | Fundo alternativo de tabelas e faixas secundárias |
| `gov-background-dark` | `--background-dark` | `--blue-warm-vivid-90` | `#071d41` | Fundo escuro institucional |
| `gov-text` | `--color` / `--color-light` | `--gray-80` | `#333333` | Cor principal de leitura de corpo (contraste > 12:1 em fundo branco) |
| `gov-text-dark` | `--color-dark` | `--pure-0` | `#ffffff` | Texto para superfícies escuras (contraste > 15:1 em `#071d41`) |
| `gov-border` | `--border-color` | `--gray-20` | `#cccccc` | Divisores, contornos de inputs e tabelas |
| `gov-focus` | `--focus-color` | `--gold-vivid-40` | `#c2850c` | Anel de foco obrigatório (WCAG 2.1 AA) |
| `gov-focus-dark` | `--focus-color-dark` | `--gold-vivid-20` | `#ffbe2e` | Anel de foco em fundos escuros |

---

## 2. Tokens de Feedback e Balneabilidade (CETESB)

Os estados de monitoramento de balneabilidade das praias e águas da CETESB foram mapeados estritamente para os tokens de feedback do DSGov:

| Estado CETESB | Token Semântico DSGov | Variável DSGov | Primitivo de Origem | Hexadecimal | Uso Recomendado e Acessibilidade |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Própria** | `gov-status-propria` | `--success` | `--green-cool-vivid-50` | `#168821` | Cor de destaque / ícone / borda do status Própria |
| **Própria (Fundo)** | `gov-status-propria-bg` | `--success-alternative` | `--green-cool-vivid-5` | `#e3f5e1` | Fundo suave de badge / cartão de status |
| **Própria (Texto)** | `gov-status-propria-text` | Custom WCAG | `--green-cool-vivid-70` | `#154c21` | Texto sobre fundo claro (Contraste 7.8:1 - WCAG AAA) |
| **Atenção** | `gov-status-atencao` | `--warning` | `--yellow-vivid-20` | `#ffcd07` | Cor de destaque / ícone do status Atenção |
| **Atenção (Fundo)** | `gov-status-atencao-bg` | `--warning-alternative` | `--yellow-vivid-5` | `#fff5c2` | Fundo suave de badge / aviso de alerta |
| **Atenção (Texto)** | `gov-status-atencao-text` | Custom WCAG | `--yellow-vivid-70` | `#5c4809` | Texto escuro sobre fundo amarelo (Contraste 7.2:1 - WCAG AAA) |
| **Imprópria** | `gov-status-impropria` | `--danger` | `--red-vivid-50` | `#e52207` | Cor de destaque / ícone do status Imprópria |
| **Imprópria (Fundo)** | `gov-status-impropria-bg` | `--danger-alternative` | `--red-vivid-10` | `#fde0db` | Fundo suave de badge / alerta crítico |
| **Imprópria (Texto)** | `gov-status-impropria-text` | Custom WCAG | `--red-vivid-70` | `#8b0a03` | Texto escuro sobre fundo vermelho (Contraste 8.1:1 - WCAG AAA) |

---

## 3. Tokens de Tipografia (Manual CETESB - Item 14)

Conforme diretrizes da Secretaria de Comunicação do Governo do Estado de SP e Item 14 do Manual de Identidade Visual da CETESB, o padrão oficial adotado para o sistema é:
- **Tipografia Unificada (Montserrat)**: Aplicada em toda a interface digital com pesos equilibrados para máxima legibilidade, clareza visual e conforto de leitura (UX Writing).
  - *Títulos e Métricas*: Montserrat Bold (700) e SemiBold (600) com tracking sutil (-0.015em a -0.02em).
  - *Navegação, Botões e Badges*: Montserrat SemiBold (600) e Medium (500).
  - *Corpo de Texto, Tabelas e Formulários*: Montserrat Regular (400) e Medium (500), altura de linha 1.6.
- **Marca Oficial (Helvetica / Arial Bold)**: Exclusiva para a assinatura tipográfica do logotipo CETESB (Item 5).

| Propriedade | Token Tailwind | Família Oficial | Variável CSS | Uso Recomendado |
| :--- | :--- | :--- | :--- | :--- |
| **Fonte Principal / Sistema** | `font-sans`, `font-primary`, `font-montserrat` | `Montserrat, sans-serif` | `--font-family-base` | Interface completa, botões, navegação, tabelas |
| **Títulos / Display** | `font-display`, `font-heading` | `Montserrat, sans-serif` | `--font-family-heading` | H1-H6, destaques numéricos, cards de indicadores |
| **Leitura & UX Writing** | `font-support`, `font-body` | `Montserrat, sans-serif` | `--font-family-support` | Textos de leitura contínua, parágrafos, tooltips |
| **Tabelas e Formulários** | Padrão semântico | `Montserrat, sans-serif` | `--font-family-body` | Tabelas laboratoriais, formulários, inputs, selects |
| **Assinatura Marca** | `font-brand` | `Helvetica, Arial, sans-serif` | `--font-family-brand` | Aplicação exclusiva na assinatura do logo CETESB |
| **Tamanho Base** | `text-gov-base` | `15px` (0.9375rem) | `--font-size-scale-base` | Leitura padrão acessível e confortável |
| **Tamanho UP-01** | `text-gov-lg` | `17.5px` (1.09rem) | `--font-size-scale-up-01` | Subtítulos e botões de destaque |
| **Tamanho UP-02** | `text-gov-xl` | `21px` (1.31rem) | `--font-size-scale-up-02` | Títulos H3 de seções |
| **Tamanho UP-03** | `text-gov-2xl` | `26px` (1.625rem) | `--font-size-scale-up-03` | Títulos H2 e contadores analíticos |
| **Tamanho UP-04** | `text-gov-3xl` | `32px` (2rem) | `--font-size-scale-up-04` | Títulos H1 de páginas e módulos |

---

## 4. Tokens de Superfície (Border Radius & Sombras)

| Token Tailwind | Variável DSGov | Valor Resolvido | Descrição |
| :--- | :--- | :--- | :--- |
| `rounded-gov-none` | `--surface-rounder-none` | `0px` | Superfícies quadradas |
| `rounded-gov-sm` | `--surface-rounder-sm` | `4px` | **Padrão de Tag/Badge DSGov**, inputs e botões |
| `rounded-gov-md` | `--surface-rounder-md` | `8px` | Cartões e modais |
| `rounded-gov-lg` | `--surface-rounder-lg` | `16px` | Painéis e containers de destaque |
| `rounded-gov-pill` | `--surface-rounder-pill` | `999em` | Chips circulares específicos |
| `shadow-gov-sm` | `--surface-shadow-sm` | `0 1px 6px rgba(0, 0, 0, 0.16)` | Elevação baixa para botões e cards simples |
| `shadow-gov-md` | `--surface-shadow-md` | `0 3px 6px rgba(0, 0, 0, 0.16)` | Elevação média para menus suspensos e dropdowns |
| `shadow-gov-lg` | `--surface-shadow-lg` | `0 6px 6px rgba(0, 0, 0, 0.16)` | Modais e gavetas |
| `shadow-gov-xl` | `--surface-shadow-xl` | `0 9px 6px rgba(0, 0, 0, 0.16)` | Diálogos flutuantes e notificações prioritárias |

---

## 5. Tokens de Espaçamento

| Token Tailwind | Variável DSGov | Valor em Pixels |
| :--- | :--- | :--- |
| `p-gov-half`, `gap-gov-half` | `--spacing-scale-half` | `4px` |
| `p-gov-base`, `gap-gov-base` | `--spacing-scale-base` | `8px` |
| `p-gov-baseh`, `gap-gov-baseh` | `--spacing-scale-baseh` | `12px` |
| `p-gov-2x`, `gap-gov-2x` | `--spacing-scale-2x` | `16px` |
| `p-gov-2xh`, `gap-gov-2xh` | `--spacing-scale-2xh` | `20px` |
| `p-gov-3x`, `gap-gov-3x` | `--spacing-scale-3x` | `24px` |
| `p-gov-4x`, `gap-gov-4x` | `--spacing-scale-4x` | `32px` |
| `p-gov-5x`, `gap-gov-5x` | `--spacing-scale-5x` | `40px` |
| `p-gov-6x`, `gap-gov-6x` | `--spacing-scale-6x` | `48px` |

---

## 6. Validação WCAG 2.1 Nível AA

1. **Tag Status Própria**: Fundo `#e3f5e1` com texto `#154c21` atinge relação **7.84:1** (Aprovado AA e AAA).
2. **Tag Status Atenção**: Fundo `#fff5c2` com texto `#5c4809` atinge relação **7.22:1** (Aprovado AA e AAA). Nunca usar texto branco sobre amarelo.
3. **Tag Status Imprópria**: Fundo `#fde0db` com texto `#8b0a03` atinge relação **8.12:1** (Aprovado AA e AAA).
4. **Foco Visível**: Todas as tags e botões utilizam anel de foco visível com o token `--focus-color` (`#c2850c`) e deslocamento de 2px a 4px, garantindo conformidade com o critério WCAG 2.4.7 (Focus Visible).
