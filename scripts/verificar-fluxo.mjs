import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const base = process.env.BAL_API_URL || 'http://127.0.0.1:5080/api/v1/balneabilidade'
const client = () => {
  const cookies = new Map()
  let token
  return async (route, { method = 'GET', data, status = 200, csrf = true } = {}) => {
    const headers = new Headers()
    if (cookies.size) headers.set('Cookie', [...cookies.values()].join('; '))
    if (data !== undefined) headers.set('Content-Type', 'application/json')
    if (csrf && token) headers.set('X-CSRF-Token', token)
    const response = await fetch(base + route, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) })
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(';', 1)[0]
      const name = pair.split('=', 1)[0]
      if (pair === name + '=') cookies.delete(name)
      else cookies.set(name, pair)
    }
    if (response.status !== status) assert.fail(method + ' ' + route + ' retornou ' + response.status + ' — ' + await response.text())
    if (status === 401 || status === 403) {
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.match(response.headers.get('content-type') ?? '', /^application\/problem\+json\b/)
    }
    if (response.headers.get('content-type')?.includes('json')) {
      const json = await response.json()
      if (json.csrfToken) token = json.csrfToken
      return json
    }
    return response
  }
}

const today = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
const now = new Date(today + 'T12:00:00Z')
const sunday = new Date(now.getTime() - (now.getUTCDay() || 7) * 86400000).toISOString().slice(0, 10)
const date = (offset) => new Date(Date.parse(sunday) + offset * 86400000).toISOString().slice(0, 10)
const technician = client()
const anonymous = client()
const laboratory = client()
const operator = client()

async function login(call, user, password) {
  assert.ok(password, 'Configure a senha de teste no ambiente do script.')
  await call('/sessao')
  await call('/sessao', { method: 'POST', data: { user, password }, status: 204 })
  assert.equal((await call('/sessao')).user, user)
}

assert.equal((await anonymous('/publico/boletim')).bulletin, null, 'Use armazenamento de teste vazio.')
const openApiResponse = await fetch(new URL('/api/openapi/v1.json', base))
assert.equal(openApiResponse.status, 200)
const openApi = await openApiResponse.json()
assert.match(openApi.openapi, /^3\./)
const documentedPoints = openApi.paths['/api/v1/balneabilidade/pontos'].get
assert.deepEqual(documentedPoints.security, [{ Sessao: [] }])
assert.ok(['page', 'pageSize', 'municipio', 'praia', 'ponto'].every((name) => documentedPoints.parameters.some((p) => p.name === name)))
assert.ok(openApi.paths['/api/v1/balneabilidade/sessao'].post.security.some((scheme) => 'Csrf' in scheme))
assert.equal((await fetch(new URL('/api/swagger/index.html', base))).status, 200)
await anonymous('/publico/boletins?de=2025-02-01&ate=2025-01-01', { status: 400 })
assert.equal((await anonymous('/publico/municipios?pageSize=1')).items.length, 1)
await anonymous('/pontos', { status: 401 })
await login(technician, 'tecnico', process.env.BalDemoTecnico)
await login(laboratory, 'laboratorio', process.env.BalDemoLaboratorio)
await login(operator, 'operadora', process.env.BalDemoOperadora)
await anonymous('/visao-geral', { status: 401 })
await laboratory('/visao-geral', { status: 403 })
await operator('/visao-geral', { status: 403 })
const emptyOverview = await technician('/visao-geral')
assert.equal(emptyOverview.activePoints, 0)
assert.equal(emptyOverview.cycleResults, 0)
assert.equal(emptyOverview.draft, null)
assert.equal(emptyOverview.latestPublication, null)
const cadastro = (route, data) => technician('/cadastros/' + route, { method: 'POST', data })
const alteracao = (route, row, changes, status = 200) =>
  technician('/cadastros/' + route + '/' + row.id, { method: 'PUT', data: { ...row, ...changes }, status })
