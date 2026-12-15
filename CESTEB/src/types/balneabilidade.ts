export type ClassificacaoBalneabilidade = 'PROPRIA' | 'IMPROPRIA' | 'INDETERMINADA';
export type SubcategoriaSemanal = 'EXCELENTE' | 'MUITO_BOA' | 'SATISFATORIA' | 'IMPROPRIA' | 'INDETERMINADA';
export type StatusFluxo = 'CONCLUIDO' | 'EM_ANDAMENTO' | 'PENDENTE' | 'BLOQUEADO' | 'ALERTA';
// BAL-REF056: Exatamente os 4 tipos de boletim documentados (Mensal é periodicidade do ponto, Anual é consolidação)
export type TipoBoletim = 'SEMANAL' | 'EMERGENCIAL' | 'MUNICIPIO_CONVENIADO' | 'INTENSIFICADO';
export type CorBandeira = 'VERDE' | 'VERMELHA';

// EST-002: Perfis de acesso via SICACS (sem gestor paralelo de senhas)
export type PerfilUsuario = 'CETESB' | 'LABORATORIO' | 'OPERADORA' | 'PUBLICO';

export interface SicacsSessionState {
  authenticated: boolean;
  perfil: PerfilUsuario;
  usuarioNome: string;
  usuarioEmail: string;
  organizacao: string;
  municipioEscopo?: string;
  laboratorioId?: string;
  sessionExpired: boolean;
}

// BAL-REF022 / EST-004: Referência Banco Único + Complemento Litorâneo (somente consulta na aplicação)
// MD-13 / D03: Código IBGE não substitui NumMuncp (InfoÁguas) nem NMUNCP legado
export interface MunicipioLitoraneoRef {
  codigoIbge: string;
  numMuncp?: number; // Chave InfoÁguas (ref.TB_DicnrMuncp.NumMuncp)
  nMuncpLegado?: string; // Chave legada NMUNCP
  nome: string;
  uf: string;
  ugrhiCodigo: string;
  ugrhiNome: string;
  siglaLitoranea: string;
  conveniado: boolean;
  ativo: boolean;
}

// 6.1. AutoLab e Migração (US_038, US_041, US_042, US_043, US_044, US_045, US_046, US_094)
export type EtapaLote = 'RECEPCAO' | 'CONSISTENCIA' | 'CONVERSAO' | 'PROMOCAO' | 'CONCLUIDO';

export interface LoteImportacao {
  id: string;
  tipoExecucao: 'SOB_DEMANDA' | 'NOTURNA_PROGRAMADA';
  origem: string;
  contextoSolicitado: string;
  dataHora: string;
  etapaAtual: EtapaLote;
  recebidos: number;
  validos: number;
  promovidos: number;
  substituidos: number;
  inconsistencias: number;
  tempoProcessamento?: string;
  status: 'COM_RESSALVAS' | 'CONCLUIDO' | 'ERRO' | 'EM_PROCESSAMENTO';
  itensCarga?: ItemCargaLote[];
}

export interface ItemCargaLote {
  idRegistro: string;
  numeroCorporativo?: string;
  pontoCodigo: string;
  codigoAmostra: string;
  laudoCodigo: string;
  laudoSituacao: 'NOVO' | 'SUBSTITUTO' | 'REJEITADO';
  dataColetaReal: string;
  dataDomingoCalculado?: string;
  parametro: 'Enterococos' | 'Escherichia coli' | string;
  sinalOriginal?: '<' | '>' | '=' | '';
  valorRecebido: string;
  unidadeOrigem: string;
  valorPadrao: string;
  unidadePadrao: string;
  // AGUARDANDO_SERVICO: serviço de validação indisponível — registro mantido pendente (não é inconsistência de dado)
  status: 'PROMOVIDO' | 'CONVERTIDO' | 'SEM_FATOR_CONVERSAO' | 'ERRO_PONTO' | 'CODIGO_COLETA_DESCONHECIDO' | 'AGUARDANDO_SERVICO';
  codigoInconsistencia?: string;
  etapaOcorrencia?: 'CONSISTENCIA' | 'CONVERSAO' | 'PROMOCAO';
  observacao?: string;
  reprocessavel?: boolean;
  // MD-07 / D08: Stage preserva payload bruto e hash para idempotência e reprocessamento
  payloadBruto?: string;
  hashPayload?: string;
}

