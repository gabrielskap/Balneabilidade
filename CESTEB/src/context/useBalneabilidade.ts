import { createContext, useContext } from 'react';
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

export const BalneabilidadeContext = createContext<BalneabilidadeContextType | undefined>(undefined);

export const useBalneabilidade = () => {
  const context = useContext(BalneabilidadeContext);
  if (!context) {
    throw new Error('useBalneabilidade must be used within a BalneabilidadeProvider');
  }
  return context;
};