const beach = await cadastro('praias', { name: 'Praia de Teste', abbreviation: 'PT', lengthMeters: 1400, municipalityIds: [485, 105], active: true })
assert.deepEqual(beach.municipalityIds, [485, 105])
await alteracao('praias', beach, { abbreviation: 'PX' }, 409)
const secondBeach = await cadastro('praias', { name: 'Praia Restrita', abbreviation: 'PR', lengthMeters: 180, municipalityIds: [485], active: true })
const group = await cadastro('grupos', { description: 'Normal', publish: true, sundayFromAutoLab: true, exclusive: false, start: date(-60) })
await alteracao('grupos', group, { start: date(-59) }, 409)
const special = await cadastro('grupos', { description: 'Especial', publish: false, sundayFromAutoLab: false, exclusive: true, start: date(-60) })
const lab = await cadastro('laboratorios', { name: 'Laboratório Teste', municipalityId: 485, email: 'lab@example.test',
  phone: '(13) 3333-3333', collectionDays: [2, 5], agreement: 'Convênio de teste', active: true })
assert.deepEqual((await technician('/cadastros/laboratorios')).items[0].collectionDays, [2, 5])
const op = await cadastro('operadores', { name: 'Operadora Teste', emails: ['a@example.test', 'b@example.test'], active: true })
await technician('/cadastros/operadores', { method: 'POST', data: { name: 'Outra operadora', active: true }, status: 409 })
await alteracao('operadores', op, { active: false })
const rule = await cadastro('criterios/legal-semanal', { description: 'Critério fictício ECOLI', indicator: 'ECOLI',
  unit: 'UFC/100ML', sign: '<=', limit: 200, percent: 80, lastSample: false, category: 'Própria', categoryCode: 'P',
  subcategory: 'Excelente', subcategoryCode: 'EX', start: date(-30) })
await alteracao('criterios/legal-semanal', rule, { description: 'Descrição revisada' })
await alteracao('criterios/legal-semanal', rule, { limit: 100 }, 409)
const futureStart = new Date(Date.parse(today) + 2 * 86400000).toISOString().slice(0, 10)
const ruleVersion = await technician('/cadastros/criterios/legal-semanal/' + rule.id + '/versoes',
  { method: 'POST', data: { ...rule, limit: 210, start: futureStart } })
assert.equal(ruleVersion.version, 2)
assert.equal(ruleVersion.replaces, rule.id)
await technician('/cadastros/criterios/legal-semanal', { method: 'POST', data: { ...rule }, status: 409 })
const conversion = await cadastro('conversoes', { source: 'unidade demonstrativa', destination: 'UFC/100ML', factor: 10, active: true })
await alteracao('conversoes', conversion, { factor: 9 }, 409)
await alteracao('conversoes', conversion, { active: false })
await anonymous('/sessao')
const recipient = { name: 'Nome de Teste', email: 'cidadao@example.test', municipalityId: 485, uf: 'SP', optIn: true }
await anonymous('/publico/inscricoes', { method: 'POST', data: recipient, status: 202 })
await anonymous('/publico/inscricoes', { method: 'POST', data: recipient, status: 202 })
assert.equal((await technician('/cadastros/destinatarios/cidadaos')).items.length, 1)
await anonymous('/cadastros/destinatarios/cidadaos', { status: 401 })
const coordinates = { kind: 'LAT_LONG', latitude: -23.96, longitude: -46.33 }
const point = { infoAguasNumber: 50101, description: 'Ponto de Teste', municipalityId: 485, beachId: beach.id,
  northDistance: 150, reference: 'Acesso principal', frequency: 'SEMANAL', registeredOn: date(-40), coordinates,
  memberships: [{ groupId: group.id, start: date(-40) }] }
const change = { description: 'Ponto atualizado', reference: point.reference, frequency: point.frequency, coordinates, active: true }
await technician('/pontos', { method: 'POST', data: point, csrf: false, status: 400 })
await laboratory('/pontos', { method: 'POST', data: point, status: 403 })
const first = await technician('/pontos', { method: 'POST', data: point })
const second = await technician('/pontos', { method: 'POST', data: { ...point, infoAguasNumber: 50102, beachId: secondBeach.id } })
const third = await technician('/pontos', { method: 'POST', data: {
  ...point, infoAguasNumber: 50103, northDistance: 250, coordinates: { kind: 'UTM', easting: 500000, northing: 7400000, zone: 23 },
  memberships: [{ groupId: special.id, start: date(-40) }],
} })
assert.equal(third.longitude, -45)
await technician('/pontos/' + first.code, { method: 'PUT', data: { ...change, municipalityId: 105 }, status: 409 })
await technician('/pontos/' + first.code, { method: 'PUT', data: { ...change, active: false } })
await technician('/pontos/' + first.code, { method: 'PUT', data: change })
assert.equal((await technician('/auditoria?acao=Mudan%C3%A7a')).items.length, 2)
await technician('/pontos/' + third.code + '/vinculos', { method: 'POST', data: { groupId: group.id, start: date(-1) }, status: 409 })
const eligibleDraftGroup = await cadastro('grupos', { description: 'Complementar', publish: true, sundayFromAutoLab: false,
  exclusive: false, start: date(-50) })