export interface RegraConversaoUnidade {
  id: string;
  versao?: number; // D09 / MD-12: versão de conversão referenciada pelo resultado
  parametro: string;
  unidadeOrigem: string;
  unidadePadrao: string;
  fatorRegra: string; // Fórmula gravada - não editável após criação (BAL-REF006)
  descricao: string;
  vigencia: string;
  ativo: boolean;
}

export interface DicionarioInconsistencia {
  codigo: string;
  etapa: 'RECEPCAO' | 'CONSISTENCIA' | 'CONVERSAO' | 'PROMOCAO';
  descricao: string;
  naturezaCausa: string;
  acaoEsperada: string;
  identificadorReprocessamento: string;
  observacaoTecnica: string;
  ativo: boolean;
}

export interface TipoColeta {
  codigo: string;
  descricao: string;
  origem: string;
  ativo: boolean;
}

// MD-03 / R02: Snapshot histórico cadastral do ponto (TB_PontoHistBaln)
export interface PontoHistoricoItem {
  versaoCadastral: number;
  dataRegistro: string;
  nomeReferencia: string;
  periodicidade: 'Semanal' | 'Mensal';
  localReferenciaColeta: string;
  ativo: boolean;
  motivo?: string;
}

// 6.2. Pontos, Praias e Grupos (US_001 a US_011, US_047 a US_049, US_093)
export interface PontoBalneabilidade {
  numeroCorporativoInfoAguas: string; // Chave corporativa InfoÁguas / AutoLab (BAL-REF001, BAL-REF014)
  codigo: string; // Código inteligente (apresentação)
  sequencial: number;
  distanciaExtremoNorte: number; // metros
  nomeReferencia: string;
  ugrhi: string;
  municipio: string;
  praia: string;
  periodicidade: 'Semanal' | 'Mensal';
  localReferenciaColeta: string;
  tipoCoordenada: 'LAT_LONG' | 'UTM';
  fusoUtm?: '22' | '23';
  datum: 'SIRGAS 2000';
  coordenadas: {
    latitude: number;
    longitude: number;
    utmX: string;
    utmY: string;
  };
  dataCadastro: string;
  classificacaoAtual: ClassificacaoBalneabilidade;
  subcategoriaAtual?: SubcategoriaSemanal;
  boletimPublicacaoRef?: string;
  ultimoIndicador?: string;
  grupos: string[];
  ativo: boolean;
  usadoEmBoletimAnterior?: boolean;
  versaoCadastral?: number; // MD-03: versão cadastral corrente
  historicoCadastral?: PontoHistoricoItem[]; // TB_PontoHistBaln
  ultimoEnvioAutoLab?: {
    dataHora: string;
    situacao: 'SUCESSO' | 'FALHA' | 'PENDENTE';
    detalhe: string;
  };
}

export interface PraiaDicionario {
  id: string;
  nome: string;
  sigla: string; // Imutável após inclusão (BAL-REF023)
  extensaoMetros: number;
  municipios: string[]; // Múltiplos municípios (BAL-REF023)
  municipio: string; // Compatibilidade exibição principal
  pontosCount: number;
  ativo: boolean;
}

export interface GrupoFuncional {
  id: string;
  nome: string;
  descricaoRegra: string;
  apresentaNoBoletim: boolean;
  consideraResultado1Ausencia: boolean;
  geraDataDomingo: boolean; // Aplica-se à migração AutoLab, não à entrada manual (BAL-REF024)
  grupoExclusivo: boolean;
  motivoCriacao: string;
  dataInicial: string;
  dataFinal?: string;
  pontosCount: number;
  corTag?: string;
}

export interface VinculoPontoGrupo {
  id: string;
  pontoCodigo: string;
  grupoNome: string;
  inicioVigencia: string;
  fimVigencia?: string;
  motivo?: string;
  diasColetaIntensificada?: string[];
  situacao: 'VIGENTE' | 'ENCERRADO';
}

