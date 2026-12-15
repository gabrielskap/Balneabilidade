import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import { formatSpecText } from '../utils/specRefs';
import type {
  SubRotaBalneabilidade,
  PerfilUsuario,
  SicacsSessionState,
  MunicipioLitoraneoRef,
  PontoBalneabilidade,
  LoteImportacao,
  RegraConversaoUnidade,
  DicionarioInconsistencia,
  TipoColeta,
  PraiaDicionario,
  GrupoFuncional,
  VinculoPontoGrupo,
  ResultadoAmostra,
  LaboratorioConveniado,
  EmpresaOperadora,
  EstoqueBandeiras,
  InformacaoAdicionalSinalizacao,
  ControleBandeiraPonto,
  RetornoTrocaBandeira,
  PlanilhaTrocas,
  PadraoLegalItem,
  CriterioOmsItem,
  CriterioAnualItem,
  MemoriaCalculoPonto,
  Boletim,
  ItemChecklistPublicacao,
  CanalExternoStatus,
  ConsolidadoAnual,
  RelatorioItem,
  AvisoCiclo,
  CidadaoInscrito,
  InstituicaoInscrita,
  PerfilPermissao,
  RegistroAuditoriaBalneabilidade,
  TipoBoletim,
} from '../types/balneabilidade';
import {
  mockMunicipiosLitoraneos,
  mockPontosBalneabilidade,
  mockLotesImportacao,
  mockRegrasConversao,
  mockDicionarioInconsistencias,
  mockTiposColeta,
  mockPraiasDicionario,
  mockGruposFuncionais,
  mockVinculosPontoGrupo,
  mockResultadosAmostras,
  mockLaboratoriosConveniados,
  mockEmpresasOperadoras,
  mockEstoqueInicial,
  mockInformacoesAdicionais,
  mockControleBandeiras,
  mockRetornosTrocas,
  mockPlanilhaTrocasInicial,
  mockPadroesLegais,
  mockCriteriosOms,
  mockCriteriosAnuais,
  mockMemoriaCalculo,
  mockBoletins,
  mockChecklistItems,
  mockCanaisExternos,
  mockConsolidadosAnuais,
  mockRelatoriosLista,
  mockAvisosCiclo,
  mockCidadaosInscritos,
  mockInstituicoesInscritas,
  mockPerfisPermissao,
  mockAuditoriaBalneabilidade,
} from '../mocks/balneabilidadeData';

interface BalneabilidadeContextType {
  // Exibição discreta de referências de especificação (US_xxx, BAL-REF, avisos)
  showSpecRefs: boolean;
  toggleSpecRefs: () => void;
  spec: (text: string) => string;

  // Navegação e Seleção Compartilhada (EST-001)
  activeSubRoute: SubRotaBalneabilidade;
  setActiveSubRoute: (route: SubRotaBalneabilidade) => void;
  selectedBoletimCodigo: string;
  setSelectedBoletimCodigo: (codigo: string) => void;
  selectedPontoCodigo: string;
  setSelectedPontoCodigo: (codigo: string) => void;
  selectedLoteId: string;
  setSelectedLoteId: (id: string) => void;

  // Sessão SICACS (EST-002)
  session: SicacsSessionState;
  switchPerfil: (perfil: PerfilUsuario) => void;
  simulateSessionExpired: () => void;
  renewSicacsSession: () => void;
  canPerform: (operacao: string) => boolean;

  // Referências Banco Único
  municipiosLitoraneos: MunicipioLitoraneoRef[];

  // Pontos & AutoLab US_093
  pontos: PontoBalneabilidade[];
  adicionarPonto: (ponto: PontoBalneabilidade) => { ok: boolean; error?: string };
  atualizarPonto: (ponto: PontoBalneabilidade) => void;
  reprocessarEnvioPontoAutoLab: (pontoCodigo: string) => void;

  // Lotes & Consistência
  lotesImportacao: LoteImportacao[];
  adicionarLote: (lote: LoteImportacao) => void;
  reprocessarLote: (loteId: string) => void;
  regrasConversao: RegraConversaoUnidade[];
  adicionarRegraConversao: (regra: RegraConversaoUnidade) => void;
  alterarSituacaoRegraConversao: (id: string, ativo: boolean) => void;
  dicionarioInconsistencias: DicionarioInconsistencia[];
  tiposColeta: TipoColeta[];

  // Praias & Grupos
  praias: PraiaDicionario[];
  adicionarPraia: (praia: PraiaDicionario) => void;
  atualizarPraia: (praia: PraiaDicionario) => void;
  gruposFuncionais: GrupoFuncional[];
  adicionarGrupo: (grupo: GrupoFuncional) => void;
  atualizarGrupo: (grupo: GrupoFuncional) => void;
  vinculosPontoGrupo: VinculoPontoGrupo[];
  adicionarVinculo: (vinculo: VinculoPontoGrupo) => void;
  atualizarVinculo: (vinculo: VinculoPontoGrupo) => void;
  encerrarVinculo: (id: string, fimVigencia: string, motivo?: string) => void;

  // Laboratórios & Resultados
  resultadosAmostras: ResultadoAmostra[];
  adicionarResultado: (amostra: ResultadoAmostra) => void;
  corrigirResultadoConveniado: (id: string, novoValor: number, novoSinal: '<' | '>' | '=' | '', justificativa: string) => void;
  laboratoriosConveniados: LaboratorioConveniado[];
  adicionarLaboratorio: (lab: LaboratorioConveniado) => void;
  atualizarLaboratorio: (lab: LaboratorioConveniado) => void;

  // Operadora, Estoque, Bandeiras & Planilha
  empresasOperadoras: EmpresaOperadora[];
  adicionarEmpresaOperadora: (empresa: EmpresaOperadora) => { ok: boolean; error?: string };
  atualizarEmpresaOperadora: (empresa: EmpresaOperadora) => { ok: boolean; error?: string };
  estoque: EstoqueBandeiras;
  atualizarEstoque: (verdes: number, vermelhas: number, mastros: number) => void;
  informacoesAdicionais: InformacaoAdicionalSinalizacao[];
  adicionarInformacaoAdicional: (info: Omit<InformacaoAdicionalSinalizacao, 'id' | 'dataRegistro' | 'usuario'>) => void;
  controleBandeiras: ControleBandeiraPonto[];
  divergenciasCount: number;
  retornosTrocas: RetornoTrocaBandeira[];
  registrarRetornoTroca: (retorno: Omit<RetornoTrocaBandeira, 'id'>) => void;
  planilhaTrocas: PlanilhaTrocas;
  gerarPlanilhaTrocas: (boletimCodigo: string) => void;
  enviarPlanilhaTrocas: (simularFalha?: boolean) => void;

  // Padrões, Critérios e Memória de Cálculo
  padroesLegais: PadraoLegalItem[];
  adicionarPadraoLegal: (item: PadraoLegalItem) => { ok: boolean; error?: string };
  atualizarPadraoLegal: (item: PadraoLegalItem) => void;
  criteriosOms: CriterioOmsItem[];
  adicionarCriterioOms: (item: CriterioOmsItem) => void;
  atualizarCriterioOms: (item: CriterioOmsItem) => void;
  criteriosAnuais: CriterioAnualItem[];
  adicionarCriterioAnual: (item: CriterioAnualItem) => void;
  atualizarCriterioAnual: (item: CriterioAnualItem) => void;
  memoriaCalculo: Record<string, MemoriaCalculoPonto>;
  encaminharRevisaoTecnica: (
    pontoCodigo: string,
    destinoCorrecao: 'DADO_AMOSTRA' | 'GRUPO_VINCULO' | 'CRITERIO_PADRAO',
    observacaoTecnica: string
  ) => void;
  aprovarRevisaoTecnica: (pontoCodigo: string) => void;
  isRecalculating: boolean;
  reprocessarCalculos: () => Promise<void>;

  // Boletins, Checklist & Canais
  boletins: Boletim[];
  adicionarBoletim: (payload: {
    tipo: TipoBoletim;
    periodo: string;
    periodoProprio?: string;
    periodoConveniado?: string;
    periodoIntensificado?: string;
    motivo: string;
    pontosRecalculados?: string[];
  }) => Boletim;
  reemitirBoletim: (payload: {
    boletimOriginalCodigo: string;
    justificativa: string;
    pontosSelecionados?: string[];
  }) => Boletim | null;
  checklistsPorBoletim: Record<string, ItemChecklistPublicacao[]>;
  checklistItems: ItemChecklistPublicacao[];
  atualizarChecklistItem: (boletimCodigo: string, item: ItemChecklistPublicacao) => void;
  adicionarChecklistItem: (boletimCodigo: string, titulo: string, anteriorAPublicacao: boolean, bloqueante: boolean) => void;
  canPublish: boolean;
  solicitarPublicacao: (boletimCodigo?: string) => boolean;
  programarPublicacao: (boletimCodigo: string, dataProgramada: string) => void;
  canaisExternos: CanalExternoStatus[];
  reprocessarCanal: (canalId: string, simularFalha?: boolean) => void;

  // Consolidados Anuais, Avisos, Destinatários & Auditoria
  consolidadosAnuais: ConsolidadoAnual[];
  gerarConsolidadoAnual: (ano: number, regerar?: boolean) => void;
  relatorios: RelatorioItem[];
  avisosCiclo: AvisoCiclo[];
  atualizarStatusAviso: (id: string, status: AvisoCiclo['status']) => void;
  cidadaosInscritos: CidadaoInscrito[];
  adicionarCidadao: (cidadao: Omit<CidadaoInscrito, 'id' | 'dataCadastro'>) => void;
  atualizarCidadao: (cidadao: CidadaoInscrito) => void;
  instituicoesInscritas: InstituicaoInscrita[];
  adicionarInstituicao: (inst: Omit<InstituicaoInscrita, 'id' | 'dataCadastro'>) => void;
  atualizarInstituicao: (inst: InstituicaoInscrita) => void;
  perfisPermissao: PerfilPermissao[];
  auditoria: RegistroAuditoriaBalneabilidade[];
  adicionarAuditoria: (
    acao: string,
    entidade: string,
    detalheMotivo: string,
    extras?: Partial<Pick<RegistroAuditoriaBalneabilidade, 'modulo' | 'funcionalidade' | 'valorAnterior' | 'valorNovo' | 'resultadoIntegracao'>>
  ) => void;
  noticeMessage: string | null;
  setNoticeMessage: (msg: string | null) => void;
  showToast: (msg: string) => void;
}

const BalneabilidadeContext = createContext<BalneabilidadeContextType | undefined>(undefined);