const membership = await technician('/pontos/' + first.code + '/vinculos', { method: 'POST',
  data: { groupId: eligibleDraftGroup.id, start: date(-1), reason: 'Validação' } })
await technician('/pontos/' + first.code + '/vinculos/' + membership.id, { method: 'PUT',
  data: { ...membership, start: date(-2) }, status: 409 })
await technician('/pontos/' + first.code + '/vinculos/' + membership.id + '/encerramento', { method: 'POST', data: { end: today } })
const partnerInput = { pointCode: first.code, collectedAt: today + 'T00:00:00-03:00', sampleCode: 'CONV-1',
  reportCode: 'LAUDO-1', laboratoryId: lab.id, indicator: 'ECOLI', unit: 'UFC/100ML', sign: '=', value: 20,
  files: [{ name: 'teste.pdf', base64: Buffer.from('%PDF-1.4\nfixture').toString('base64') }] }
const paired = await technician('/resultados/conveniado', { method: 'POST', data: partnerInput })
await laboratory('/resultados/conveniado', { method: 'POST', data: partnerInput, status: 403 })
await technician('/resultados/' + paired.id + '/correcoes', { method: 'POST', data: { sign: '=', value: 25, reason: 'Correção de teste' } })
assert.ok((await technician('/resultados')).items.find((r) => r.supersedes === paired.id))
assert.deepEqual((await technician('/resultados?de=' + today + '&ate=' + today + '&ponto=' + first.code)).items
  .map((r) => r.supersedes), [paired.id])
assert.equal((await laboratory('/resultados?municipio=485')).items.length, 0)

const header = 'amostra;ponto;data;indicador;resultado;unidade;laboratorio'
const csv = [header, ...[-28, -21, -14, -7, 0].flatMap((offset) => [
  ['a' + offset, first.code, date(offset), 'ENTEROCOCOS', 25, 'UFC/100ML', 'Lab Teste'].join(';'),
  ['b' + offset, second.code, date(offset), 'ENTEROCOCOS', offset ? 20 : 401, 'UFC/100ML', 'Lab Teste'].join(';'),
])].join('\n')
const bad = await laboratory('/lotes', { method: 'POST', data: { csv: header + '\na;X;2026-11-20;ECOLI;<1;NMP/100ML;Lab' } })
assert.equal(bad.status, 'INCONSISTENTE')
await technician('/lotes/' + bad.id + '/revisao', { method: 'POST', data: { approve: true }, status: 409 })
const batch = await laboratory('/lotes', { method: 'POST', data: { csv } })
assert.equal((await technician('/lotes/' + batch.id)).samples.length, 10)
await operator('/lotes/' + batch.id, { status: 403 })
await laboratory('/lotes/' + batch.id + '/revisao', { method: 'POST', data: { approve: true }, status: 403 })
await technician('/lotes/' + batch.id + '/revisao', { method: 'POST', data: { approve: true } })
const duplicate = await laboratory('/lotes', { method: 'POST', data: { csv } })
assert.equal(duplicate.status, 'INCONSISTENTE')