// 6.3. Laboratórios e Resultados (US_006 a US_008, US_039, US_040, US_050, US_051)
export interface ResultadoAmostra {
  id: string;
  versao?: number; // R05 / MD-05: versão do resultado (correções criam nova versão sem sobrescrever)
  resultadoAnteriorId?: string; // R05 / MD-05: referência à versão anterior
  codigoAmostra: string;
  pontoCodigo: string;
  dataHoraColeta: string;
  dataDomingoCalculado?: string;
  dataInclusao: string;
  origem: 'AutoLab' | 'Conveniado' | 'Manual_CETESB';
  laboratorio: string;
  parametro: string;
  sinalResultado: '<' | '>' | '=' | ''; // Sinal separado do valor numérico (BAL-REF087)
  resultadoValor: number;
  resultadoTextual?: string; // D07: resultado textual (ex: bandeira/ocorrência) suportado quando a origem exigir
  valorOriginal?: string;
  unidadeOriginal?: string; // D07 / MD-05: unidade original preservada separada da padrão
  unidade: string;
  laudoCodigo: string;
  laudosPdf: string[]; // Um ou mais PDFs para conveniados (BAL-REF020)
  laudoPdfUrl?: string;
  tipoColetaCodigo?: string; // Entrada CETESB (US_040)
  ordemServico?: string; // Entrada CETESB (US_040)
  situacao: 'VALIDO' | 'REVISAR' | 'DUPLICADO' | 'CORRIGIDO';
  usadoEmBoletim?: boolean; // R05: preserva resultado antigo usado em boletins
  justificativaCorrecao?: string;
  corrigidoPor?: string;
  dataCorrecao?: string;
}

export interface LaboratorioConveniado {
  id: string;
  nome: string;
  cnpj?: string; // Opcional (não substitui campos do requisito)
  municipio: string;
  email: string;
  telefone: string;
  diasColeta: string[]; // Ex: ['Terça', 'Sexta']
  detalhamentoConvenio: string;
  acordoVigencia: string;
  status: 'Ativo' | 'Inativo';
}

// 6.4. Bandeiras, Mastros, Operadora e Estoque (US_012 a US_014, US_062 a US_067)
export interface EmpresaOperadora {
  id: string;
  nome: string;
  emails: string[]; // Múltiplos e-mails (BAL-016.02)
  telefone1: string; // Com DDD
  telefone2?: string; // Com DDD
  situacao: 'Ativo' | 'Inativo'; // Somente uma empresa ativa (RNF014)
  dataInicio?: string;
  dataFim?: string;
}

export interface EstoqueBandeiras {
  empresaId: string;
  empresaNome: string;
  bandeirasVerdes: number;
  bandeirasVermelhas: number;
  mastros: number;
  limiteMinimoBandeira: number; // Padrão documental 50
  limiteMinimoMastro: number; // Padrão documental 10
  vigenciaLimite?: string; // D16 / MD-09: limites versionados por operadora e vigência
  ultimaAtualizacao: string;
  atualizadoPor: string;
  historicoPosicoes?: Array<{
    dataHora: string;
    bandeirasVerdes: number;
    bandeirasVermelhas: number;
    mastros: number;
    atualizadoPor: string;
  }>;
}

export interface InformacaoAdicionalSinalizacao {
  id: string;
  pontoCodigo: string;
  conteudo: string;
  origem: 'CETESB' | 'AutoLab';
  dataRegistro: string;
  justificativa?: string;
  usuario: string;
  incluidaNaPlanilha: boolean;
}

export interface ControleBandeiraPonto {
  pontoCodigo: string;
  pontoNome: string;
  boletimUltimoPublicadoCodigo: string;
  boletimUltimoPublicadoData: string;
  bandeiraUltimoBoletim: CorBandeira;
  ultimaFichaAutoLabData?: string;
  bandeiraFichaAutoLab?: CorBandeira | 'SEM_FICHA';
  bandeiraAtual: CorBandeira;
  bandeiraEsperada: CorBandeira;
  operadorResponsavel: string;
  estadoMastro: 'OK' | 'Em manutenção' | 'Danificado' | 'Ausente';
  ultimaAcaoDataHora: string;
  divergente: boolean;
  informacaoAdicional?: string;
}

