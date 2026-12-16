import type { QueryField } from './QueryFilters'

export const locationFields: QueryField[] = [
  { name: 'municipio', label: 'Município' },
  { name: 'praia', label: 'Praia' },
  { name: 'ponto', label: 'Código do ponto' },
]

export const periodFields: QueryField[] = [
  { name: 'de', label: 'Data inicial', type: 'date' },
  { name: 'ate', label: 'Data final', type: 'date' },
]

export const monitoringFilters = [...locationFields, ...periodFields]