assert.ok((await technician('/boletins/preparacao?referencia=' + sunday)).items.some((p) => p.code === first.code && p.newPoint))
const initial = await technician('/boletins', { method: 'POST', data: { end: sunday } })
const draft = await technician('/boletins', { method: 'POST', data: { draftId: initial.id } })
assert.equal(draft.revision, 2)
assert.equal((await technician('/boletins/' + initial.id)).status, 'REEMITIDO')
assert.equal(draft.points.length, 2)
assert.equal(draft.points.find((p) => p.point.code === first.code).classification.category, 'Excelente')
assert.equal(draft.points.find((p) => p.point.code === second.code).classification.status, 'IMPROPRIA')
assert.equal((await anonymous('/publico/boletim')).bulletin, null)
assert.deepEqual((await anonymous('/publico/boletins')).items, [])
await anonymous('/publico/boletins/' + draft.id + '/pdf', { status: 404 })
await technician('/boletins/' + draft.id + '/publicacao', { method: 'POST', status: 409 })
await technician('/boletins/' + draft.id + '/revisao', { method: 'POST', data: { approve: true }, status: 409 })
const checklist = { samplesChecked: true, classificationsChecked: true, readyForPortal: true }
await technician('/boletins/' + draft.id + '/revisao', { method: 'POST', data: { approve: true, checklist } })
assert.equal((await anonymous('/publico/boletim')).bulletin, null)
await operator('/boletins/' + draft.id + '/publicacao', { method: 'POST', status: 403 })
await technician('/boletins/' + draft.id + '/publicacao', { method: 'POST' })
const published = (await anonymous('/publico/boletim')).bulletin
const publishedOverview = await technician('/visao-geral')
await anonymous('/boletins/' + draft.id + '/memoria', { status: 401 })
const memory = await technician('/boletins/' + draft.id + '/memoria')
assert.ok(memory.calculationId && memory.calculatedAt)
assert.equal(memory.points.find((point) => point.point.code === first.code).engineVersion, 'BAL-1')
assert.equal(memory.series[first.code].length, 5)
assert.ok(memory.points.some((point) => point.point.code === first.code))
const preview = await technician('/boletins/calculo?referencia=' + sunday)
assert.equal(preview.end, sunday)
assert.ok(preview.points.length > 0)
assert.match(await (await technician('/boletins/' + draft.id + '/documento/pdf')).text(), /^%PDF-1.4/)
assert.equal(publishedOverview.latestPublication.id, published.id)
assert.equal(publishedOverview.latestPublication.checklistComplete, true)
assert.equal(publishedOverview.draft, null)
assert.ok(publishedOverview.activePoints >= 2)
const history = await anonymous('/publico/boletins?' + new URLSearchParams({ de: sunday, ate: sunday, municipio: '485', praia: beach.id, ponto: first.code }))
assert.deepEqual(history.items.map((b) => b.id), [published.id])
assert.deepEqual((await anonymous('/publico/boletins?municipio=105&ponto=' + first.code)).items, [])
assert.equal(published.id, draft.id)
assert.ok(!Object.hasOwn(published.points[0], 'evidence'))
const publishedPdf = await anonymous('/publico/boletins/' + draft.id + '/pdf')
const pdfBytes = Buffer.from(await publishedPdf.arrayBuffer())
assert.ok(pdfBytes.toString().startsWith('%PDF-1.4'))
assert.equal(publishedPdf.headers.get('etag'), '"' + createHash('sha256').update(pdfBytes).digest('hex').toUpperCase() + '"')
assert.equal(Buffer.from(await (await anonymous('/publico/boletins/' + draft.id + '/xlsx')).arrayBuffer()).subarray(0, 2).toString(), 'PK')
assert.match(await (await anonymous('/publico/boletins/' + draft.id + '/html')).text(), /Praia de Teste/)
await alteracao('praias', beach, { name: 'Praia Renomeada' })
assert.equal((await anonymous('/publico/boletim')).bulletin.points.find((p) => p.code === first.code).beach, 'Praia de Teste')
const flags = await operator('/bandeiras')
assert.equal(flags.items.find((p) => p.pointCode === second.code).expected, 'VERMELHA')
assert.equal((await technician('/pontos?classificacao=IMPROPRIA')).items.some((point) => point.code === second.code), true)
assert.ok((await technician('/vinculos?ponto=' + first.code)).items.some((row) => row.membership.id === membership.id))
await operator('/sinalizacao/mastros/' + second.code, { method: 'PUT', data: { mastStatus: 'OK', observation: 'Teste' }, status: 403 })
await technician('/sinalizacao/mastros/' + second.code, { method: 'PUT', data: { mastStatus: 'MANUTENCAO', observation: 'Verificar fixação do mastro.' } })
await operator('/bandeiras/' + second.code, { method: 'PUT', data: { installed: 'VERMELHA', bulletinId: first.registration.beachId }, status: 409 })
await operator('/bandeiras/' + second.code, { method: 'PUT',
  data: { installed: 'VERMELHA', bulletinId: published.id, mastStatus: 'OK', observation: 'Troca registrada' } })
