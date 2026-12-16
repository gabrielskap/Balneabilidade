export const API = '/api/v1/balneabilidade'

export type Status = 'PROPRIA' | 'IMPROPRIA' | 'INDETERMINADA'
export type Permission = 'BAL_OPERAR' | 'BAL_IMPORTAR' | 'BAL_PUBLICAR' | 'BAL_SINALIZAR'
export type Session = { user: string | null; permissions: Permission[]; csrfToken: string; localLogin: boolean }
export type Page<T> = { page: number; pageSize: number; hasNext: boolean; items: T[] }
export type Point = {
  code: string; beach: string; municipality: string; latitude: number; longitude: number
  active: boolean; public: boolean; marine: boolean
  registration?: {
    infoAguasNumber: number; description: string; municipalityId: number; beachId: string; reference: string
    northDistance: number; frequency: string; registeredOn: string; sequence: number
    coordinates: { kind: string; latitude: number | null; longitude: number | null; easting: number | null; northing: number | null; zone: number | null }
    memberships: { id: string; groupId: string; start: string; reason?: string; end?: string; collectionDays?: number[] }[]
  } | null
}
export type BulletinPeriod = { start: string; end: string }
export type BulletinRef = { id: string; code: string; end: string; revision: number; type?: string }
export type PublicPoint = Omit<Point, 'active' | 'public' | 'marine'> & {
  status: Status; category: string | null; reason: string
}
export type PublicBulletin = BulletinRef & { publishedAt: string; points: PublicPoint[]; ownPeriod?: BulletinPeriod }
export type PortalData = { bulletin: PublicBulletin | null; history: BulletinRef[] }
export type Batch = { id: string; createdAt: string; createdBy: string; count: number; issues: string[]; status: string
  origin: 'CSV' | 'AUTOLAB'; received: number; promoted: number; canRetry: boolean }
export type Reading = { id: string; collectedOn: string; indicator: string; value: number; qualifier: string; unit: string; referenceSunday?: string }
export type BatchDetail = Pick<Batch, 'id' | 'createdAt' | 'createdBy' | 'issues' | 'status'> & {
  samples: (Reading & { pointCode: string; laboratory: string })[]
  autoLabRows?: { original: { externalId: string; value: number; unit: string; sign: string }; result: { sample: Reading }; conversionId?: string }[]
  issueDetails?: { row: number; externalId?: string; stage: string; code: string; message: string }[]
}
export type BulletinSummary = BulletinRef & { status: string; municipalityId?: number; createdAt: string; ownPeriod?: BulletinPeriod
  revises?: string; reissuesDraft?: string }
export type Checklist = { samplesChecked: boolean; classificationsChecked: boolean; readyForPortal: boolean }
export type PublicationActivity = { id: string; title: string; blocking: boolean; responsible: string; completedAt?: string; completedBy?: string; dependsOn?: string[] | null }
export type OverviewBulletin = Pick<BulletinSummary, 'id' | 'code' | 'end' | 'type' | 'status' | 'revision'> & {
  ownPeriod: BulletinPeriod | null; publishedAt: string | null; checklistComplete: boolean
}
export type OverviewData = {
  activePoints: number; georeferencedPoints: number; municipalities: number; cycleStart: string; cycleEnd: string
  cycleResults: number; approvedResults: number; importIssues: number; pendingBatches: number; unresolvedDuplicates: number
  newWeeklyPointsWithoutHistory: number; flagsToConfirm: number | null; flagDivergences: number | null
  draft: OverviewBulletin | null; cyclePublication: OverviewBulletin | null; latestPublication: OverviewBulletin | null
}
export type Bulletin = BulletinSummary & {
  points: { point: Point; inheritedFrom?: string; sourceMark?: string; fiveSamples?: Reading[]; calculatedPeriod?: BulletinPeriod; engineVersion?: string
    criteriaSnapshot?: { id: string; version: number; description: string }[]
    classification: { status: Status; category: string | null; reason: string; evidence: Reading[]; criteria?: string[] } }[]
  checklist: Checklist | null
  ownPeriod?: BulletinPeriod; partnerPeriod?: BulletinPeriod; intensivePeriod?: BulletinPeriod; generatedBy?: string
  reviewNote?: string
  activities?: PublicationActivity[]; schedule?: { at: string; actor: string }
}
export type Flag = { pointCode: string; expected: string; installed: string | null; updatedAt: string | null }
export type Annual = { pointCode: string; sampleCount: number; percentile95: number | null; grade: string | null }
export type Audit = { id: string; at: string; user: string; action: string; entity: string; before: string | null; after: string | null
  function?: string; integrationResult?: string }

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function request<T>(path: string, options: { method?: string; data?: unknown; csrf?: string; signal?: AbortSignal } = {}): Promise<T> {
  const { method = 'GET', data, csrf, signal } = options
  const headers = new Headers({ Accept: 'application/json' })
  if (data !== undefined) headers.set('Content-Type', 'application/json')
  if (csrf) headers.set('X-CSRF-Token', csrf)
  const response = await fetch(API + path, { method, headers, body: data === undefined ? undefined : JSON.stringify(data), signal })
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new ApiError(problem?.detail || (response.status >= 500 ? 'Serviço indisponível. Tente novamente.' : 'Não foi possível concluir a operação.'), response.status)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export function queryRoute(path: string, params: Record<string, string | number>) {
  const [route, existing] = path.split('?', 2)
  const query = new URLSearchParams(existing)
  for (const [key, value] of Object.entries(params)) query.set(key, String(value))
  return query.size ? route + '?' + query : route
}

export async function loadOptions<T>(path: string, signal: AbortSignal) {
  const items: T[] = []
  for (let page = 1; ; page++) {
    const result = await request<Page<T>>(queryRoute(path, { page, pageSize: 100 }), { signal })
    items.push(...result.items)
    if (!result.hasNext) return items
  }
}

export const bulletinFile = (id: string, format: 'pdf' | 'xlsx' | 'html') => API + '/publico/boletins/' + id + '/' + format
export const bulletinStatus: Record<string, string> = {
  EM_REVISAO: 'Em revisão', APROVADO: 'Aprovado', PUBLICADO: 'Publicado', DESCARTADO: 'Descartado', SUBSTITUIDO: 'Substituído',
  REEMITIDO: 'Reemitido', EM_CORRECAO: 'Correção solicitada',
}
export const dateLabel = (date: string) => date.slice(0, 10).split('-').reverse().join('/')
export const timeLabel = (date: string) => new Date(date).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
export const priorSunday = () => {
  const date = new Date(today() + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() || 7))
  return date.toISOString().slice(0, 10)
}