export interface RetornoTrocaBandeira {
  id: string;
  planilhaCodigo: string;
  boletimCodigo: string;
  empresaOperadora: string;
  pontoCodigo: string;
  bandeiraTrocada: boolean | null; // R17: ausência de retorno é null; false exige motivoNaoTroca obrigatório
  novaBandeira?: CorBandeira;
  mastroSubstituido: boolean;
  estadoMastro: 'OK' | 'Em manutenção' | 'Danificado' | 'Ausente';
  motivoNaoTroca?: string;
  dataEnvioPlanilha: string;
  dataRecebimentoPlanilha?: string;
  dataExecucaoRetorno: string;
  prazo24hExcedido?: boolean;
  observacao?: string;
}

export interface PlanilhaTrocas {
  codigo: string;
  boletimCodigo: string;
  boletimVersao: number;
  empresaOperadora: string;
  emailsDestino: string[];
  dataGeracao: string;
  dataEnvio?: string;
  status: 'PENDENTE_ENVIO' | 'ENVIADA' | 'SEM_TROCAS_NOTIFICADA' | 'FALHA_ENVIO';
  informacoesAdicionaisIds?: string[]; // MD-09: vínculo explícito TB_PlanInfoSinalBaln
  itens: {
    pontoCodigo: string;
    pontoNome: string;
    municipio: string;
    corAnterior: CorBandeira;
    corNova: CorBandeira;
    motivo: string;
    estadoMastro: string;
    informacaoAdicional?: string;
  }[];
}

// 6.5. Padrões Legais, Critérios OMS/Anuais e Memória de Cálculo (US_015 a US_029, US_054, US_055)
export interface PadraoLegalItem {
  id: string;
  numCritAplic?: string; // MD-04 / R09: identidade de versão imutável TB_CritAplicBaln
  versao?: number;
  tipo: 'MENSAL' | 'SEMANAL';
  parametro: string;
  unidadePadrao: string;
  sinal: '<' | '<=' | '>' | '>=' | '=';
  valorReferencia: number;
  percentualCincoColetas?: number; // Apenas Semanal
  correspondeUltimaColeta?: boolean; // Apenas Semanal
  categoria: string; // MD-01: TB_CatgBaln
  categoriaSigla: string;
  subcategoria: string;
  subcategoriaSigla: string;
  descritivoLegislacao: string;
  vigenciaInicial: string;
  vigenciaFinal?: string;
  ativo: boolean;
}

export interface CriterioOmsItem {
  id: string;
  numCritAplic?: string; // MD-04 / R09: versão imutável
  versao?: number;
  descricao: string;
  parametro: string;
  unidade: string;
  sinalInicial: '>' | '>=' | '<' | '<=';
  valorInicial: number;
  sinalFinal?: '<' | '<=' | '>' | '>=';
  valorFinal?: number;
  classificacaoOms: string;
  vigenciaInicial: string;
  vigenciaFinal?: string;
  conflitoFaixaPendente?: boolean;
}

export interface CriterioAnualItem {
  id: string;
  numCritAplic?: string; // MD-04 / R09: versão imutável
  versao?: number;
  periodicidade: 'MENSAL' | 'SEMANAL';
  descricao: string;
  classificacaoAnual: 'EXCELENTE' | 'BOA' | 'REGULAR' | 'IMPROPRIA' | 'MUITO_BOA' | 'SATISFATORIA';
  parametro?: string; // Mensal
  unidade?: string; // Mensal
  sinalValor?: string; // Mensal
  categoriaLegal?: string; // Semanal
  subcategoriaLegal?: string; // Semanal
  faixaPercentualMin: number;
  faixaPercentualMax: number;
  vigenciaInicial: string;
  vigenciaFinal?: string;
}