assert.equal((await operator('/bandeiras')).items.find((row) => row.pointCode === second.code).note.mastStatus, 'MANUTENCAO')
assert.equal((await operator('/sinalizacao/retornos')).items.find((row) => row.flag.pointCode === second.code).flag.observation, 'Troca registrada')
await operator('/sinalizacao/estoque', { method: 'PUT', data: { green: 50, red: 46 }, status: 400 })
await operator('/sinalizacao/estoque', { method: 'PUT', data: { green: 50, red: 46, masts: 10 } })
assert.equal((await operator('/sinalizacao/estoque')).inventory.red, 46)
assert.equal((await technician('/avisos?assunto=Estoque')).items.length, 1)
const annual = (await technician('/consolidado/' + sunday.slice(0, 4))).items
assert.equal(annual.find((p) => p.pointCode === first.code).grade, 'A')

const successor = await technician('/boletins', { method: 'POST', data: { end: sunday, revises: draft.id, reason: 'Revisão de teste publicada' } })
assert.equal(successor.revision, 3)
assert.equal((await technician('/sinalizacao/planilha')).bulletin.id, successor.id)
await operator('/sinalizacao/planilha', { status: 403 })
await alteracao('operadores', op, { active: true })
const planOne = await technician('/sinalizacao/planilha', { method: 'POST', data: { bulletinId: successor.id } })
const planTwo = await technician('/sinalizacao/planilha', { method: 'POST', data: { bulletinId: successor.id } })
assert.equal(planTwo.version, planOne.version + 1)
assert.ok(planTwo.rows.some((row) => row.code === second.code))
const receipt = { at: new Date().toISOString(), evidence: 'Confirmação de recebimento da operadora de teste' }
await technician('/sinalizacao/planilha/' + planOne.id + '/recebimento', { method: 'PUT', data: receipt, status: 409 })
const received = await technician('/sinalizacao/planilha/' + planTwo.id + '/recebimento', { method: 'PUT', data: receipt })
assert.equal(Date.parse(received.receivedAt), Date.parse(receipt.at))
await technician('/sinalizacao/planilha', { method: 'POST', data: { bulletinId: successor.id }, status: 409 })
assert.equal((await anonymous('/publico/boletim')).bulletin.id, draft.id)
await technician('/boletins/' + successor.id + '/revisao', { method: 'POST', data: { approve: true, checklist } })
const withActivity = await technician('/boletins/' + successor.id + '/atividades', {
  method: 'POST', data: { title: 'Conferência final da planilha', responsible: 'Equipe de teste', blocking: true },
})
await technician('/boletins/' + successor.id + '/publicacao', { method: 'POST', status: 409 })
const activity = withActivity.activities[0]
const dependent = (await technician('/boletins/' + successor.id + '/atividades', { method: 'POST',
  data: { title: 'Validar recebimento', responsible: 'Equipe de teste', blocking: true, dependsOn: [activity.id] } })).activities.at(-1)
await technician('/boletins/' + successor.id + '/atividades/' + dependent.id, { method: 'PUT', data: { completed: true }, status: 409 })
await technician('/boletins/' + successor.id + '/atividades/' + activity.id, { method: 'PUT', data: { completed: true } })
await technician('/boletins/' + successor.id + '/atividades/' + dependent.id, { method: 'PUT', data: { completed: true } })
await technician('/boletins/' + successor.id + '/atividades/' + activity.id, { method: 'PUT', data: { completed: false }, status: 409 })
const scheduledAt = new Date(Date.now() + 3000).toISOString()
await operator('/boletins/' + successor.id + '/programacao', { method: 'PUT', data: { at: scheduledAt }, status: 403 })
await technician('/boletins/' + successor.id + '/programacao', { method: 'PUT', data: { at: scheduledAt } })
const scheduleDeadline = Date.now() + 24000
while ((await anonymous('/publico/boletim')).bulletin?.id !== successor.id && Date.now() < scheduleDeadline) {
  await new Promise((resolve) => setTimeout(resolve, 500))
}
assert.equal((await anonymous('/publico/boletim')).bulletin.id, successor.id)
await anonymous('/publico/boletins/' + draft.id + '/pdf', { status: 404 })
const originalPdf = await technician('/boletins/' + draft.id + '/documento/pdf')
assert.deepEqual(Buffer.from(await originalPdf.arrayBuffer()), pdfBytes)
const successorReturn = (await operator('/sinalizacao/retornos')).items
  .find(row => row.bulletin.id === successor.id && row.flag.pointCode === second.code)
