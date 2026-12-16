export type Option = { value: string | number; label: string }
export type Value = string | number | boolean | (string | number)[] | null
export type Town = { id: number; name: string; abbreviation: string; active: boolean; partner: boolean; ugrhiCode?: string; ugrhiName?: string }
export type Field = {
  key: string; label: string; kind?: 'number' | 'date' | 'email' | 'tel' | 'area' | 'options' | 'many' | 'emails'
  options?: Option[]; required?: boolean; limit?: number; step?: string; immutable?: boolean
}
export type Catalog = { route: string; name: string; fields: Field[]; readOnly?: boolean; note?: string; lockStart?: boolean; lockRule?: boolean; editOnly?: boolean }
export const catalogBase = '/cadastros/'
const week = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
export const weekdays = week.map((label, value) => ({ label, value }))
const yesNo = [{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]
export const statusOptions = [{ value: 'true', label: 'Ativo' }, { value: 'false', label: 'Inativo' }]
const status: Field = { key: 'active', label: 'Situação', kind: 'options', options: statusOptions, required: true }
const dates: Field[] = [{ key: 'start', label: 'Vigência inicial', kind: 'date', required: true }, { key: 'end', label: 'Vigência final', kind: 'date' }]
export const confirmDiscard = () => window.confirm('As informações inseridas não foram salvas. Deseja abandonar a tela?')
export const booleanValue = (key: string) => ['active', 'partner', 'publish', 'sundayFromAutoLab', 'exclusive', 'lastSample', 'optIn'].includes(key)
const optionLabels = (labels: string[]) => labels.map((label) => ({ value: label, label }))

export function registryCatalogs(towns: Town[]): Catalog[] {
  const municipalityOptions = towns.map((town) => ({ value: town.id, label: town.name }))
  const townField: Field = { key: 'municipalityId', label: 'Município', kind: 'options', options: municipalityOptions, required: true }
  return [
    { route: 'praias', name: 'Praias', note: 'A sigla permanece fixa após a inclusão. A praia pode pertencer a mais de um município.', fields: [
      { key: 'name', label: 'Nome da praia', required: true, limit: 50 },
      { key: 'abbreviation', label: 'Sigla da praia', required: true, limit: 10, immutable: true },
      { key: 'lengthMeters', label: 'Extensão em metros', kind: 'number', step: '0.001', required: true },
      { key: 'municipalityIds', label: 'Municípios de abrangência', kind: 'many', options: municipalityOptions, required: true }, status,
    ] },
    { route: 'municipios', name: 'Municípios litorâneos', readOnly: true,
      note: 'Consulta da referência municipal. No ambiente de desenvolvimento, a carga padrão vem dos dados demonstrativos.',
      fields: [{ key: 'name', label: 'Município' }, { key: 'ugrhiName', label: 'Bacia (UGRHI)' }, { key: 'abbreviation', label: 'Sigla litorânea' },
        { key: 'partner', label: 'Conveniado', options: yesNo }, status] },
    { route: 'laboratorios', name: 'Laboratórios conveniados', note: 'Município, contatos, dias de coleta previstos no convênio e situação.', fields: [
      { key: 'name', label: 'Nome do laboratório', required: true, limit: 120 }, townField,
      { key: 'email', label: 'E-mail', kind: 'email', limit: 254 }, { key: 'phone', label: 'Telefone com DDD', kind: 'tel', limit: 30 },
      { key: 'collectionDays', label: 'Dias de coleta', kind: 'many', options: weekdays },
      { key: 'agreement', label: 'Detalhamento do convênio', kind: 'area', limit: 1000 }, status,
    ] },
    { route: 'grupos', name: 'Grupos de pontos', note: 'Indicadores do grupo e período de vigência.', lockStart: true, fields: [
      { key: 'description', label: 'Descrição do grupo', required: true, limit: 50 },
      { key: 'publish', label: 'Apresenta no boletim', kind: 'options', options: yesNo, required: true },
      { key: 'sundayFromAutoLab', label: 'Gera data de domingo no AutoLab', kind: 'options', options: yesNo, required: true },
      { key: 'exclusive', label: 'Grupo exclusivo', kind: 'options', options: yesNo, required: true },
      { key: 'reason', label: 'Motivo da criação', kind: 'area', limit: 500 }, ...dates,
    ] },
    { route: 'operadores', name: 'Empresas operadoras de bandeiras', note: 'Somente uma empresa pode permanecer ativa por vez.', fields: [
      { key: 'name', label: 'Empresa operadora', required: true, limit: 120 },
      { key: 'emails', label: 'Endereços de e-mail', kind: 'emails' },
      { key: 'phone', label: 'Telefone 1 com DDD', kind: 'tel', limit: 30 },
      { key: 'alternatePhone', label: 'Telefone 2 com DDD', kind: 'tel', limit: 30 }, status,
    ] },
    { route: 'tipos-boletim', name: 'Tipos de boletim', readOnly: true,
      fields: [{ key: 'code', label: 'Código' }, { key: 'name', label: 'Tipo de boletim' }, status] },
  ]
}

export function criterionCatalogs(): Catalog[] {
  const text = (key: string, label: string, required = true): Field => ({ key, label, required, limit: 60 })
  const number = (key: string, label: string, required = true): Field => ({ key, label, kind: 'number', step: 'any', required })
  const options = (key: string, label: string, list: string[], required = true): Field =>
    ({ key, label, kind: 'options', options: optionLabels(list), required })
  const signs = ['<', '<=', '=', '>=', '>']
  const common: Field[] = [options('indicator', 'Parâmetro', ['ENTEROCOCOS', 'ECOLI', 'COLIFORMES']), text('unit', 'Unidade padrão')]
  const limit = [options('sign', 'Sinal do limite', signs), number('limit', 'Valor de referência')]
  const bounds = (unit: string) => [options('lowerSign', 'Sinal inicial', signs, false), number('lowerBound', unit + ' inicial', false),
    options('upperSign', 'Sinal final', signs, false), number('upperBound', unit + ' final', false)]
  const description: Field = { key: 'description', label: 'Descritivo', kind: 'area', required: true, limit: 500 }
  const legal = [text('category', 'Categoria'), text('categoryCode', 'Sigla da categoria'), text('subcategory', 'Subcategoria', false),
    text('subcategoryCode', 'Sigla da subcategoria', false)]
  const annualGrade = options('grade', 'Classificação anual', ['Ótima', 'Boa', 'Regular', 'Ruim', 'Péssima'])
  const criteria = (kind: string, name: string, fields: Field[]): Catalog => ({ route: 'criterios/' + kind, name, lockRule: true,
    note: kind.startsWith('legal-') ? 'Os cálculos locais usam padrões legais vigentes aplicáveis. A homologação institucional dos limites permanece pendente.'
      : 'Cadastro para validação técnica. A aplicação destes critérios ao cálculo anual depende de homologação.',
    fields: [description, ...fields, ...dates] })
  return [
    criteria('legal-mensal', 'Padrão legal mensal', [...common, ...limit, ...legal]),
    criteria('legal-semanal', 'Padrão legal semanal', [...common, ...limit, number('percent', 'Percentual nas coletas'),
      { key: 'lastSample', label: 'Corresponde à última coleta', kind: 'options', options: yesNo, required: true }, ...legal]),
    criteria('oms', 'Critérios OMS', [...common, ...bounds('Valor'), options('grade', 'Classificação OMS', ['Muito Boa', 'Boa', 'Regular', 'Ruim'])]),
    criteria('anual-mensal', 'Critério anual mensal', [...common, ...limit, ...bounds('Percentual'), annualGrade]),
    criteria('anual-semanal', 'Critério anual semanal', [text('category', 'Categoria do padrão legal'), text('subcategory', 'Subcategoria do padrão legal', false),
      ...bounds('Percentual'), annualGrade]),
    { route: 'conversoes', name: 'Conversão de unidades', note: 'O fator e as unidades da conversão ficam bloqueados após o cadastro. A situação pode ser alterada.', fields: [
      { ...text('source', 'Unidade de origem'), immutable: true }, { ...text('destination', 'Unidade de destino'), immutable: true },
      { ...number('factor', 'Fator multiplicador'), immutable: true },
      { ...description, required: false, label: 'Descrição da conversão', immutable: true }, status,
    ] },
  ]
}

export function contactCatalogs(towns: Town[]): Catalog[] {
  const fields: Field[] = [
    { key: 'email', label: 'E-mail', kind: 'email', required: true, limit: 254 },
    { key: 'municipalityId', label: 'Município', kind: 'options', required: true, options: towns.map((town) => ({ value: town.id, label: town.name })) },
    { key: 'uf', label: 'UF', kind: 'options', options: optionLabels(['SP']), required: true }, status,
  ]
  return [
    { route: 'destinatarios/cidadaos', name: 'Cidadãos', editOnly: true,
      fields: [{ key: 'name', label: 'Nome do cidadão', required: true, limit: 120 }, ...fields,
        { key: 'optIn', label: 'Opção de recebimento', kind: 'options', options: yesNo, required: true }] },
    { route: 'destinatarios/instituicoes', name: 'Instituições', fields: [
      { key: 'name', label: 'Nome do responsável', required: true, limit: 120 },
      { key: 'organisation', label: 'Empresa ou instituição', required: true, limit: 160 }, ...fields,
    ] },
  ]
}
