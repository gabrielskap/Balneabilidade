/**
 * Saneamento de identificadores internos na interface.
 *
 * O cidadão e o técnico que usam o portal não devem ver códigos de requisito,
 * regra, decisão, tabela ou versão de documento (US_xxx, BAL-REFxxx, R12, D11,
 * MD-04, TB_..., V2 etc.). Esta função é a rede de segurança aplicada a textos
 * dinâmicos (avisos, notificações, trilha de auditoria e mensagens). Os textos
 * fixos das telas já foram reescritos em linguagem natural.
 */

// Referências de requisito (case-insensitive)
const REQ_PATTERN =
  /(?:US[_-]?\d+(?:\s*(?:a|e|\/|,|\.\.|–|-)\s*(?:US[_-]?)?\d+)*|BAL-REF\d*(?:\s*(?:\/|–|-|\.\.)\s*\d+)*|BAL-\d+(?:\.\d+)?(?:\s*(?:\/|–|-)\s*\d+)*|VAL-\d+|EST-\d+|UX-\d+|DEC-\d+|RNF\d+|TT-\d+-\d+|V4-\d+(?:\/\d+)*)/gi;

// Regras, decisões, impactos, serviços e versões da modelagem (case-sensitive para
// não confundir com textos comuns como "v2" de versão de boletim)
const MODEL_PATTERN =
  /\b(?:R\d{2}|D\d{2}|MD-\d{2}|AV\d{2}|IA-\d{2}|BU-\d{2}|AL-\d{2}|V[12])\b(?:\s*(?:\/|,)\s*\b(?:R\d{2}|D\d{2}|MD-\d{2})\b)*/g;

// Nomes físicos de tabelas/colunas
const PHYSICAL_PATTERN = /\b(?:(?:bal|dbo|ref|externo)\.)?TB_[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)?\b|\bNumCritAplic\b|\bflgAtual\b|\bFlgAtual\b/g;

export function sanitizeUiText(text: string): string {
  if (!text) return text;

  const strip = (input: string, pattern: RegExp) =>
    input
      .replace(new RegExp(`\\s*[—–·:-]\\s*(?:${pattern.source})`, pattern.flags), "")
      .replace(new RegExp(`(?:${pattern.source})\\s*[—–·:-]\\s*(?!\\d)`, pattern.flags), "")
      .replace(new RegExp(`\\s*(?:\\/|,)\\s*(?:${pattern.source})`, pattern.flags), "")
      .replace(pattern, "");

  let out = text
    // Notas inteiras de homologação/pendência de especificação
    .replace(/\s*\((?:[^)]*(?:homologação|pendente|DEC-\d+)[^)]*(?:VAL-\d+|EST-\d+|DEC-\d+)[^)]*)\)/gi, "")
    .replace(/\s*\(Cabeçalho em homologação[^)]*\)/gi, "");

  out = strip(out, REQ_PATTERN);
  out = strip(out, MODEL_PATTERN);
  out = strip(out, PHYSICAL_PATTERN);

  return out
    .replace(/\(\s*(?:[—–·:,/-]|\s|pendente)*\)/gi, "")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/^[\s—–·:,/-]+/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Mantida por compatibilidade com as chamadas existentes.
 * A exibição de referências técnicas foi desativada: o texto é sempre saneado.
 */
export function formatSpecText(text: string, _showSpecRefs?: boolean): string {
  return sanitizeUiText(text);
}