assert.equal(Date.parse(successorReturn.deadline), Date.parse(receipt.at) + 24 * 60 * 60 * 1000)
await operator('/bandeiras/' + second.code, { method: 'PUT', data: { installed: 'VERMELHA', swapped: false }, status: 400 })
await operator('/bandeiras/' + second.code, { method: 'PUT',
  data: { installed: 'VERMELHA', swapped: false, observation: 'Instalação já estava correta.' } })
assert.equal((await operator('/sinalizacao/retornos')).items
  .find(row => row.bulletin.id === successor.id && row.flag.pointCode === second.code).flag.swapped, false)
assert.ok((await technician('/auditoria')).items.some((a) => a.action === 'Substituir boletim'))
const emergencyGroup = await cadastro('grupos', { description: 'Incondicionalmente Impróprio', publish: true, sundayFromAutoLab: false,
  exclusive: false, start: date(-50) })
await technician('/pontos/' + second.code + '/vinculos', { method: 'POST',
  data: { groupId: emergencyGroup.id, start: today, reason: 'Ocorrência sintética' } })
const emergency = await technician('/boletins', { method: 'POST', data: { type: 'EMERGENCIAL', end: today } })
assert.equal(emergency.points.find((p) => p.point.code === first.code).inheritedFrom, successor.id)
assert.equal(emergency.points.find((p) => p.point.code === second.code).classification.category, 'Incondicionalmente Imprópria')
await technician('/boletins/' + emergency.id + '/encaminhamento', { method: 'POST', data: { note: 'Conferir origem do resultado.' } })
await technician('/boletins/' + emergency.id + '/publicacao', { method: 'POST', status: 409 })
const convenioGroup = await cadastro('grupos', { description: 'Município Conveniado', publish: true, sundayFromAutoLab: false,
  exclusive: false, start: date(-50) })
await technician('/pontos/' + first.code + '/vinculos', { method: 'POST',
  data: { groupId: convenioGroup.id, start: date(-8) } })
await technician('/boletins', { method: 'POST', data: { type: 'CONVENIADO', end: sunday, municipalityId: 105 }, status: 400 })
const partnerBulletin = await technician('/boletins', { method: 'POST',
  data: { type: 'CONVENIADO', end: sunday, municipalityId: 485, partnerPeriod: { start: date(-14), end: sunday } } })
assert.equal(partnerBulletin.partnerPeriod.start, date(-14))
assert.equal(partnerBulletin.points.find((p) => p.point.code === first.code).sourceMark, '*')
assert.equal(partnerBulletin.points.find((p) => p.point.code === second.code).inheritedFrom, successor.id)
const monthly = await technician('/pontos', { method: 'POST', data: { ...point, infoAguasNumber: 50104, frequency: 'MENSAL' } })
await cadastro('criterios/legal-mensal', { description: 'Limite sintético da janela mensal', indicator: 'ENTEROCOCOS',
  unit: 'UFC/100ML', sign: '>', limit: 100, category: 'Imprópria', categoryCode: 'I', start: date(-40) })
const groupedRules = (await technician('/cadastros/criterios/legal')).items
assert.ok(groupedRules.some(r => r.id === ruleVersion.id && r.kind === 'legal-semanal'))
assert.ok(groupedRules.some(r => r.kind === 'legal-mensal'))
for (const [offset, value] of [[-5, 101], [-2, 15]]) {
  await technician('/resultados/manual', { method: 'POST', data: { pointCode: monthly.code, collectedAt: date(offset) + 'T10:00:00-03:00',
    sampleCode: 'MEN' + offset, reportCode: 'LAUDO-MEN' + offset, laboratoryName: 'Laboratório teste',
    indicator: 'ENTEROCOCOS', unit: 'UFC/100ML', sign: '=', value, collectionType: 0, serviceOrder: 'OS-MEN' } })
}
const monthlyCheck = await technician('/boletins', { method: 'POST', data: { revises: successor.id, reason: 'Validar regra mensal' } })
const monthlyRow = monthlyCheck.points.find((p) => p.point.code === monthly.code)
assert.equal(monthlyRow.classification.status, 'IMPROPRIA')
assert.equal(monthlyRow.fiveSamples.length, 2)
assert.equal(monthlyRow.calculatedPeriod.start, date(-7))
await cadastro('criterios/oms', { description: 'Faixa OMS de teste', indicator: 'ENTEROCOCOS', unit: 'UFC/100ML',
  grade: 'Muito Boa', lowerSign: '>=', lowerBound: 20, upperSign: '<=', upperBound: 30, start: date(-60) })