const PROFILE_PRESETS: Record<PerfilUsuario, Omit<SicacsSessionState, 'sessionExpired'>> = {
  CETESB: {
    authenticated: true,
    perfil: 'CETESB',
    usuarioNome: 'Renato Silveira (Técnico CETESB)',
    usuarioEmail: 'renato.silveira@cetesb.sp.gov.br',
    organizacao: 'CETESB — Diretoria de Controle Ambiental',
  },
  LABORATORIO: {
    authenticated: true,
    perfil: 'LABORATORIO',
    usuarioNome: 'Dra. Patrícia Lima (Lab Unisanta)',
    usuarioEmail: 'balneabilidade@unisanta.br',
    organizacao: 'Lab Conveniado Unisanta - Ecotoxicologia',
    municipioEscopo: 'Santos',
    laboratorioId: 'LAB-03',
  },
  OPERADORA: {
    authenticated: true,
    perfil: 'OPERADORA',
    usuarioNome: 'Carlos Mendes (Sinaliza Litoral)',
    usuarioEmail: 'operacao@sinalizalitoral.com.br',
    organizacao: 'Sinaliza Litoral Engenharia e Serviços Ltda.',
  },
  PUBLICO: {
    authenticated: false,
    perfil: 'PUBLICO',
    usuarioNome: 'Cidadão / Acesso Público',
    usuarioEmail: 'publico@portal.sp.gov.br',
    organizacao: 'Portal Público de Balneabilidade',
  },
};