export interface LeituraSemanaCalculo {
  semanaOrdem: number;
  dataColetaReal: string;
  dataDomingoCalculado?: string;
  dataColeta: string; // compatibilidade
  origem: 'AutoLab' | 'Conveniado' | 'Manual_CETESB';
  // MD-06 / R07: memória aceita resultado próprio, conveniado OU valor sintético 1 justificado (sem fabricar coleta)
  origemRegistro?: 'PROPRIO' | 'CONVENIADO' | 'SINTETICO_AUSENCIA';
  resultadoIdRef?: string;
  valorSintetico?: boolean;
  motivoSintetico?: string;
  sinal?: '<' | '>' | '=' | '';
  resultado: string;
  unidade: string;
  consideraNoCalculo: boolean;
  motivoExclusao?: string;
}

export interface MemoriaCalculoPonto {
  pontoCodigo: string;
  boletimCodigoRef?: string;
  periodicidade: 'Semanal' | 'Mensal';
  criterioVigente: string;
  numCritAplic?: string; // MD-04 / R07: referência concreta do critério aplicado
  versaoMotor?: string; // R07: versão do motor de cálculo
  qtdAmostrasElegiveis?: number; // R08: contagem de amostras elegíveis distintas
  leituras: LeituraSemanaCalculo[];
  mediaGeometrica: number;
  percentil95: number;
  resultadoFinal: ClassificacaoBalneabilidade;
  subcategoriaSemanal?: SubcategoriaSemanal;
  justificativaRegra: string;
  encaminhamentoRevisao?: {
    status: 'PENDENTE_REVISAO' | 'APROVADO' | 'CORRECAO_SOLICITADA';
    destinoCorrecao?: 'DADO_AMOSTRA' | 'GRUPO_VINCULO' | 'CRITERIO_PADRAO';
    observacaoTecnica?: string;
    revisor?: string;
    dataHora?: string;
  };
}

// 6.6. Boletins, Checklist e Canais (US_030, US_056 a US_061, US_068 a US_074)
export interface Boletim {
  codigo: string;
  tipo: TipoBoletim;
  periodo: string;
  periodoProprio?: string;
  periodoConveniado?: string;
  periodoIntensificado?: string;
  totalPontos: number;
  pontosRecalculados?: string[];
  pontosPreservadosCount?: number;
  // R12 / D11: pontos preservados mantêm classificação do último boletim válido de qualquer tipo
  pontosOrigemPreservada?: Array<{
    pontoCodigo: string;
    boletimOrigemCodigo: string;
    tipoOrigem: TipoBoletim;
  }>;
  revisaoNumero: number;
  status: 'RASCUNHO' | 'EM_REVISAO' | 'PROGRAMADO' | 'PUBLICADO' | 'SUBSTITUIDO';
  solicitante: string;
  motivo?: string;
  justificativaReemissao?: string;
  boletimOriginalCodigo?: string;
  boletimSubstitutoCodigo?: string;
  dataGeracao: string;
  dataProgramada?: string;
  dataPublicacao?: string;
  pdfOficialArquivo?: string;
  resumoContagem?: {
    proprias: number;
    improprias: number;
    semClassificacao: number;
  };
}

export interface ItemChecklistPublicacao {
  ordem: number;
  titulo: string;
  responsavel?: string;
  horarioVerificacao?: string;
  anteriorAPublicacao: boolean;
  bloqueante: boolean; // Pendente decisão VAL-009 (proposta demonstrada)
  status: 'OK' | 'PENDENTE' | 'BLOQUEADO' | 'ALERTA';
  descricaoPendencia?: string;
}

export interface CanalExternoStatus {
  id: string;
  nome: 'Mapa da Qualidade das Praias' | 'Site / PDF' | 'APP' | 'Monitor de TV' | 'Rede social' | 'E-mail / destinatários';
  boletimCodigo?: string;
  boletimVersao?: number;
  status: 'AGUARDANDO_PUBLICACAO' | 'PROCESSANDO' | 'ATUALIZADO' | 'FALHA';
  ultimaSincronizacao: string;
  tentativas: number;
  chaveIdempotente?: string; // R13: reutilizada em retentativas de transporte
  confirmacaoExterna?: boolean; // R13 / D12: sucesso interno não confirma entrega externa
  detalheFalha?: string;
  evidenciaResumo?: string;
  evidenciaUrl?: string;
  entregasDestinatarios?: Array<{
    destinatario: string;
    status: 'CONFIRMADO' | 'PENDENTE' | 'FALHA';
    tentativaEm: string;
    evidencia?: string;
  }>;
}