await cadastro('criterios/anual-semanal', { description: 'Faixa semanal de teste', category: 'Própria', grade: 'Boa',
  lowerSign: '>=', lowerBound: 80, upperSign: '<=', upperBound: 100, start: date(-60) })
await cadastro('criterios/anual-mensal', { description: 'Faixa mensal de teste', indicator: 'ENTEROCOCOS', unit: 'UFC/100ML',
  sign: '>', limit: 100, grade: 'Regular', lowerSign: '>=', lowerBound: 50, upperSign: '<=', upperBound: 50, start: date(-60) })
const simulation = (await technician('/consolidado/' + sunday.slice(0, 4) + '/simulacao')).items
assert.equal(simulation.find((item) => item.pointCode === first.code).who[0].matches, true)
assert.equal(simulation.find((item) => item.pointCode === first.code).annual[0].matches, true)
const evaluatedMonthly = simulation.find((item) => item.pointCode === monthly.code).annual[0]
if (date(-5).slice(0, 4) === sunday.slice(0, 4)) {
  assert.equal(evaluatedMonthly.metric, 50)
  assert.equal(evaluatedMonthly.matches, true)
}
await cadastro('conversoes', { source: 'UNIDADE/ML', destination: 'UFC/100ML', factor: 100, active: true })
const autoLabRow = { externalId: 'EXPORT-TESTE-001', infoAguasNumber: 50104, sampleCode: 'MEN-5', reportCode: 'LAUDO-MEN-5',
  collectedAt: date(-5) + 'T10:00:00-03:00', enteredAt: date(-4) + 'T10:00:00-03:00', indicator: 'ENTEROCOCOS',
  unit: 'UNIDADE/ML', sign: '=', value: 1.25, collectionType: 0, laboratory: 'Laboratório teste', referenceSunday: sunday }