function nowFormatted(): string {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const BalneabilidadeProvider: React.FC<{
  children: React.ReactNode;
  initialSubRoute?: SubRotaBalneabilidade;
  onNavigateSubRoute?: (route: SubRotaBalneabilidade) => void;
}> = ({ children, initialSubRoute = 'visao-geral', onNavigateSubRoute }) => {
  // Referências técnicas nunca são exibidas ao usuário final: o texto é sempre saneado.
  const showSpecRefs = false;
  const toggleSpecRefs = useCallback(() => undefined, []);
  const spec = useCallback((text: string) => formatSpecText(text), []);

  const [activeSubRouteState, setActiveSubRouteState] = useState<SubRotaBalneabilidade>(initialSubRoute);
  const activeSubRoute = activeSubRouteState;

  const setActiveSubRoute = useCallback(
    (route: SubRotaBalneabilidade) => {
      setActiveSubRouteState(route);
      onNavigateSubRoute?.(route);
    },
    [onNavigateSubRoute]
  );

  // Sessão SICACS
  const [session, setSession] = useState<SicacsSessionState>({
    ...PROFILE_PRESETS.CETESB,
    sessionExpired: false,
  });

  // Seleção compartilhada entre telas globais e módulo (EST-001)
  const [selectedBoletimCodigo, setSelectedBoletimCodigo] = useState<string>('SEM-2026-42');
  const [selectedPontoCodigo, setSelectedPontoCodigo] = useState<string>('ST-001');
  const [selectedLoteId, setSelectedLoteId] = useState<string>('L-2026-041');

  const [municipiosLitoraneos] = useState<MunicipioLitoraneoRef[]>(mockMunicipiosLitoraneos);
  const [pontos, setPontos] = useState<PontoBalneabilidade[]>(mockPontosBalneabilidade);
  const [lotesImportacao, setLotesImportacao] = useState<LoteImportacao[]>(mockLotesImportacao);
  const [regrasConversao, setRegrasConversao] = useState<RegraConversaoUnidade[]>(mockRegrasConversao);
  const [dicionarioInconsistencias] = useState<DicionarioInconsistencia[]>(mockDicionarioInconsistencias);
  const [tiposColeta] = useState<TipoColeta[]>(mockTiposColeta);
  const [praias, setPraias] = useState<PraiaDicionario[]>(mockPraiasDicionario);
  const [gruposFuncionais, setGruposFuncionais] = useState<GrupoFuncional[]>(mockGruposFuncionais);
  const [vinculosPontoGrupo, setVinculosPontoGrupo] = useState<VinculoPontoGrupo[]>(mockVinculosPontoGrupo);
  const [resultadosAmostras, setResultadosAmostras] = useState<ResultadoAmostra[]>(mockResultadosAmostras);
  const [laboratoriosConveniados, setLaboratoriosConveniados] = useState<LaboratorioConveniado[]>(mockLaboratoriosConveniados);
  const [empresasOperadoras, setEmpresasOperadoras] = useState<EmpresaOperadora[]>(mockEmpresasOperadoras);
  const [estoque, setEstoque] = useState<EstoqueBandeiras>(mockEstoqueInicial);
  const [informacoesAdicionais, setInformacoesAdicionais] = useState<InformacaoAdicionalSinalizacao[]>(mockInformacoesAdicionais);
  const [controleBandeiras, setControleBandeiras] = useState<ControleBandeiraPonto[]>(mockControleBandeiras);
  const [retornosTrocas, setRetornosTrocas] = useState<RetornoTrocaBandeira[]>(mockRetornosTrocas);
  const [planilhaTrocas, setPlanilhaTrocas] = useState<PlanilhaTrocas>(mockPlanilhaTrocasInicial);
  const [padroesLegais, setPadroesLegais] = useState<PadraoLegalItem[]>(mockPadroesLegais);
  const [criteriosOms, setCriteriosOms] = useState<CriterioOmsItem[]>(mockCriteriosOms);
  const [criteriosAnuais, setCriteriosAnuais] = useState<CriterioAnualItem[]>(mockCriteriosAnuais);
  const [memoriaCalculo, setMemoriaCalculo] = useState<Record<string, MemoriaCalculoPonto>>(mockMemoriaCalculo);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [boletins, setBoletins] = useState<Boletim[]>(mockBoletins);
  const [checklistsPorBoletim, setChecklistsPorBoletim] = useState<Record<string, ItemChecklistPublicacao[]>>({
    'SEM-2026-42': mockChecklistItems,
  });
  const [canaisExternos, setCanaisExternos] = useState<CanalExternoStatus[]>(mockCanaisExternos);
  const [consolidadosAnuais, setConsolidadosAnuais] = useState<ConsolidadoAnual[]>(mockConsolidadosAnuais);
  const [relatorios] = useState<RelatorioItem[]>(mockRelatoriosLista);
  const [avisosCiclo, setAvisosCiclo] = useState<AvisoCiclo[]>(() =>
    mockAvisosCiclo.map((a) => ({ ...a, titulo: formatSpecText(a.titulo), detalhe: formatSpecText(a.detalhe) }))
  );
  const [cidadaosInscritos, setCidadaosInscritos] = useState<CidadaoInscrito[]>(mockCidadaosInscritos);
  const [instituicoesInscritas, setInstituicoesInscritas] = useState<InstituicaoInscrita[]>(mockInstituicoesInscritas);
  const [perfisPermissao] = useState<PerfilPermissao[]>(mockPerfisPermissao);
  const [auditoria, setAuditoria] = useState<RegistroAuditoriaBalneabilidade[]>(() =>
    mockAuditoriaBalneabilidade.map((r) => ({
      ...r,
      funcionalidade: formatSpecText(r.funcionalidade),
      acao: formatSpecText(r.acao),
      detalheMotivo: formatSpecText(r.detalheMotivo),
    }))
  );
  const [noticeMessage, setNoticeMessageRaw] = useState<string | null>(null);
  const setNoticeMessage = useCallback((msg: string | null) => setNoticeMessageRaw(msg ? formatSpecText(msg) : msg), []);

  const showToast = useCallback((rawMsg: string) => {
    const msg = formatSpecText(rawMsg);
    setNoticeMessageRaw(msg);
    setTimeout(() => {
      setNoticeMessageRaw((prev) => (prev === msg ? null : prev));
    }, 6000);
  }, []);

  const adicionarAuditoria = useCallback(
    (
      acao: string,
      entidade: string,
      detalheMotivo: string,
      extras?: Partial<Pick<RegistroAuditoriaBalneabilidade, 'modulo' | 'funcionalidade' | 'valorAnterior' | 'valorNovo' | 'resultadoIntegracao'>>
    ) => {
      const novoRegistro: RegistroAuditoriaBalneabilidade = {
        id: `AUD-${Date.now().toString().slice(-5)}`,
        dataHora: nowFormatted(),
        usuario: session.usuarioEmail,
        modulo: extras?.modulo || 'Balneabilidade',
        funcionalidade: formatSpecText(extras?.funcionalidade || 'Operação do módulo'),
        acao: formatSpecText(acao),
        entidade,
        valorAnterior: extras?.valorAnterior,
        valorNovo: extras?.valorNovo,
        resultadoIntegracao: extras?.resultadoIntegracao || 'N/A',
        detalheMotivo: formatSpecText(detalheMotivo),
      };
      setAuditoria((prev) => [novoRegistro, ...prev]);
    },
    [session.usuarioEmail]
  );

  const switchPerfil = useCallback(
    (perfil: PerfilUsuario) => {
      const preset = PROFILE_PRESETS[perfil];
      setSession({ ...preset, sessionExpired: false });
      adicionarAuditoria(
        'Troca de contexto SICACS (Simulação)',
        `Perfil ${perfil}`,
        `Sessão alternada para ${preset.usuarioNome}.`,
        { modulo: 'SICACS', funcionalidade: 'Autenticação / Autorização' }
      );
      showToast(`Contexto SICACS alterado para: ${preset.usuarioNome}.`);
    },
    [adicionarAuditoria, showToast]
  );

  const simulateSessionExpired = useCallback(() => {
    setSession((prev) => ({ ...prev, sessionExpired: true, authenticated: false }));
  }, []);

  const renewSicacsSession = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      sessionExpired: false,
      authenticated: prev.perfil !== 'PUBLICO',
    }));
    showToast('Sessão SICACS renovada com sucesso.');
  }, [showToast]);

  const canPerform = useCallback(
    (operacao: string): boolean => {
      if (session.sessionExpired) return false;
      if (session.perfil === 'CETESB') return true;
      if (session.perfil === 'LABORATORIO') {
        return ['INCLUIR_RESULTADO_CONVENIADO', 'CONSULTAR_RESULTADOS'].includes(operacao);
      }
      if (session.perfil === 'OPERADORA') {
        return ['REGISTRAR_RETORNO_TROCA', 'ATUALIZAR_ESTOQUE', 'CONSULTAR_BANDEIRAS'].includes(operacao);
      }
      // PUBLICO
      return ['INSCRICAO_PUBLICA', 'CONSULTA_PUBLICA'].includes(operacao);
    },
    [session]
  );

  // Pontos
  // Inclusão de ponto: valida praia × município e sequencial único antes de gravar
  // complemento e vínculo inicial juntos (nunca cria ponto duplicado).
  const adicionarPonto = useCallback(
    (ponto: PontoBalneabilidade): { ok: boolean; error?: string } => {
      const praiaObj = praias.find((pr) => pr.nome === ponto.praia);
      if (!praiaObj || !(praiaObj.municipios.includes(ponto.municipio) || praiaObj.municipio === ponto.municipio)) {
        return {
          ok: false,
          error: `A praia ${ponto.praia} não pertence ao município ${ponto.municipio}. Selecione uma praia que faça parte da abrangência do município escolhido.`,
        };
      }
      const sequencialEmUso = pontos.some(
        (p) => p.municipio === ponto.municipio && p.praia === ponto.praia && p.sequencial === ponto.sequencial
      );
      if (sequencialEmUso || pontos.some((p) => p.codigo === ponto.codigo)) {
        return {
          ok: false,
          error: 'Outro usuário acabou de reservar este número sequencial para a mesma praia e município. Um novo número foi calculado — revise e salve novamente.',
        };
      }
      setPontos((prev) => [ponto, ...prev]);
      adicionarAuditoria(
        'Inclusão de ponto de Balneabilidade',
        `Ponto ${ponto.codigo} (${ponto.numeroCorporativoInfoAguas})`,
        `Ponto cadastrado em ${ponto.municipio} - ${ponto.praia} (SIRGAS 2000).`,
        { funcionalidade: 'Pontos de Balneabilidade (US_001)', resultadoIntegracao: 'SUCESSO' }
      );
      showToast(`Ponto de Balneabilidade ${ponto.codigo} cadastrado com sucesso (sem classificação publicada inicial).`);
      return { ok: true };
    },
    [praias, pontos, adicionarAuditoria, showToast]
  );

  const atualizarPonto = useCallback(
    (ponto: PontoBalneabilidade) => {
      const ts = nowFormatted();
      setPontos((prev) => {
        const anterior = prev.find((p) => p.codigo === ponto.codigo);
        if (anterior && anterior.ativo !== ponto.ativo) {
          adicionarAuditoria(
            'Mudança de situação do ponto',
            `Ponto ${ponto.codigo}`,
            `Situação alterada conforme US_001 / BAL-REF016.`,
            {
              funcionalidade: 'Pontos de Balneabilidade (US_001)',
              valorAnterior: anterior.ativo ? 'Ativo' : 'Inativo',
              valorNovo: ponto.ativo ? 'Ativo' : 'Inativo',
            }
          );
        } else {
          adicionarAuditoria(
            'Alteração de dados do ponto',
            `Ponto ${ponto.codigo}`,
            `Dados permitidos atualizados (município, praia, sequencial e distância preservados; histórico cadastral gravado).`,
            { funcionalidade: 'Pontos de Balneabilidade (US_001)' }
          );
        }
        return prev.map((p) => {
          if (p.codigo !== ponto.codigo) return p;
          // R02 / MD-03: Captura snapshot cadastral antes da alteração para reprodução histórica
          const versaoAtual = p.versaoCadastral || 1;
          const snapshot = {
            versaoCadastral: versaoAtual,
            dataRegistro: ts,
            nomeReferencia: p.nomeReferencia,
            periodicidade: p.periodicidade,
            localReferenciaColeta: p.localReferenciaColeta,
            ativo: p.ativo,
            motivo: p.ativo !== ponto.ativo ? 'Mudança de situação cadastral' : 'Atualização cadastral',
          };
          return {
            ...ponto,
            versaoCadastral: versaoAtual + 1,
            historicoCadastral: [snapshot, ...(p.historicoCadastral || [])],
          };
        });
      });
      showToast(`Ponto de Balneabilidade ${ponto.codigo} alterado com sucesso (histórico preservado).`);
    },
    [adicionarAuditoria, showToast]
  );

  const reprocessarEnvioPontoAutoLab = useCallback(
    (pontoCodigo: string) => {
      const ts = nowFormatted();
      setPontos((prev) =>
        prev.map((p) =>
          p.codigo === pontoCodigo
            ? {
                ...p,
                ultimoEnvioAutoLab: {
                  dataHora: ts,
                  situacao: 'SUCESSO',
                  detalhe: `Número corporativo ${p.numeroCorporativoInfoAguas} disponibilizado ao AutoLab.`,
                },
              }
            : p
        )
      );
      adicionarAuditoria(
        'Disponibilização de ponto ao AutoLab',
        `Ponto ${pontoCodigo}`,
        `Envio do número corporativo InfoÁguas ao serviço AutoLab concluído.`,
        { modulo: 'Integrações', funcionalidade: 'US_093 — Disponibilizar Pontos AutoLab', resultadoIntegracao: 'SUCESSO' }
      );
      showToast(`Ponto ${pontoCodigo} disponibilizado ao AutoLab com sucesso.`);
    },
    [adicionarAuditoria, showToast]
  );

  // Lotes AutoLab
  const adicionarLote = useCallback(
    (lote: LoteImportacao) => {
      setLotesImportacao((prev) => [lote, ...prev]);
      setSelectedLoteId(lote.id);
      adicionarAuditoria(
        lote.tipoExecucao === 'NOTURNA_PROGRAMADA' ? 'Carga noturna AutoLab' : 'Solicitação de carga AutoLab sob demanda',
        lote.id,
        `Recebidos: ${lote.recebidos}, Promovidos: ${lote.promovidos}, Inconsistências: ${lote.inconsistencias}.`,
        {
          modulo: 'Integrações',
          funcionalidade: 'US_038 / US_094 — Recebimento AutoLab',
          resultadoIntegracao: lote.inconsistencias > 0 ? 'PARCIAL' : 'SUCESSO',
        }
      );
      showToast(`Lote ${lote.id} processado (${lote.promovidos}/${lote.recebidos} promovidos).`);
    },
    [adicionarAuditoria, showToast]
  );

  const reprocessarLote = useCallback(
    (loteId: string) => {
      setLotesImportacao((prev) =>
        prev.map((lote) => {
          if (lote.id !== loteId) return lote;
          const itensAtualizados = (lote.itensCarga || []).map((item) => {
            if (item.status === 'SEM_FATOR_CONVERSAO') {
              const regra = regrasConversao.find(
                (r) => r.ativo && r.parametro === item.parametro && r.unidadeOrigem === item.unidadeOrigem
              );
              if (regra) {
                return {
                  ...item,
                  valorPadrao: item.valorRecebido,
                  status: 'PROMOVIDO' as const,
                  observacao: `Reprocessado e convertido pela regra ${regra.unidadeOrigem} → ${regra.unidadePadrao} (${regra.parametro}).`,
                };
              }
            }
            if (item.status === 'AGUARDANDO_SERVICO') {
              // Serviço voltou a responder: valida o ponto e promove (ou gera ocorrência identificável)
              const pontoExiste = pontos.some((p) => p.numeroCorporativoInfoAguas === item.numeroCorporativo || p.codigo === item.pontoCodigo);
              return pontoExiste
                ? { ...item, valorPadrao: item.valorRecebido, status: 'PROMOVIDO' as const, observacao: 'Validação concluída após o retorno do serviço; registro promovido.' }
                : { ...item, status: 'ERRO_PONTO' as const, observacao: 'Serviço respondeu: ponto não encontrado no cadastro corporativo.' };
            }
            if (item.status === 'ERRO_PONTO') {
              const pontoExiste = pontos.some((p) => p.numeroCorporativoInfoAguas === item.numeroCorporativo || p.codigo === item.pontoCodigo);
              if (pontoExiste) {
                return {
                  ...item,
                  valorPadrao: item.valorRecebido,
                  status: 'PROMOVIDO' as const,
                  observacao: 'Ponto localizado após complementação cadastral e promovido.',
                };
              }
            }
            return item;
          });
          const inconsistenciasRestantes = itensAtualizados.filter((i) => i.status !== 'PROMOVIDO').length;
          return {
            ...lote,
            itensCarga: itensAtualizados,
            inconsistencias: inconsistenciasRestantes,
            promovidos: lote.recebidos - inconsistenciasRestantes,
            status: inconsistenciasRestantes === 0 ? 'CONCLUIDO' : 'COM_RESSALVAS',
            etapaAtual: inconsistenciasRestantes === 0 ? 'CONCLUIDO' : 'PROMOCAO',
          };
        })
      );
      adicionarAuditoria(
        'Reprocessamento controlado de lote',
        loteId,
        'Nova conferência de consistência, conversão e promoção executada.',
        { modulo: 'Integrações', funcionalidade: 'US_046 — Reprocessamento de Inconsistências', resultadoIntegracao: 'SUCESSO' }
      );
      showToast(`Lote ${loteId} reprocessado com sucesso.`);
    },
    [regrasConversao, pontos, adicionarAuditoria, showToast]
  );

  const adicionarRegraConversao = useCallback(
    (regra: RegraConversaoUnidade) => {
      setRegrasConversao((prev) => [regra, ...prev]);
      adicionarAuditoria('Inclusão de conversão de unidade', regra.id, `${regra.parametro}: ${regra.unidadeOrigem} -> ${regra.unidadePadrao}`, {
        funcionalidade: 'US_043 — Conversão de Unidades',
      });
      showToast(`Conversão ${regra.unidadeOrigem} → ${regra.unidadePadrao} cadastrada.`);
    },
    [adicionarAuditoria, showToast]
  );

  const alterarSituacaoRegraConversao = useCallback(
    (id: string, ativo: boolean) => {
      setRegrasConversao((prev) => prev.map((r) => (r.id === id ? { ...r, ativo } : r)));
      adicionarAuditoria('Alteração de situação da conversão', id, `Situação alterada para ${ativo ? 'Ativo' : 'Inativo'} (fórmula preservada).`, {
        funcionalidade: 'US_044 — Alterar Situação de Conversão',
      });
      showToast(`Situação da conversão ${id} atualizada.`);
    },
    [adicionarAuditoria, showToast]
  );

  // Praias
  const adicionarPraia = useCallback(
    (praia: PraiaDicionario) => {
      setPraias((prev) => [praia, ...prev]);
      adicionarAuditoria('Inclusão de praia', `${praia.nome} (${praia.sigla})`, `Municípios: ${praia.municipios.join(', ')}.`, {
        funcionalidade: 'US_002 — Cadastrar Praias',
      });
      showToast(`Praia ${praia.nome} (${praia.sigla}) cadastrada com sucesso.`);
    },
    [adicionarAuditoria, showToast]
  );

  const atualizarPraia = useCallback(
    (praia: PraiaDicionario) => {
      setPraias((prev) => prev.map((p) => (p.id === praia.id ? { ...praia, sigla: p.sigla } : p)));
      adicionarAuditoria('Alteração de praia', `${praia.nome} (${praia.sigla})`, `Sigla preservada conforme BAL-REF023.`, {
        funcionalidade: 'US_003 — Alterar Praias',
      });
      showToast(`Praia ${praia.nome} atualizada com sucesso.`);
    },
    [adicionarAuditoria, showToast]
  );

  // Grupos e Vínculos
  const adicionarGrupo = useCallback(
    (grupo: GrupoFuncional) => {
      setGruposFuncionais((prev) => [grupo, ...prev]);
      adicionarAuditoria('Inclusão de grupo funcional', grupo.nome, `Vigência inicial: ${grupo.dataInicial}.`, {
        funcionalidade: 'US_009 — Cadastrar Grupos',
      });
      showToast(`Grupo ${grupo.nome} cadastrado com sucesso.`);
    },
    [adicionarAuditoria, showToast]
  );

  const atualizarGrupo = useCallback(
    (grupo: GrupoFuncional) => {
      setGruposFuncionais((prev) => prev.map((g) => (g.id === grupo.id ? grupo : g)));
      adicionarAuditoria('Alteração de grupo funcional', grupo.nome, `Indicadores/descrição atualizados.`, {
        funcionalidade: 'US_010 — Alterar Grupos',
      });
      showToast(`Grupo ${grupo.nome} atualizado com sucesso.`);
    },
    [adicionarAuditoria, showToast]
  );

  const adicionarVinculo = useCallback(
    (vinculo: VinculoPontoGrupo) => {
      setVinculosPontoGrupo((prev) => [vinculo, ...prev]);
      setPontos((prev) =>
        prev.map((p) =>
          p.codigo === vinculo.pontoCodigo && !p.grupos.includes(vinculo.grupoNome)
            ? { ...p, grupos: [...p.grupos, vinculo.grupoNome] }
            : p
        )
      );
      adicionarAuditoria('Inclusão de vínculo ponto x grupo', `${vinculo.pontoCodigo} -> ${vinculo.grupoNome}`, `Vigência início: ${vinculo.inicioVigencia}.`, {
        funcionalidade: 'US_047 — Vincular Ponto a Grupo',
      });
      showToast(`Vínculo de ${vinculo.pontoCodigo} ao grupo ${vinculo.grupoNome} registrado.`);
    },
    [adicionarAuditoria, showToast]
  );

  const atualizarVinculo = useCallback(
    (vinculo: VinculoPontoGrupo) => {
      setVinculosPontoGrupo((prev) => prev.map((v) => (v.id === vinculo.id ? vinculo : v)));
      adicionarAuditoria('Alteração de vínculo ponto x grupo', `${vinculo.pontoCodigo} -> ${vinculo.grupoNome}`, `Vigência/motivo atualizados sem duplicação.`, {
        funcionalidade: 'US_048 — Alterar Vínculo Ponto x Grupo',
      });
      showToast(`Vínculo ${vinculo.id} atualizado com sucesso.`);
    },
    [adicionarAuditoria, showToast]
  );

  const encerrarVinculo = useCallback(
    (id: string, fimVigencia: string, motivo?: string) => {
      setVinculosPontoGrupo((prev) =>
        prev.map((v) =>
          v.id === id
            ? {
                ...v,
                fimVigencia,
                motivo: motivo ? `${v.motivo ? v.motivo + ' | ' : ''}Encerramento: ${motivo}` : v.motivo,
                situacao: 'ENCERRADO',
              }
            : v
        )
      );
      adicionarAuditoria('Encerramento de vínculo ponto x grupo', id, `Data final informada: ${fimVigencia}. Histórico preservado.`, {
        funcionalidade: 'US_049 — Encerrar Vínculo Ponto x Grupo',
      });
      showToast(`Vínculo ${id} encerrado em ${fimVigencia} (histórico preservado).`);
    },
    [adicionarAuditoria, showToast]
  );

  // Laboratórios e Resultados
  // Autorização por perfil (defesa além da tela): recusa a ação e informa o usuário.
  const perfilPermitido = useCallback(
    (perfis: PerfilUsuario[], acao: string): boolean => {
      if (perfis.includes(session.perfil) && !session.sessionExpired) return true;
      showToast(`Ação não permitida para o perfil atual: ${acao}.`);
      return false;
    },
    [session.perfil, session.sessionExpired, showToast]
  );

  const adicionarResultado = useCallback(    (amostra: ResultadoAmostra) => {
      if (!perfilPermitido([amostra.origem === 'Manual_CETESB' ? 'CETESB' : 'LABORATORIO'], 'incluir resultado')) return;
      setResultadosAmostras((prev) => [amostra, ...prev]);
      adicionarAuditoria(
        `Inclusão de resultado (${amostra.origem})`,
        `${amostra.codigoAmostra} (${amostra.pontoCodigo})`,
        `Laudo ${amostra.laudoCodigo}: ${amostra.sinalResultado}${amostra.resultadoValor} ${amostra.unidade}.`,
        { funcionalidade: amostra.origem === 'Conveniado' ? 'US_039 — Entrada Conveniada' : 'US_040 — Entrada Manual CETESB' }
      );
      showToast(`Resultado ${amostra.codigoAmostra} (${amostra.origem}) registrado com sucesso.`);
    },
    [perfilPermitido, adicionarAuditoria, showToast]
  );

  const corrigirResultadoConveniado = useCallback(
    (id: string, novoValor: number, novoSinal: '<' | '>' | '=' | '', justificativa: string) => {
      if (session.perfil !== 'CETESB') {
        showToast('Operação recusada: somente usuário CETESB autorizado pode corrigir resultado após inclusão (BAL-REF020).');
        return;
      }
      const ts = nowFormatted();
      setResultadosAmostras((prev) => {
        const original = prev.find((r) => r.id === id);
        if (!original) return prev;
        const versaoAnterior = original.versao || 1;
        const novaVersaoId = `${original.id}-v${versaoAnterior + 1}`;
        // R05 / MD-05: Preserva o registro original intacto (usado em boletins) e cria nova versão vinculada
        const registroOriginalPreservado: ResultadoAmostra = {
          ...original,
          versao: versaoAnterior,
          situacao: 'CORRIGIDO',
          justificativaCorrecao: justificativa,
          corrigidoPor: session.usuarioEmail,
          dataCorrecao: ts,
        };
        const novaVersao: ResultadoAmostra = {
          ...original,
          id: novaVersaoId,
          versao: versaoAnterior + 1,
          resultadoAnteriorId: original.id,
          sinalResultado: novoSinal,
          resultadoValor: novoValor,
          valorOriginal: original.valorOriginal ?? `${original.sinalResultado}${original.resultadoValor}`,
          unidadeOriginal: original.unidadeOriginal ?? original.unidade,
          situacao: 'VALIDO',
          dataInclusao: ts,
          justificativaCorrecao: justificativa,
          corrigidoPor: session.usuarioEmail,
          dataCorrecao: ts,
        };
        return [novaVersao, ...prev.map((r) => (r.id === id ? registroOriginalPreservado : r))];
      });
      adicionarAuditoria('Correção CETESB de resultado conveniado (nova versão)', id, `Novo valor: ${novoSinal}${novoValor} (versão anterior preservada). Motivo: ${justificativa}`, {
        funcionalidade: 'US_050 — Corrigir Resultado Conveniado',
      });
      showToast(`Nova versão criada para o resultado ${id} (evidência anterior preservada).`);
    },
    [session.perfil, session.usuarioEmail, adicionarAuditoria, showToast]
  );

  const adicionarLaboratorio = useCallback(
    (lab: LaboratorioConveniado) => {
      if (!perfilPermitido(['CETESB'], 'cadastrar laboratório conveniado')) return;
      setLaboratoriosConveniados((prev) => [lab, ...prev]);
      adicionarAuditoria('Inclusão de laboratório conveniado', lab.nome, `Município: ${lab.municipio}. Dias: ${lab.diasColeta.join(', ')}.`, {
        funcionalidade: 'US_006 — Cadastrar Laboratórios',
      });
      showToast(`Laboratório ${lab.nome} cadastrado com sucesso.`);
    },
    [perfilPermitido, adicionarAuditoria, showToast]
  );

  const atualizarLaboratorio = useCallback(
    (lab: LaboratorioConveniado) => {
      if (!perfilPermitido(['CETESB'], 'alterar laboratório conveniado')) return;
      setLaboratoriosConveniados((prev) => prev.map((l) => (l.id === lab.id ? lab : l)));
      adicionarAuditoria('Alteração de laboratório conveniado', lab.nome, `Contato/convênio atualizado.`, {
        funcionalidade: 'US_007 — Alterar Laboratórios',
      });
      showToast(`Laboratório ${lab.nome} atualizado com sucesso.`);
    },
    [perfilPermitido, adicionarAuditoria, showToast]
  );

  // Operadora e Estoque
  const adicionarEmpresaOperadora = useCallback(
    (empresa: EmpresaOperadora): { ok: boolean; error?: string } => {
      if (session.perfil !== 'CETESB') {
        return { ok: false, error: 'Somente usuários CETESB autorizados podem cadastrar ou alterar empresas operadoras.' };
      }
      if (empresa.situacao === 'Ativo' && empresasOperadoras.some((e) => e.situacao === 'Ativo')) {
        return { ok: false, error: 'Já existe uma empresa operadora Ativa. Somente uma empresa pode estar ativa por vez.' };
      }
      setEmpresasOperadoras((prev) => [empresa, ...prev]);
      adicionarAuditoria('Inclusão de empresa operadora', empresa.nome, `Situação: ${empresa.situacao}.`, {
        funcionalidade: 'US_012 — Cadastrar Operadora',
      });
      showToast(`Empresa operadora ${empresa.nome} cadastrada.`);
      return { ok: true };
    },
    [session.perfil, empresasOperadoras, adicionarAuditoria, showToast]
  );

  const atualizarEmpresaOperadora = useCallback(
    (empresa: EmpresaOperadora): { ok: boolean; error?: string } => {
      if (session.perfil !== 'CETESB') {
        return { ok: false, error: 'Somente usuários CETESB autorizados podem cadastrar ou alterar empresas operadoras.' };
      }
      if (
        empresa.situacao === 'Ativo' &&
        empresasOperadoras.some((e) => e.id !== empresa.id && e.situacao === 'Ativo')
      ) {
        return { ok: false, error: 'Não é permitido ativar outra empresa enquanto houver uma operadora Ativa.' };
      }
      setEmpresasOperadoras((prev) => prev.map((e) => (e.id === empresa.id ? empresa : e)));
      adicionarAuditoria('Alteração de empresa operadora', empresa.nome, `Contatos/situação atualizados.`, {
        funcionalidade: 'US_013 — Alterar Operadora',
      });
      showToast(`Empresa operadora ${empresa.nome} atualizada.`);
      return { ok: true };
    },
    [session.perfil, empresasOperadoras, adicionarAuditoria, showToast]
  );

  const atualizarEstoque = useCallback(
    (verdes: number, vermelhas: number, mastros: number) => {
      if (!perfilPermitido(['OPERADORA'], 'informar estoque')) return;
      const ts = nowFormatted();
      setEstoque((prev) => ({
        ...prev,
        bandeirasVerdes: verdes,
        bandeirasVermelhas: vermelhas,
        mastros,
        ultimaAtualizacao: ts,
        atualizadoPor: session.usuarioEmail,
        // D16 / MD-09: Estoque preserva posições históricas (TB_EstoqSinalBaln)
        historicoPosicoes: [
          {
            dataHora: ts,
            bandeirasVerdes: verdes,
            bandeirasVermelhas: vermelhas,
            mastros,
            atualizadoPor: session.usuarioEmail,
          },
          ...(prev.historicoPosicoes || []),
        ],
      }));
      const alertas: string[] = [];
      if (verdes < estoque.limiteMinimoBandeira) alertas.push(`Bandeiras verdes (${verdes} < ${estoque.limiteMinimoBandeira})`);
      if (vermelhas < estoque.limiteMinimoBandeira) alertas.push(`Bandeiras vermelhas (${vermelhas} < ${estoque.limiteMinimoBandeira})`);
      if (mastros < estoque.limiteMinimoMastro) alertas.push(`Mastros (${mastros} < ${estoque.limiteMinimoMastro})`);

      if (alertas.length > 0) {
        const novoAviso: AvisoCiclo = {
          id: `AVS-${Date.now().toString().slice(-4)}`,
          titulo: `Estoque abaixo do limite: ${alertas.join(', ')}`,
          detalhe: `Atualização por ${session.usuarioEmail}. E-mail operacional simulado enviado à CETESB (BAL-REF034/040).`,
          dataHora: ts,
          dataIso: new Date().toISOString(),
          tipo: 'Alerta',
          origemModulo: 'ESTOQUE',
          entidadeRelacionada: estoque.empresaId,
          rotaDestino: 'bandeiras-mastros',
          status: 'Pendente',
        };
        setAvisosCiclo((prev) => [novoAviso, ...prev]);
      }

      adicionarAuditoria('Atualização de estoque de bandeiras/mastros', estoque.empresaNome, `Verdes: ${verdes}, Vermelhas: ${vermelhas}, Mastros: ${mastros}.`, {
        funcionalidade: 'US_062 — Controle de Estoque',
      });
      showToast(
        alertas.length > 0
          ? `Estoque atualizado com alerta de mínimo para: ${alertas.join(', ')}.`
          : 'Estoque atualizado com sucesso (todos os itens dentro dos limites).'
      );
    },
    [perfilPermitido, estoque.limiteMinimoBandeira, estoque.limiteMinimoMastro, estoque.empresaId, estoque.empresaNome, session.usuarioEmail, adicionarAuditoria, showToast]
  );

  const adicionarInformacaoAdicional = useCallback(
    (info: Omit<InformacaoAdicionalSinalizacao, 'id' | 'dataRegistro' | 'usuario'>) => {
      if (!perfilPermitido(['CETESB'], 'registrar informação adicional')) return;
      const novo: InformacaoAdicionalSinalizacao = {
        ...info,
        id: `INF-AD-${Date.now().toString().slice(-4)}`,
        dataRegistro: nowFormatted(),
        usuario: session.usuarioEmail,
      };
      setInformacoesAdicionais((prev) => [novo, ...prev]);
      setControleBandeiras((prev) =>
        prev.map((c) => (c.pontoCodigo === info.pontoCodigo ? { ...c, informacaoAdicional: info.conteudo } : c))
      );
      adicionarAuditoria('Registro de informação adicional de sinalização', `Ponto ${info.pontoCodigo}`, info.conteudo, {
        funcionalidade: 'US_063 — Informação Adicional Independente',
      });
      showToast(`Informação adicional registrada para ${info.pontoCodigo} (será incluída na planilha de trocas).`);
    },
    [perfilPermitido, session.usuarioEmail, adicionarAuditoria, showToast]
  );

  const divergenciasCount = useMemo(() => {
    return controleBandeiras.filter((b) => b.divergente || b.bandeiraAtual !== b.bandeiraEsperada).length;
  }, [controleBandeiras]);

  const registrarRetornoTroca = useCallback(
    (retorno: Omit<RetornoTrocaBandeira, 'id'>) => {
      if (!perfilPermitido(['OPERADORA'], 'registrar execução das trocas')) return;
      const novo: RetornoTrocaBandeira = {
        ...retorno,
        id: `RET-${Date.now().toString().slice(-4)}`,
      };
      setRetornosTrocas((prev) => [novo, ...prev]);

      if (retorno.bandeiraTrocada && retorno.novaBandeira) {
        setControleBandeiras((prev) =>
          prev.map((item) => {
            if (item.pontoCodigo === retorno.pontoCodigo) {
              const isDivergente = retorno.novaBandeira !== item.bandeiraEsperada;
              return {
                ...item,
                bandeiraAtual: retorno.novaBandeira!,
                estadoMastro: retorno.estadoMastro,
                ultimaAcaoDataHora: retorno.dataExecucaoRetorno,
                divergente: isDivergente,
              };
            }
            return item;
          })
        );
      }

      adicionarAuditoria(
        'Retorno de troca de bandeira/mastro',
        `Ponto ${retorno.pontoCodigo} (${retorno.planilhaCodigo})`,
        `Bandeira trocada: ${retorno.bandeiraTrocada ? 'Sim' : 'Não'}. Mastro: ${retorno.estadoMastro}. ${retorno.motivoNaoTroca ? 'Motivo não troca: ' + retorno.motivoNaoTroca : ''}`,
        { funcionalidade: 'US_064 — Retorno de Troca' }
      );
      showToast(
        retorno.bandeiraTrocada
          ? `Retorno registrado para ${retorno.pontoCodigo}. E-mail de notificação CETESB simulado.`
          : `Não execução registrada para ${retorno.pontoCodigo} (pendência preservada com motivo).`
      );
    },
    [perfilPermitido, adicionarAuditoria, showToast]
  );

  const gerarPlanilhaTrocas = useCallback(
    (boletimCodigo: string) => {
      if (!perfilPermitido(['CETESB'], 'gerar planilha de trocas')) return;
      const bol = boletins.find((b) => b.codigo === boletimCodigo) || boletins[0];
      const empresaAtiva = empresasOperadoras.find((e) => e.situacao === 'Ativo');
      const itens = controleBandeiras
        .filter((c) => c.bandeiraAtual !== c.bandeiraEsperada || c.estadoMastro !== 'OK' || c.informacaoAdicional)
        .map((c) => {
          const pt = pontos.find((p) => p.codigo === c.pontoCodigo);
          return {
            pontoCodigo: c.pontoCodigo,
            pontoNome: c.pontoNome,
            municipio: pt?.municipio || '-',
            corAnterior: c.bandeiraAtual,
            corNova: c.bandeiraEsperada,
            motivo: c.bandeiraAtual !== c.bandeiraEsperada ? `Alteração conforme boletim ${bol.codigo}` : 'Manutenção / Informação adicional',
            estadoMastro: c.estadoMastro,
            informacaoAdicional: c.informacaoAdicional,
          };
        });

      const infoIds = informacoesAdicionais
        .filter((info) => itens.some((i) => i.pontoCodigo === info.pontoCodigo))
        .map((info) => info.id);

      const novaPlanilha: PlanilhaTrocas = {
        codigo: `PLT-${bol.codigo}-v${bol.revisaoNumero}`,
        boletimCodigo: bol.codigo,
        boletimVersao: bol.revisaoNumero,
        empresaOperadora: empresaAtiva?.nome || 'Empresa Operadora Ativa',
        emailsDestino: empresaAtiva?.emails || [],
        dataGeracao: nowFormatted(),
        status: 'PENDENTE_ENVIO',
        informacoesAdicionaisIds: infoIds,
        itens,
      };
      setPlanilhaTrocas(novaPlanilha);
      adicionarAuditoria('Geração de planilha de trocas', novaPlanilha.codigo, `Gerada para ${bol.codigo} com ${itens.length} item(ns).`, {
        funcionalidade: 'US_067 — Gerar e Enviar Planilha',
      });
      showToast(`Planilha ${novaPlanilha.codigo} gerada (${itens.length} item(ns)).`);
    },
    [perfilPermitido, boletins, empresasOperadoras, controleBandeiras, informacoesAdicionais, pontos, adicionarAuditoria, showToast]
  );

  const enviarPlanilhaTrocas = useCallback(
    (simularFalha = false) => {
      if (!perfilPermitido(['CETESB'], 'enviar planilha de trocas')) return;
      if (simularFalha) {
        setPlanilhaTrocas((prev) => ({ ...prev, status: 'FALHA_ENVIO' }));
        adicionarAuditoria('Falha no envio da planilha de trocas', planilhaTrocas.codigo, 'Falha simulada no envio de e-mail; checklist mantido pendente.', {
          modulo: 'Integrações',
          funcionalidade: 'US_067 — Enviar Planilha',
          resultadoIntegracao: 'FALHA',
        });
        showToast('Falha simulada ao enviar planilha. A etapa do checklist permanece pendente.');
        return;
      }

      const ts = nowFormatted();
      const novoStatus = planilhaTrocas.itens.length === 0 ? 'SEM_TROCAS_NOTIFICADA' : 'ENVIADA';
      setPlanilhaTrocas((prev) => ({ ...prev, status: novoStatus, dataEnvio: ts }));

      setChecklistsPorBoletim((prev) => {
        const current = prev[planilhaTrocas.boletimCodigo] || mockChecklistItems;
        return {
          ...prev,
          [planilhaTrocas.boletimCodigo]: current.map((step) =>
            step.ordem === 4
              ? {
                  ...step,
                  status: 'OK',
                  horarioVerificacao: ts,
                  responsavel: session.usuarioEmail,
                  descricaoPendencia:
                    novoStatus === 'SEM_TROCAS_NOTIFICADA'
                      ? 'Aviso de ausência de trocas enviado ao operador.'
                      : `Planilha ${planilhaTrocas.codigo} enviada para ${planilhaTrocas.emailsDestino.join(', ')}.`,
                }
              : step
          ),
        };
      });

      adicionarAuditoria(
        novoStatus === 'SEM_TROCAS_NOTIFICADA' ? 'Aviso de ausência de trocas enviado' : 'Envio de planilha de trocas confirmado',
        planilhaTrocas.codigo,
        `Destinatários: ${planilhaTrocas.emailsDestino.join(', ')}.`,
        { modulo: 'Integrações', funcionalidade: 'US_067 — Enviar Planilha', resultadoIntegracao: 'SUCESSO' }
      );
      showToast(
        novoStatus === 'SEM_TROCAS_NOTIFICADA'
          ? 'Aviso de ausência de trocas enviado à operadora e checklist atualizado.'
          : `Planilha ${planilhaTrocas.codigo} enviada à operadora e checklist atualizado!`
      );
    },
    [perfilPermitido, planilhaTrocas, session.usuarioEmail, adicionarAuditoria, showToast]
  );

  // Padrões, Critérios & Memória
  const adicionarPadraoLegal = useCallback(
    (item: PadraoLegalItem): { ok: boolean; error?: string } => {
      const conflito = padroesLegais.some(
        (p) => p.ativo && p.tipo === item.tipo && p.parametro === item.parametro && p.subcategoria === item.subcategoria && !p.vigenciaFinal
      );
      if (conflito && !item.vigenciaFinal) {
        return { ok: false, error: 'Já existe uma vigência ativa para esta combinação de parâmetro e subcategoria (BAL-REF049).' };
      }
      setPadroesLegais((prev) => [item, ...prev]);
      adicionarAuditoria('Inclusão de padrão legal', `${item.tipo} - ${item.parametro}`, `${item.categoria} (${item.sinal} ${item.valorReferencia}).`, {
        funcionalidade: 'US_015 / US_016 — Padrões Legais',
      });
      showToast(`Padrão legal ${item.tipo} cadastrado.`);
      return { ok: true };
    },
    [padroesLegais, adicionarAuditoria, showToast]
  );

  const atualizarPadraoLegal = useCallback(
    (item: PadraoLegalItem) => {
      const ts = nowFormatted().split(' ')[0];
      setPadroesLegais((prev) => {
        const anterior = prev.find((p) => p.id === item.id);
        if (!anterior) return prev;
        // R09 / MD-04: Critérios utilizados são imutáveis; alterações geram nova versão (NumCritAplic)
        const novaVersaoNum = (anterior.versao || 1) + 1;
        const novoId = `${anterior.id.replace(/-v\d+$/, '')}-v${novaVersaoNum}`;
        const anteriorEncerrado: PadraoLegalItem = {
          ...anterior,
          ativo: false,
          vigenciaFinal: anterior.vigenciaFinal || ts,
        };
        const novaVersao: PadraoLegalItem = {
          ...item,
          id: novoId,
          versao: novaVersaoNum,
          numCritAplic: `CRIT-${item.tipo === 'MENSAL' ? 'MEN' : 'SEM'}-${novoId}`,
          ativo: true,
        };
        return [novaVersao, ...prev.map((p) => (p.id === item.id ? anteriorEncerrado : p))];
      });
      adicionarAuditoria('Nova versão de padrão legal', item.id, `Versão anterior encerrada e nova versão criada.`, {
        funcionalidade: 'US_017 / US_018 — Alterar Padrões Legais',
      });
      showToast(`Nova versão do padrão legal ${item.id} criada (versão anterior preservada).`);
    },
    [adicionarAuditoria, showToast]
  );

  const adicionarCriterioOms = useCallback((item: CriterioOmsItem) => {
    setCriteriosOms((prev) => [item, ...prev]);
    adicionarAuditoria('Inclusão de critério OMS', item.descricao, `${item.sinalInicial} ${item.valorInicial}`, { funcionalidade: 'US_021 — Critério OMS' });
    showToast(`Critério OMS ${item.descricao} cadastrado.`);
  }, [adicionarAuditoria, showToast]);

  // Critério já utilizado é imutável: a alteração encerra a versão anterior e cria uma nova.
  const atualizarCriterioOms = useCallback((item: CriterioOmsItem) => {
    const hoje = nowFormatted().split(' ')[0];
    setCriteriosOms((prev) => {
      const anterior = prev.find((c) => c.id === item.id);
      if (!anterior) return prev;
      const novaVersaoNum = (anterior.versao || 1) + 1;
      const novaVersao: CriterioOmsItem = {
        ...item,
        id: `${anterior.id.replace(/-v\d+$/, '')}-v${novaVersaoNum}`,
        versao: novaVersaoNum,
      };
      return [novaVersao, ...prev.map((c) => (c.id === item.id ? { ...c, vigenciaFinal: c.vigenciaFinal || hoje } : c))];
    });
    adicionarAuditoria('Nova versão de critério OMS', item.descricao, 'Versão anterior encerrada e preservada; nova versão criada.', { funcionalidade: 'Alterar critério OMS' });
    showToast(`Nova versão do critério OMS "${item.descricao}" criada (versão anterior preservada).`);
  }, [adicionarAuditoria, showToast]);

  const adicionarCriterioAnual = useCallback((item: CriterioAnualItem) => {
    setCriteriosAnuais((prev) => [item, ...prev]);
    adicionarAuditoria('Inclusão de critério anual', `${item.periodicidade} - ${item.classificacaoAnual}`, item.descricao, { funcionalidade: 'US_024 / US_025 — Critérios Anuais' });
    showToast(`Critério anual (${item.periodicidade}) cadastrado.`);
  }, [adicionarAuditoria, showToast]);

  const atualizarCriterioAnual = useCallback((item: CriterioAnualItem) => {
    const hoje = nowFormatted().split(' ')[0];
    setCriteriosAnuais((prev) => {
      const anterior = prev.find((c) => c.id === item.id);
      if (!anterior) return prev;
      const novaVersaoNum = (anterior.versao || 1) + 1;
      const novaVersao: CriterioAnualItem = {
        ...item,
        id: `${anterior.id.replace(/-v\d+$/, '')}-v${novaVersaoNum}`,
        versao: novaVersaoNum,
      };
      return [novaVersao, ...prev.map((c) => (c.id === item.id ? { ...c, vigenciaFinal: c.vigenciaFinal || hoje } : c))];
    });
    adicionarAuditoria('Nova versão de critério anual', item.descricao, 'Versão anterior encerrada e preservada; nova versão criada.', { funcionalidade: 'Alterar critérios anuais' });
    showToast(`Nova versão do critério anual "${item.descricao}" criada (versão anterior preservada).`);
  }, [adicionarAuditoria, showToast]);

  const encaminharRevisaoTecnica = useCallback(
    (pontoCodigo: string, destinoCorrecao: 'DADO_AMOSTRA' | 'GRUPO_VINCULO' | 'CRITERIO_PADRAO', observacaoTecnica: string) => {
      setMemoriaCalculo((prev) => ({
        ...prev,
        [pontoCodigo]: {
          ...(prev[pontoCodigo] || {
            pontoCodigo,
            periodicidade: 'Semanal',
            criterioVigente: 'CONAMA 274/00',
            leituras: [],
            mediaGeometrica: 0,
            percentil95: 0,
            resultadoFinal: 'INDETERMINADA',
            justificativaRegra: 'Em revisão técnica.',
          }),
          encaminhamentoRevisao: {
            status: 'CORRECAO_SOLICITADA',
            destinoCorrecao,
            observacaoTecnica,
            revisor: session.usuarioEmail,
            dataHora: nowFormatted(),
          },
        },
      }));
      adicionarAuditoria(
        'Encaminhamento de revisão técnica (sem edição direta do veredito)',
        `Ponto ${pontoCodigo}`,
        `Destino: ${destinoCorrecao === 'DADO_AMOSTRA' ? 'Dados da amostra' : destinoCorrecao === 'GRUPO_VINCULO' ? 'Vínculo ponto × grupo' : 'Critério / padrão legal'}. Obs: ${observacaoTecnica}`,
        { funcionalidade: 'US_055 — Análise Técnica' }
      );
      const destinoLabel =
        destinoCorrecao === 'DADO_AMOSTRA'
          ? 'dados da amostra'
          : destinoCorrecao === 'GRUPO_VINCULO'
            ? 'vínculo do ponto ao grupo'
            : 'critério ou padrão legal';
      showToast(`Revisão encaminhada para correção em ${destinoLabel} (classificação não alterada manualmente).`);
    },
    [session.usuarioEmail, adicionarAuditoria, showToast]
  );

  const aprovarRevisaoTecnica = useCallback(
    (pontoCodigo: string) => {
      setMemoriaCalculo((prev) => ({
        ...prev,
        [pontoCodigo]: {
          ...prev[pontoCodigo],
          encaminhamentoRevisao: {
            status: 'APROVADO',
            revisor: session.usuarioEmail,
            dataHora: nowFormatted(),
            observacaoTecnica: 'Classificação automática conferida e aprovada.',
          },
        },
      }));
      adicionarAuditoria('Aprovação técnica de memória de cálculo', `Ponto ${pontoCodigo}`, 'Memória de cálculo aprovada na revisão técnica.', {
        funcionalidade: 'US_055 — Análise Técnica',
      });
      showToast(`Memória de cálculo do ponto ${pontoCodigo} aprovada.`);
    },
    [session.usuarioEmail, adicionarAuditoria, showToast]
  );

  const reprocessarCalculos = useCallback(async () => {
    setIsRecalculating(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsRecalculating(false);
    adicionarAuditoria('Execução automática de cálculo/classificação', selectedBoletimCodigo, 'Recálculo rastreável concluído conforme padrões vigentes e periodicidade.', {
      funcionalidade: 'US_054 / US_055 — Cálculo e Classificação',
    });
    showToast(`Cálculos reprocessados para ${selectedBoletimCodigo}. Revise a memória antes de gerar/publicar.`);
  }, [selectedBoletimCodigo, adicionarAuditoria, showToast]);

  // Boletins
  const adicionarBoletim = useCallback(
    (payload: {
      tipo: TipoBoletim;
      periodo: string;
      periodoProprio?: string;
      periodoConveniado?: string;
      periodoIntensificado?: string;
      motivo: string;
      pontosRecalculados?: string[];
    }): Boletim => {
      const num = Math.floor(Math.random() * 50) + 43;
      const prefix =
        payload.tipo === 'SEMANAL'
          ? 'SEM'
          : payload.tipo === 'EMERGENCIAL'
            ? 'EME'
            : payload.tipo === 'MUNICIPIO_CONVENIADO'
              ? 'CONV'
              : 'INT';
      const codigo = `${prefix}-2026-${num}`;
      const novosPontosRecalc = payload.pontosRecalculados || pontos.filter((p) => p.ativo).map((p) => p.codigo);
      const novoBoletim: Boletim = {
        codigo,
        tipo: payload.tipo,
        periodo: payload.periodo,
        periodoProprio: payload.periodoProprio,
        periodoConveniado: payload.periodoConveniado,
        periodoIntensificado: payload.periodoIntensificado,
        totalPontos: pontos.filter((p) => p.ativo && !p.grupos.includes('Especial')).length,
        pontosRecalculados: novosPontosRecalc,
        pontosPreservadosCount: Math.max(0, pontos.filter((p) => p.ativo).length - novosPontosRecalc.length),
        revisaoNumero: 1,
        status: 'EM_REVISAO',
        solicitante: session.usuarioEmail,
        motivo: payload.motivo || 'Geração de boletim',
        dataGeracao: nowFormatted(),
        resumoContagem: {
          proprias: pontos.filter((p) => p.ativo && p.classificacaoAtual === 'PROPRIA' && !p.grupos.includes('Especial')).length,
          improprias: pontos.filter((p) => p.ativo && p.classificacaoAtual === 'IMPROPRIA' && !p.grupos.includes('Especial')).length,
          semClassificacao: pontos.filter((p) => p.ativo && p.classificacaoAtual === 'INDETERMINADA' && !p.grupos.includes('Especial')).length,
        },
      };
      setBoletins((prev) => [novoBoletim, ...prev]);
      setSelectedBoletimCodigo(codigo);
      setChecklistsPorBoletim((prev) => ({
        ...prev,
        [codigo]: mockChecklistItems.map((i) => ({
          ...i,
          status: i.ordem <= 3 ? 'OK' : i.ordem === 6 ? 'BLOQUEADO' : 'PENDENTE',
          horarioVerificacao: i.ordem <= 3 ? nowFormatted() : undefined,
        })),
      }));
      adicionarAuditoria('Geração de boletim (sem publicação)', codigo, `Tipo: ${payload.tipo}. Período: ${payload.periodo}.`, {
        funcionalidade: 'US_057..060 — Gerar Boletim',
      });
      showToast(`Boletim ${codigo} gerado em revisão (não publicado).`);
      return novoBoletim;
    },
    [pontos, session.usuarioEmail, adicionarAuditoria, showToast]
  );

  const reemitirBoletim = useCallback(
    (payload: { boletimOriginalCodigo: string; justificativa: string; pontosSelecionados?: string[] }): Boletim | null => {
      const orig = boletins.find((b) => b.codigo === payload.boletimOriginalCodigo);
      if (!orig) return null;

      if (orig.status === 'SUBSTITUIDO') {
        showToast(`O boletim ${orig.codigo} já foi substituído e não pode ser reemitido.`);
        return null;
      }

      if (orig.status !== 'PUBLICADO') {
        // US_056: Não publicado — reemite mantendo código e incrementando revisão
        const atualizado: Boletim = {
          ...orig,
          revisaoNumero: orig.revisaoNumero + 1,
          justificativaReemissao: payload.justificativa || 'Reemissão de boletim não publicado',
          dataGeracao: nowFormatted(),
          status: 'EM_REVISAO',
        };
        setBoletins((prev) => prev.map((b) => (b.codigo === orig.codigo ? atualizado : b)));
        adicionarAuditoria('Reemissão de boletim não publicado', orig.codigo, `Revisão ${atualizado.revisaoNumero}. Justificativa: ${atualizado.justificativaReemissao}`, {
          funcionalidade: 'US_056 — Reemitir Não Publicado',
        });
        showToast(`Boletim ${orig.codigo} reemitido (Revisão v${atualizado.revisaoNumero}).`);
        return atualizado;
      }

      // Publicado — cria substituto com pontos selecionados para recálculo e preserva original até a publicação do substituto.
      // Impede duas substituições concorrentes do mesmo boletim publicado.
      const substitutoPendente = boletins.find(
        (b) => b.boletimOriginalCodigo === orig.codigo && b.status !== 'PUBLICADO' && b.status !== 'SUBSTITUIDO'
      );
      if (substitutoPendente) {
        showToast(
          `Já existe a reemissão ${substitutoPendente.codigo} em andamento para o boletim ${orig.codigo}. Conclua ou publique essa versão antes de iniciar outra.`
        );
        return null;
      }
      const novoCodigo = `${orig.codigo}-R${orig.revisaoNumero}`;
      const pontosRecalc = payload.pontosSelecionados || [];
      // Demais pontos preservam a classificação do último boletim válido de QUALQUER tipo
      const ultimoValidoQualquerTipo = boletins.find((b) => b.status === 'PUBLICADO');
      const pontosPreservados = pontos
        .filter((p) => p.ativo && !p.grupos.includes('Especial') && !pontosRecalc.includes(p.codigo))
        .map((p) => ({
          pontoCodigo: p.codigo,
          boletimOrigemCodigo: ultimoValidoQualquerTipo?.codigo || orig.codigo,
          tipoOrigem: ultimoValidoQualquerTipo?.tipo || orig.tipo,
        }));
      const substituto: Boletim = {
        ...orig,
        codigo: novoCodigo,
        revisaoNumero: orig.revisaoNumero + 1,
        status: 'EM_REVISAO',
        boletimOriginalCodigo: orig.codigo,
        justificativaReemissao: payload.justificativa,
        pontosRecalculados: pontosRecalc,
        pontosPreservadosCount: Math.max(0, orig.totalPontos - pontosRecalc.length),
        pontosOrigemPreservada: pontosPreservados,
        dataGeracao: nowFormatted(),
        dataPublicacao: undefined,
        pdfOficialArquivo: undefined,
      };
      setBoletins((prev) => [
        substituto,
        ...prev.map((b) => (b.codigo === orig.codigo ? { ...b, boletimSubstitutoCodigo: novoCodigo } : b)),
      ]);
      setSelectedBoletimCodigo(novoCodigo);
      setChecklistsPorBoletim((prev) => ({
        ...prev,
        [novoCodigo]: mockChecklistItems.map((i) => ({
          ...i,
          status: i.ordem <= 3 ? 'OK' : i.ordem === 6 ? 'BLOQUEADO' : 'PENDENTE',
        })),
      }));
      adicionarAuditoria(
        'Reemissão de boletim publicado',
        `${orig.codigo} -> ${novoCodigo}`,
        `Pontos recalculados: ${pontosRecalc.join(', ')}. Justificativa: ${payload.justificativa}`,
        { funcionalidade: 'US_061 — Reemitir Boletim Publicado' }
      );
      showToast(`Boletim substituto ${novoCodigo} gerado (versão ${orig.codigo} preservada até publicação).`);
      return substituto;
    },
    [boletins, pontos, adicionarAuditoria, showToast]
  );

  // Checklist & Publicação
  const checklistItems = useMemo(() => {
    return checklistsPorBoletim[selectedBoletimCodigo] || mockChecklistItems;
  }, [checklistsPorBoletim, selectedBoletimCodigo]);

  const atualizarChecklistItem = useCallback(
    (boletimCodigo: string, item: ItemChecklistPublicacao) => {
      setChecklistsPorBoletim((prev) => {
        const list = prev[boletimCodigo] || mockChecklistItems;
        return {
          ...prev,
          [boletimCodigo]: list.map((i) => (i.ordem === item.ordem ? item : i)),
        };
      });
    },
    []
  );

  const adicionarChecklistItem = useCallback(
    (boletimCodigo: string, titulo: string, anteriorAPublicacao: boolean, bloqueante: boolean) => {
      setChecklistsPorBoletim((prev) => {
        const list = prev[boletimCodigo] || mockChecklistItems;
        const maxOrdem = list.reduce((acc, i) => Math.max(acc, i.ordem), 0);
        return {
          ...prev,
          [boletimCodigo]: [
            ...list,
            {
              ordem: maxOrdem + 1,
              titulo,
              anteriorAPublicacao,
              bloqueante,
              status: 'PENDENTE',
            },
          ],
        };
      });
      showToast(`Atividade "${titulo}" adicionada ao checklist de ${boletimCodigo}.`);
    },
    [showToast]
  );

  const canPublish = useMemo(() => {
    const bol = boletins.find((b) => b.codigo === selectedBoletimCodigo);
    if (!bol || bol.status === 'PUBLICADO' || bol.status === 'SUBSTITUIDO') return false;
    return checklistItems
      .filter((i) => i.anteriorAPublicacao && i.bloqueante && i.ordem !== 6)
      .every((i) => i.status === 'OK');
  }, [boletins, selectedBoletimCodigo, checklistItems]);

  const solicitarPublicacao = useCallback(
    (boletimCodigoArg?: string) => {
      const targetCode = boletimCodigoArg || selectedBoletimCodigo;
      const bol = boletins.find((b) => b.codigo === targetCode);
      if (!bol) return false;

      // Revalida, no instante da publicação, a versão do boletim e o checklist DESTE boletim
      // (a publicação nunca usa um checklist desatualizado ou de outro boletim).
      if (bol.status === 'PUBLICADO' || bol.status === 'SUBSTITUIDO') {
        showToast(`O boletim ${bol.codigo} não pode ser publicado: esta versão já foi ${bol.status === 'PUBLICADO' ? 'publicada' : 'substituída'}.`);
        return false;
      }
      const checklistAtual = checklistsPorBoletim[targetCode] || mockChecklistItems;
      const pendentes = checklistAtual.filter(
        (i) => i.anteriorAPublicacao && i.bloqueante && i.ordem !== 6 && i.status !== 'OK'
      );
      if (pendentes.length > 0) {
        showToast(
          `Publicação interrompida: o checklist foi alterado e há ${pendentes.length} atividade(s) obrigatória(s) pendente(s) — ${pendentes
            .map((p) => p.titulo)
            .join('; ')}.`
        );
        return false;
      }

      const ts = nowFormatted();
      const pdfName = `boletim-oficial-${bol.codigo}-v${bol.revisaoNumero}.pdf`;

      setChecklistsPorBoletim((prev) => ({
        ...prev,
        [targetCode]: (prev[targetCode] || mockChecklistItems).map((item) =>
          item.ordem === 6
            ? { ...item, status: 'OK', horarioVerificacao: ts, responsavel: session.usuarioEmail, descricaoPendencia: undefined }
            : item
        ),
      }));

      setBoletins((prev) =>
        prev.map((b) => {
          if (b.codigo === targetCode) {
            return { ...b, status: 'PUBLICADO', dataPublicacao: ts, pdfOficialArquivo: pdfName };
          }
          if (bol.boletimOriginalCodigo && b.codigo === bol.boletimOriginalCodigo) {
            return { ...b, status: 'SUBSTITUIDO', boletimSubstitutoCodigo: bol.codigo };
          }
          return b;
        })
      );

      // Canais independentes iniciam distribuição da versão publicada (R13: chave idempotente + confirmação externa distinta)
      setCanaisExternos((prev) =>
        prev.map((c) => ({
          ...c,
          boletimCodigo: bol.codigo,
          boletimVersao: bol.revisaoNumero,
          ultimaSincronizacao: ts,
          tentativas: 1,
          chaveIdempotente: `${bol.codigo}-v${bol.revisaoNumero}-${c.id}`,
          confirmacaoExterna: c.id !== 'CAN-03',
          status: c.id === 'CAN-03' ? 'FALHA' : 'ATUALIZADO',
          detalheFalha: c.id === 'CAN-03' ? 'O aplicativo não confirmou o recebimento do boletim. É possível tentar novamente só para este canal.' : undefined,
          evidenciaResumo: c.id === 'CAN-03' ? undefined : `${bol.codigo} v${bol.revisaoNumero} distribuído com sucesso.`,
        }))
      );

      adicionarAuditoria(
        'Publicação oficial de boletim e arquivamento de PDF',
        `Boletim ${bol.codigo} v${bol.revisaoNumero}`,
        `PDF arquivado: ${pdfName}. Distribuição disparada para os 6 canais (APP com falha parcial demonstrável).`,
        { modulo: 'Publicação', funcionalidade: 'US_068 / US_069 — Publicar Boletim', resultadoIntegracao: 'PARCIAL' }
      );

      showToast(`Boletim ${bol.codigo} publicado! PDF oficial arquivado (${pdfName}). Verifique os canais externos.`);
      return true;
    },
    [selectedBoletimCodigo, boletins, checklistsPorBoletim, session.usuarioEmail, adicionarAuditoria, showToast]
  );

  const programarPublicacao = useCallback(
    (boletimCodigo: string, dataProgramada: string) => {
      setBoletins((prev) =>
        prev.map((b) => (b.codigo === boletimCodigo ? { ...b, status: 'PROGRAMADO', dataProgramada } : b))
      );
      adicionarAuditoria('Programação de publicação', boletimCodigo, `Agendado para ${dataProgramada} (sujeito a revalidação na execução — VAL-010).`, {
        modulo: 'Publicação',
        funcionalidade: 'US_071 — Programar Publicação',
      });
      showToast(`Publicação de ${boletimCodigo} programada para ${dataProgramada} (agendamento não equivale a publicação efetivada).`);
    },
    [adicionarAuditoria, showToast]
  );

  const reprocessarCanal = useCallback(
    (canalId: string, simularFalha = false) => {
      const ts = nowFormatted();
      setCanaisExternos((prev) =>
        prev.map((c) => {
          if (c.id !== canalId) return c;
          if (simularFalha) {
            return {
              ...c,
              status: 'FALHA',
              confirmacaoExterna: false,
              ultimaSincronizacao: ts,
              tentativas: c.tentativas + 1,
              detalheFalha: 'O canal não respondeu dentro do tempo esperado. A tentativa ficou registrada e pode ser repetida.',
            };
          }
          return {
            ...c,
            status: 'ATUALIZADO',
            confirmacaoExterna: true,
            ultimaSincronizacao: ts,
            tentativas: c.tentativas + 1,
            detalheFalha: undefined,
            evidenciaResumo: `Nova tentativa nº ${c.tentativas + 1} concluída para o boletim ${c.boletimCodigo || selectedBoletimCodigo} (versão ${c.boletimVersao || 1}), sem duplicar o envio.`,
          };
        })
      );
      const nomeCanal = canaisExternos.find((c) => c.id === canalId)?.nome || canalId;
      adicionarAuditoria(
        'Retentativa de distribuição em canal',
        canalId,
        simularFalha ? 'Falha simulada na retentativa.' : 'Canal atualizado mantendo a mesma versão publicada (sem recálculo).',
        { modulo: 'Integrações', funcionalidade: 'US_073 — Reprocessar Canal', resultadoIntegracao: simularFalha ? 'FALHA' : 'SUCESSO' }
      );
      showToast(simularFalha ? `A falha continua no canal ${nomeCanal}.` : `Canal ${nomeCanal} atualizado com sucesso, sem recalcular o boletim.`);
    },
    [selectedBoletimCodigo, canaisExternos, adicionarAuditoria, showToast]
  );

  // Consolidados anuais (R14 / MD-10: regenerar somente último ano, criando nova versão e trocando flgAtual)
  const gerarConsolidadoAnual = useCallback(
    (ano: number, regerar = false) => {
      const alvo = consolidadosAnuais.find((c) => c.ano === ano && c.flgAtual !== false);
      if (regerar && alvo) {
        if (alvo.origem === 'QUALIPRAIA_HISTORICO' || !alvo.ultimoConsolidado) {
          showToast(`Operação bloqueada: somente o último ano consolidado pelo sistema pode ser regenerado.`);
          return;
        }
      }
      const ts = nowFormatted();
      const fontesValidas = boletins
        .filter((b) => b.status === 'PUBLICADO')
        .map((b) => b.codigo);

      setConsolidadosAnuais((prev) => {
        const exists = prev.find((c) => c.ano === ano && c.flgAtual !== false);
        if (exists) {
          const novaVersaoNum = (exists.versao || 1) + 1;
          const novoRegistro: ConsolidadoAnual = {
            ...exists,
            versao: novaVersaoNum,
            flgAtual: true,
            dataGeracao: ts,
            solicitante: session.usuarioEmail,
            status: 'CONSOLIDADO',
            fontesBoletins: fontesValidas.length > 0 ? fontesValidas : exists.fontesBoletins,
          };
          return [
            novoRegistro,
            ...prev.map((c) => (c.ano === ano ? { ...c, flgAtual: false } : c)),
          ];
        }
        return [
          {
            ano,
            versao: 1,
            flgAtual: true,
            origem: 'SISTEMA',
            ultimoConsolidado: true,
            status: 'CONSOLIDADO',
            dataGeracao: ts,
            solicitante: session.usuarioEmail,
            totalPontos: pontos.length,
            totalColetas: 5200,
            fontesBoletins: fontesValidas,
            criteriosUtilizados: [`Critério anual semanal vigente em ${ano}`],
          },
          ...prev.map((c) => ({ ...c, ultimoConsolidado: false })),
        ];
      });
      adicionarAuditoria(regerar ? 'Regeração do último consolidado anual (nova versão)' : 'Geração de consolidado anual', `Ano ${ano}`, `Executado por ${session.usuarioEmail}.`, {
        funcionalidade: regerar ? 'US_079 — Regerar Último Consolidado' : 'US_078 — Gerar Consolidado Anual',
      });
      showToast(`Consolidado anual ${ano} ${regerar ? 'regenerado em nova versão' : 'gerado'} com sucesso.`);
    },
    [consolidadosAnuais, boletins, pontos.length, session.usuarioEmail, adicionarAuditoria, showToast]
  );

  // Avisos e Destinatários
  const atualizarStatusAviso = useCallback((id: string, status: AvisoCiclo['status']) => {
    setAvisosCiclo((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }, []);

  const adicionarCidadao = useCallback(
    (cidadao: Omit<CidadaoInscrito, 'id' | 'dataCadastro'>) => {
      const novo: CidadaoInscrito = {
        ...cidadao,
        id: `CID-${Date.now().toString().slice(-4)}`,
        dataCadastro: nowFormatted(),
      };
      setCidadaosInscritos((prev) => [novo, ...prev]);
      adicionarAuditoria('Inscrição de cidadão para recebimento', novo.email, `Boletim: ${novo.boletimSolicitado}.`, {
        funcionalidade: 'US_031 — Cadastrar Cidadão',
      });
      showToast(`Inscrição de ${novo.nome} registrada com sucesso (simulação).`);
    },
    [adicionarAuditoria, showToast]
  );

  const atualizarCidadao = useCallback(
    (cidadao: CidadaoInscrito) => {
      setCidadaosInscritos((prev) => prev.map((c) => (c.id === cidadao.id ? cidadao : c)));
      adicionarAuditoria('Alteração cadastral de cidadão (CETESB)', cidadao.email, `Situação: ${cidadao.situacao}.`, {
        funcionalidade: 'US_033 — Alterar Cidadão',
      });
      showToast(`Cadastro do cidadão ${cidadao.nome} atualizado.`);
    },
    [adicionarAuditoria, showToast]
  );

  const adicionarInstituicao = useCallback(
    (inst: Omit<InstituicaoInscrita, 'id' | 'dataCadastro'>) => {
      const novo: InstituicaoInscrita = {
        ...inst,
        id: `INS-${Date.now().toString().slice(-4)}`,
        dataCadastro: nowFormatted(),
      };
      setInstituicoesInscritas((prev) => [novo, ...prev]);
      adicionarAuditoria('Cadastro de instituição destinatária', novo.orgao, `Responsável: ${novo.responsavel}.`, {
        funcionalidade: 'US_032 — Cadastrar Instituição',
      });
      showToast(`Instituição ${novo.orgao} cadastrada.`);
    },
    [adicionarAuditoria, showToast]
  );

  const atualizarInstituicao = useCallback(
    (inst: InstituicaoInscrita) => {
      setInstituicoesInscritas((prev) => prev.map((i) => (i.id === inst.id ? inst : i)));
      adicionarAuditoria('Alteração de instituição destinatária', inst.orgao, `Situação: ${inst.situacao}.`, {
        funcionalidade: 'US_034 — Alterar Instituição',
      });
      showToast(`Instituição ${inst.orgao} atualizada.`);
    },
    [adicionarAuditoria, showToast]
  );

  const value = useMemo(
    () => ({
      showSpecRefs,
      toggleSpecRefs,
      spec,
      activeSubRoute,
      setActiveSubRoute,
      selectedBoletimCodigo,
      setSelectedBoletimCodigo,
      selectedPontoCodigo,
      setSelectedPontoCodigo,
      selectedLoteId,
      setSelectedLoteId,
      session,
      switchPerfil,
      simulateSessionExpired,
      renewSicacsSession,
      canPerform,
      municipiosLitoraneos,
      pontos,
      adicionarPonto,
      atualizarPonto,
      reprocessarEnvioPontoAutoLab,
      lotesImportacao,
      adicionarLote,
      reprocessarLote,
      regrasConversao,
      adicionarRegraConversao,
      alterarSituacaoRegraConversao,
      dicionarioInconsistencias,
      tiposColeta,
      praias,
      adicionarPraia,
      atualizarPraia,
      gruposFuncionais,
      adicionarGrupo,
      atualizarGrupo,
      vinculosPontoGrupo,
      adicionarVinculo,
      atualizarVinculo,
      encerrarVinculo,
      resultadosAmostras,
      adicionarResultado,
      corrigirResultadoConveniado,
      laboratoriosConveniados,
      adicionarLaboratorio,
      atualizarLaboratorio,
      empresasOperadoras,
      adicionarEmpresaOperadora,
      atualizarEmpresaOperadora,
      estoque,
      atualizarEstoque,
      informacoesAdicionais,
      adicionarInformacaoAdicional,
      controleBandeiras,
      divergenciasCount,
      retornosTrocas,
      registrarRetornoTroca,
      planilhaTrocas,
      gerarPlanilhaTrocas,
      enviarPlanilhaTrocas,
      padroesLegais,
      adicionarPadraoLegal,
      atualizarPadraoLegal,
      criteriosOms,
      adicionarCriterioOms,
      atualizarCriterioOms,
      criteriosAnuais,
      adicionarCriterioAnual,
      atualizarCriterioAnual,
      memoriaCalculo,
      encaminharRevisaoTecnica,
      aprovarRevisaoTecnica,
      isRecalculating,
      reprocessarCalculos,
      boletins,
      adicionarBoletim,
      reemitirBoletim,
      checklistsPorBoletim,
      checklistItems,
      atualizarChecklistItem,
      adicionarChecklistItem,
      canPublish,
      solicitarPublicacao,
      programarPublicacao,
      canaisExternos,
      reprocessarCanal,
      consolidadosAnuais,
      gerarConsolidadoAnual,
      relatorios,
      avisosCiclo,
      atualizarStatusAviso,
      cidadaosInscritos,
      adicionarCidadao,
      atualizarCidadao,
      instituicoesInscritas,
      adicionarInstituicao,
      atualizarInstituicao,
      perfisPermissao,
      auditoria,
      adicionarAuditoria,
      noticeMessage,
      setNoticeMessage,
      showToast,
    }),
    [
      showSpecRefs,
      toggleSpecRefs,
      spec,
      activeSubRoute,
      setActiveSubRoute,
      selectedBoletimCodigo,
      selectedPontoCodigo,
      selectedLoteId,
      session,
      switchPerfil,
      simulateSessionExpired,
      renewSicacsSession,
      canPerform,
      municipiosLitoraneos,
      pontos,
      adicionarPonto,
      atualizarPonto,
      reprocessarEnvioPontoAutoLab,
      lotesImportacao,
      adicionarLote,
      reprocessarLote,
      regrasConversao,
      adicionarRegraConversao,
      alterarSituacaoRegraConversao,
      dicionarioInconsistencias,
      tiposColeta,
      praias,
      adicionarPraia,
      atualizarPraia,
      gruposFuncionais,
      adicionarGrupo,
      atualizarGrupo,
      vinculosPontoGrupo,
      adicionarVinculo,
      atualizarVinculo,
      encerrarVinculo,
      resultadosAmostras,
      adicionarResultado,
      corrigirResultadoConveniado,
      laboratoriosConveniados,
      adicionarLaboratorio,
      atualizarLaboratorio,
      empresasOperadoras,
      adicionarEmpresaOperadora,
      atualizarEmpresaOperadora,
      estoque,
      atualizarEstoque,
      informacoesAdicionais,
      adicionarInformacaoAdicional,
      controleBandeiras,
      divergenciasCount,
      retornosTrocas,
      registrarRetornoTroca,
      planilhaTrocas,
      gerarPlanilhaTrocas,
      enviarPlanilhaTrocas,
      padroesLegais,
      adicionarPadraoLegal,
      atualizarPadraoLegal,
      criteriosOms,
      adicionarCriterioOms,
      atualizarCriterioOms,
      criteriosAnuais,
      adicionarCriterioAnual,
      atualizarCriterioAnual,
      memoriaCalculo,
      encaminharRevisaoTecnica,
      aprovarRevisaoTecnica,
      isRecalculating,
      reprocessarCalculos,
      boletins,
      adicionarBoletim,
      reemitirBoletim,
      checklistsPorBoletim,
      checklistItems,
      atualizarChecklistItem,
      adicionarChecklistItem,
      canPublish,
      solicitarPublicacao,
      programarPublicacao,
      canaisExternos,
      reprocessarCanal,
      consolidadosAnuais,
      gerarConsolidadoAnual,
      relatorios,
      avisosCiclo,
      atualizarStatusAviso,
      cidadaosInscritos,
      adicionarCidadao,
      atualizarCidadao,
      instituicoesInscritas,
      adicionarInstituicao,
      atualizarInstituicao,
      perfisPermissao,
      auditoria,
      adicionarAuditoria,
      noticeMessage,
      setNoticeMessage,
      showToast,
    ]
  );

  return <BalneabilidadeContext.Provider value={value}>{children}</BalneabilidadeContext.Provider>;
};

export const useBalneabilidade = () => {
  const context = useContext(BalneabilidadeContext);
  if (!context) {
    throw new Error('useBalneabilidade must be used within a BalneabilidadeProvider');
  }
  return context;
};