// 6.7. Relatórios e Consolidados Anuais (US_074 a US_092)
export interface ConsolidadoAnual {
  ano: number;
  versao?: number; // R14 / MD-10: ano pode ter versões; uma corrente (flgAtual)
  flgAtual?: boolean;
  origem: 'SISTEMA' | 'QUALIPRAIA_HISTORICO';
  ultimoConsolidado: boolean;
  status: 'CONSOLIDADO' | 'EM_PROCESSAMENTO' | 'FALHA';
  dataGeracao: string;
  solicitante: string;
  totalPontos: number;
  totalColetas: number;
  fontesBoletins?: string[]; // TB_ConsolFonteBaln (exclui boletins substituídos)
  criteriosUtilizados?: string[]; // TB_ConsolCritBaln
  observacaoHistorica?: string;
}

export interface RelatorioItem {
  codigo: string;
  titulo: string;
  descricao: string;
  categoria: string;
  frequencia: string;
  acessoRestrito?: boolean;
}

// 6.8. Comunicações, Avisos e Destinatários (US_031 a US_035, US_037)
export interface AvisoCiclo {
  id: string;
  titulo: string;
  detalhe: string;
  dataHora: string;
  dataIso: string; // para ordenação decrescente e filtro por intervalo
  tipo: 'Alerta' | 'Inconsistência' | 'Informação';
  origemModulo: 'ESTOQUE' | 'AUTOLAB' | 'PREPARACAO' | 'BANDEIRAS' | 'CANAIS';
  entidadeRelacionada?: string;
  rotaDestino?: SubRotaBalneabilidade;
  status: 'Pendente' | 'Em acompanhamento' | 'Resolvido';
}

export interface CidadaoInscrito {
  id: string;
  nome: string;
  email: string;
  municipio: string;
  uf: string;
  municipioPraia: string;
  boletimSolicitado: string; // Ex: 'Todos os tipos' | 'Semanal' | ...
  situacao: 'Ativo' | 'Inativo' | 'Pendente';
  dataCadastro: string;
}

export interface InstituicaoInscrita {
  id: string;
  orgao: string;
  responsavel: string;
  email: string;
  municipio: string;
  uf: string;
  escopoAviso: string;
  situacao: 'Ativo' | 'Inativo' | 'Pendente';
  dataCadastro: string;
}

// 6.9. Segurança e Auditoria (US_036)
export interface PerfilPermissao {
  perfil: string;
  importarEditar: boolean;
  publicar: boolean;
  admCadastros: boolean;
}

export interface RegistroAuditoriaBalneabilidade {
  id: string;
  dataHora: string;
  usuario: string;
  modulo: 'Balneabilidade' | 'InfoÁguas' | 'Integrações' | 'Publicação' | 'SICACS';
  funcionalidade: string;
  acao: string;
  entidade: string;
  valorAnterior?: string; // BAL-REF016: obrigatório na mudança de situação do ponto
  valorNovo?: string;
  resultadoIntegracao?: 'SUCESSO' | 'FALHA' | 'PARCIAL' | 'N/A';
  detalheMotivo: string;
}

export type SubRotaBalneabilidade =
  | 'visao-geral'
  | 'autolab-migracao'
  | 'pontos'
  | 'praias-grupos'
  | 'laboratorios-resultados'
  | 'bandeiras-mastros'
  | 'padroes-calculos'
  | 'boletins'
  | 'relatorios-consultas'
  | 'relatorios-balneabilidade'
  | 'checklist-publicacao'
  | 'comunicacoes-avisos'
  | 'canais-externos'
  | 'seguranca-auditoria';