await laboratory('/lotes/autolab-arquivo', { method: 'POST', data: [autoLabRow], status: 403 })
const unconverted = await technician('/lotes/autolab-arquivo', { method: 'POST', data: [{ ...autoLabRow, unit: 'DESCONHECIDA' }] })
assert.equal(unconverted.issueDetails[0].stage, 'Conversão')
await technician('/lotes/' + unconverted.id + '/revisao', { method: 'POST', data: { approve: true }, status: 409 })
const pendingIssue = (await technician('/importacao/inconsistencias?abertas=true')).items.find((item) => item.id === unconverted.id)
assert.equal(pendingIssue.value, autoLabRow.value)
assert.equal(pendingIssue.canRetry, true)
await laboratory('/lotes/' + unconverted.id + '/reprocessamento', { method: 'POST', status: 403 })
const retry = await technician('/lotes/' + unconverted.id + '/reprocessamento', { method: 'POST' })
assert.notEqual(retry.id, unconverted.id)
assert.equal(retry.status, 'INCONSISTENTE')
assert.equal((await technician('/lotes/' + unconverted.id)).status, 'REPROCESSADO')
assert.equal((await technician('/importacao/inconsistencias?abertas=true')).items.some((item) => item.id === unconverted.id), false)
await technician('/lotes/' + unconverted.id + '/reprocessamento', { method: 'POST', status: 409 })
const incomplete = await technician('/lotes/autolab-arquivo', { method: 'POST', data: [{ ...autoLabRow, collectedAt: undefined }] })
assert.equal(incomplete.issueDetails[0].code, 'AUTOLAB-DOMINIO')
const offline = await technician('/lotes/autolab-arquivo', { method: 'POST', data: [autoLabRow] })
const competing = await technician('/lotes/autolab-arquivo', { method: 'POST', data: [autoLabRow] })
assert.equal(offline.autoLabRows[0].original.value, 1.25)
assert.equal(offline.samples[0].value, 125)
assert.equal(offline.samples[0].referenceSunday, sunday)
assert.equal((await technician('/resultados/duplicidades')).items.length, 0)
await technician('/lotes/' + offline.id + '/revisao', { method: 'POST', data: { approve: true } })
await technician('/lotes/' + competing.id + '/revisao', { method: 'POST', data: { approve: true }, status: 409 })
const comparison = (await technician('/resultados/duplicidades?ponto=' + monthly.code)).items[0]
assert.equal(comparison.key.pointCode, monthly.code)
assert.equal(comparison.results.length, 2)
assert.equal(comparison.selected, comparison.results.find(r => r.origin === 'MANUAL_CETESB').id)
assert.ok((await technician('/avisos?assunto=Importa%C3%A7%C3%A3o')).items.length > 0)
const operationalNotice = (await technician('/avisos?assunto=Importa%C3%A7%C3%A3o')).items[0]
assert.equal((await technician('/avisos/' + operationalNotice.id + '/tratamento', { method: 'PUT' })).resolvedBy, 'tecnico')
const reportYear = sunday.slice(0, 4)
const report = await technician('/relatorios/cinco/' + reportYear + '?municipios=485')
assert.ok(report.total > 0)
assert.ok(report.columns.includes('S5 (Última)'))
assert.match(await (await technician('/relatorios/cinco/' + reportYear + '?formato=pdf')).text(), /^%PDF-1.4/)
assert.match(await (await technician('/relatorios/cinco/' + reportYear + '?formato=csv')).text(), /S5/)
assert.ok((await technician('/relatorios/anual-geometrica/' + reportYear)).columns.includes('Média geométrica'))
assert.ok(!(await technician('/relatorios/anual-oms/' + reportYear)).columns.includes('Média geométrica'))
const months = await technician('/relatorios/mensal/' + reportYear + '?primeiroMes=6&ultimoMes=9')
assert.equal(months.columns.length, 6)
assert.match(await (await technician('/relatorios/mensal/' + reportYear + '?primeiroMes=6&ultimoMes=9&formato=csv')).text(),
  /UGRHI \/ Município";"JUN\.?\//)
await technician('/relatorios/mensal/' + reportYear + '?primeiroMes=9&ultimoMes=6', { status: 400 })
assert.match(await (await technician('/auditoria?busca=publicar&formato=csv')).text(), /Integra/)
await anonymous('/relatorios/cinco/' + reportYear + '?formato=csv', { status: 401 })
assert.equal((await technician('/relatorios/consolidado/' + reportYear, { method: 'POST' })).version, 1)
const firstAnnualVersion = await technician('/relatorios/consolidado/' + reportYear + '/versoes/1')
assert.ok(firstAnnualVersion.pointDetails.some(p => p.code === first.code))
assert.ok(firstAnnualVersion.areas.some(area => area.level === 'Município' && area.name === 'Santos'))
assert.ok(firstAnnualVersion.sources.some(source => source.bulletinId === successor.id && source.engineVersion === 'BAL-1'))
assert.equal((await technician('/relatorios/consolidado/' + reportYear, { method: 'POST' })).version, 2)
assert.deepEqual(await technician('/relatorios/consolidado/' + reportYear + '/versoes/1'), firstAnnualVersion)
assert.deepEqual((await technician('/relatorios/anos')).items, [reportYear])
const firstPage = await technician('/pontos?municipio=485&pageSize=1')
const secondPage = await technician('/pontos?municipio=485&pageSize=1&page=2')
assert.equal(firstPage.page, 1)
assert.equal(firstPage.pageSize, 1)
assert.equal(firstPage.hasNext, true)
assert.equal(secondPage.page, 2)
assert.notEqual(firstPage.items[0].code, secondPage.items[0].code)
await anonymous('/publico/boletins?pageSize=101', { status: 400 })
await anonymous('/publico/boletins?page=0', { status: 400 })
await technician('/sessao/sair', { method: 'POST', status: 204 })
await technician('/auditoria', { status: 401 })
console.log('Verificados OpenAPI, paginação, filtros, cadastros, permissões, inscrições, importação local, duplicidades, simulação anual e boletins.')
