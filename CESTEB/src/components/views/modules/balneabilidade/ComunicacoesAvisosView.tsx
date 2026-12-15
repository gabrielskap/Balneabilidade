import React, { useState, useMemo } from 'react';
import { BrButton, BrTag, BrModal, BrInput, BrSelect } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import type { CidadaoInscrito, InstituicaoInscrita } from '../../../../types/balneabilidade';
import { sanitizeUiText } from '../../../../utils/specRefs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OPCOES_RECEBIMENTO = ['Todos os tipos', 'Semanal', 'Emergencial', 'Município conveniado', 'Intensificado'];
const SITUACAO_OPCOES = [
  { value: 'Ativo', label: 'Ativo' },
  { value: 'Pendente', label: 'Pendente de confirmação' },
  { value: 'Inativo', label: 'Inativo' },
];

const EmptyState: React.FC<{ icon: string; texto: string }> = ({ icon, texto }) => (
  <div className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-gov-border text-xs text-gov-text-muted">
    <i className={`fas ${icon} text-xl`} aria-hidden="true" />
    {texto}
  </div>
);

export const ComunicacoesAvisosView: React.FC = () => {
  const {
    avisosCiclo,
    atualizarStatusAviso,
    cidadaosInscritos,
    adicionarCidadao,
    atualizarCidadao,
    instituicoesInscritas,
    adicionarInstituicao,
    atualizarInstituicao,
    municipiosLitoraneos,
    setActiveSubRoute,
  } = useBalneabilidade();
  const [cidErro, setCidErro] = useState<string | null>(null);
  const [instErro, setInstErro] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'avisos' | 'cidadaos' | 'instituicoes' | 'operacional'>('avisos');

  // Filtros de Avisos (UX-013: US_037)
  const [filtroAssunto, setFiltroAssunto] = useState('');
  const [filtroData, setFiltroData] = useState('');

  // Filtros de Destinatários (UX-011: US_031–035)
  const [buscaCidadao, setBuscaCidadao] = useState('');
  const [buscaInst, setBuscaInst] = useState('');

  // Modal Cidadão (CETESB)
  const [cidModalOpen, setCidModalOpen] = useState(false);
  const [cidEdicao, setCidEdicao] = useState<CidadaoInscrito | null>(null);
  const [cidNome, setCidNome] = useState('');
  const [cidEmail, setCidEmail] = useState('');
  const [cidMun, setCidMun] = useState('Santos');
  const [cidUf, setCidUf] = useState('SP');
  const [cidTipo, setCidTipo] = useState('Todos os tipos');
  const [cidSit, setCidSit] = useState<'Ativo' | 'Inativo' | 'Pendente'>('Ativo');

  // Modal Instituição
  const [instModalOpen, setInstModalOpen] = useState(false);
  const [instEdicao, setInstEdicao] = useState<InstituicaoInscrita | null>(null);
  const [instOrgao, setInstOrgao] = useState('');
  const [instResp, setInstResp] = useState('');
  const [instEmail, setInstEmail] = useState('');
  const [instMun, setInstMun] = useState('Santos');
  const [instUf, setInstUf] = useState('SP');
  const [instEscopo, setInstEscopo] = useState('Todos os tipos de boletim');
  const [instSit, setInstSit] = useState<'Ativo' | 'Inativo' | 'Pendente'>('Ativo');

  const avisosFiltrados = useMemo(() => {
    return [...avisosCiclo]
      .sort((a, b) => b.dataIso.localeCompare(a.dataIso)) // Ordem decrescente (US_037)
      .filter((a) => {
        const matchAssunto =
          !filtroAssunto.trim() ||
          a.titulo.toLowerCase().includes(filtroAssunto.toLowerCase()) ||
          a.detalhe.toLowerCase().includes(filtroAssunto.toLowerCase());
        const matchData = !filtroData.trim() || a.dataHora.includes(filtroData.trim());
        return matchAssunto && matchData;
      });
  }, [avisosCiclo, filtroAssunto, filtroData]);

  const cidadaosFiltrados = useMemo(() => {
    const q = buscaCidadao.toLowerCase();
    return cidadaosInscritos.filter(
      (c) =>
        c.nome.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.municipio.toLowerCase().includes(q)
    );
  }, [cidadaosInscritos, buscaCidadao]);

  const instituicoesFiltradas = useMemo(() => {
    const q = buscaInst.toLowerCase();
    return instituicoesInscritas.filter(
      (i) =>
        i.orgao.toLowerCase().includes(q) ||
        i.responsavel.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q)
    );
  }, [instituicoesInscritas, buscaInst]);

  const openNovoCidadao = () => {
    setCidEdicao(null);
    setCidNome('');
    setCidEmail('');
    setCidMun('Santos');
    setCidUf('SP');
    setCidTipo('Todos os tipos');
    setCidSit('Ativo');
    setCidErro(null);
    setCidModalOpen(true);
  };

  const openEditarCidadao = (c: CidadaoInscrito) => {
    setCidEdicao(c);
    setCidNome(c.nome);
    setCidEmail(c.email);
    setCidMun(c.municipio);
    setCidUf(c.uf);
    setCidTipo(c.boletimSolicitado);
    setCidSit(c.situacao);
    setCidErro(null);
    setCidModalOpen(true);
  };

  const handleSalvarCidadao = () => {
    setCidErro(null);
    if (!cidNome.trim() || !cidEmail.trim()) {
      setCidErro('Informe o nome e o e-mail do cidadão.');
      return;
    }
    if (!EMAIL_RE.test(cidEmail.trim())) {
      setCidErro('Informe um e-mail válido.');
      return;
    }
    if (cidadaosInscritos.some((c) => c.email.toLowerCase() === cidEmail.trim().toLowerCase() && c.id !== cidEdicao?.id)) {
      setCidErro('Este e-mail já está inscrito.');
      return;
    }
    if (cidEdicao) {
      atualizarCidadao({
        ...cidEdicao,
        nome: cidNome.trim(),
        email: cidEmail.trim(),
        municipio: cidMun,
        uf: cidUf,
        municipioPraia: `${cidMun} (Todas)`,
        boletimSolicitado: cidTipo,
        situacao: cidSit,
      });
    } else {
      adicionarCidadao({
        nome: cidNome.trim(),
        email: cidEmail.trim(),
        municipio: cidMun,
        uf: cidUf,
        municipioPraia: `${cidMun} (Todas)`,
        boletimSolicitado: cidTipo,
        situacao: cidSit,
      });
    }
    setCidModalOpen(false);
  };

  const openNovaInst = () => {
    setInstEdicao(null);
    setInstOrgao('');
    setInstResp('');
    setInstEmail('');
    setInstMun('Santos');
    setInstUf('SP');
    setInstEscopo('Todos os tipos de boletim');
    setInstSit('Ativo');
    setInstErro(null);
    setInstModalOpen(true);
  };

  const openEditarInst = (i: InstituicaoInscrita) => {
    setInstEdicao(i);
    setInstOrgao(i.orgao);
    setInstResp(i.responsavel);
    setInstEmail(i.email);
    setInstMun(i.municipio);
    setInstUf(i.uf);
    setInstEscopo(i.escopoAviso);
    setInstSit(i.situacao);
    setInstErro(null);
    setInstModalOpen(true);
  };

  const handleSalvarInst = () => {
    setInstErro(null);
    if (!instOrgao.trim() || !instResp.trim() || !instEmail.trim()) {
      setInstErro('Informe a instituição, o responsável e o e-mail.');
      return;
    }
    if (!EMAIL_RE.test(instEmail.trim())) {
      setInstErro('Informe um e-mail válido.');
      return;
    }
    if (instituicoesInscritas.some((i) => i.email.toLowerCase() === instEmail.trim().toLowerCase() && i.id !== instEdicao?.id)) {
      setInstErro('Este e-mail já está cadastrado para outra instituição.');
      return;
    }
    if (instEdicao) {
      atualizarInstituicao({
        ...instEdicao,
        orgao: instOrgao.trim(),
        responsavel: instResp.trim(),
        email: instEmail.trim(),
        municipio: instMun,
        uf: instUf,
        escopoAviso: instEscopo,
        situacao: instSit,
      });
    } else {
      adicionarInstituicao({
        orgao: instOrgao.trim(),
        responsavel: instResp.trim(),
        email: instEmail.trim(),
        municipio: instMun,
        uf: instUf,
        escopoAviso: instEscopo,
        situacao: instSit,
      });
    }
    setInstModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
          CADASTROS DE DESTINATÁRIOS E AVISOS
        </span>
        <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
          Comunicações e Avisos
        </h1>
        <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
          Consulta de avisos do ciclo, manutenção de cidadãos e instituições inscritos e eventos que geram comunicação por e-mail.
        </p>
      </div>

      <div className="border-b border-gov-border flex gap-2 overflow-x-auto">
        {[
          { id: 'avisos', label: `Avisos do Ciclo (${avisosCiclo.length})` },
          { id: 'cidadaos', label: `Cidadãos (${cidadaosInscritos.length})` },
          { id: 'instituicoes', label: `Instituições (${instituicoesInscritas.length})` },
          { id: 'operacional', label: 'Eventos e destinatários' },
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setActiveTab(tb.id as typeof activeTab)}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap ${
              activeTab === tb.id ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30' : 'border-transparent text-gov-text-muted'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {activeTab === 'avisos' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrInput label="Filtrar por assunto / ocorrência" placeholder="Ex: estoque, lote, PG-007..." value={filtroAssunto} onChange={(e) => setFiltroAssunto(e.target.value)} />
            <BrInput label="Filtrar por data" placeholder="Ex: 07/09/2026" value={filtroData} onChange={(e) => setFiltroData(e.target.value)} />
          </div>

          <div className="space-y-3">
            {avisosFiltrados.length === 0 && (
              <EmptyState icon="fa-bell-slash" texto={avisosCiclo.length === 0 ? 'Nenhum aviso registrado no ciclo.' : 'Nenhum aviso encontrado para os filtros informados.'} />
            )}
            {avisosFiltrados.map((av) => (
              <div key={av.id} className="p-4 border border-gov-border bg-gov-gray-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <BrTag variant={av.tipo === 'Inconsistência' ? 'danger' : av.tipo === 'Alerta' ? 'warning' : 'info'} density="small">
                      {av.origemModulo} · {av.tipo}
                    </BrTag>
                    <span className="font-mono text-gov-text-muted">{av.dataHora}</span>
                    {av.entidadeRelacionada && <span className="font-mono font-bold text-cetesb-dark">{av.entidadeRelacionada}</span>}
                  </div>
                  <p className="font-bold text-sm text-gov-background-dark">{sanitizeUiText(av.titulo)}</p>
                  <p className="text-gov-text-muted">{sanitizeUiText(av.detalhe)}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <BrTag variant={av.status === 'Resolvido' ? 'success' : 'warning'} density="small">{av.status}</BrTag>
                  {av.rotaDestino && (
                    <BrButton variant="secondary" density="small" onClick={() => setActiveSubRoute(av.rotaDestino!)}>
                      Abrir origem
                    </BrButton>
                  )}
                  {av.status !== 'Resolvido' && (
                    <BrButton variant="primary" density="small" onClick={() => atualizarStatusAviso(av.id, 'Resolvido')}>
                      Marcar como tratado
                    </BrButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'cidadaos' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex-1">
              <BrInput label="Pesquisar cidadão (nome, e-mail, município)" value={buscaCidadao} onChange={(e) => setBuscaCidadao(e.target.value)} />
            </div>
            <BrButton variant="primary" density="small" icon="fas fa-plus" onClick={openNovoCidadao}>
              Novo cidadão
            </BrButton>
          </div>
          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                  <th className="py-2.5 px-3">Nome / E-mail</th>
                  <th className="py-2.5 px-3">Município / UF</th>
                  <th className="py-2.5 px-3">Opção de recebimento</th>
                  <th className="py-2.5 px-3 text-center">Situação</th>
                  <th className="py-2.5 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {cidadaosFiltrados.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-3">
                      <EmptyState icon="fa-user-slash" texto="Nenhum cidadão encontrado." />
                    </td>
                  </tr>
                )}
                {cidadaosFiltrados.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3">
                      <div className="font-bold">{c.nome}</div>
                      <div className="text-gov-text-muted">{c.email}</div>
                    </td>
                    <td className="py-2.5 px-3">{c.municipio} / {c.uf}</td>
                    <td className="py-2.5 px-3">{c.boletimSolicitado}</td>
                    <td className="py-2.5 px-3 text-center">
                      <BrTag variant={c.situacao === 'Ativo' ? 'success' : c.situacao === 'Pendente' ? 'warning' : 'neutral'} density="small">{c.situacao}</BrTag>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button type="button" onClick={() => openEditarCidadao(c)} className="text-cetesb font-bold hover:underline">
                        Alterar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'instituicoes' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex-1">
              <BrInput label="Pesquisar instituição, responsável ou e-mail" value={buscaInst} onChange={(e) => setBuscaInst(e.target.value)} />
            </div>
            <BrButton variant="primary" density="small" icon="fas fa-plus" onClick={openNovaInst}>
              Nova instituição
            </BrButton>
          </div>
          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                  <th className="py-2.5 px-3">Instituição / Responsável</th>
                  <th className="py-2.5 px-3">E-mail</th>
                  <th className="py-2.5 px-3">Município / UF</th>
                  <th className="py-2.5 px-3">Escopo</th>
                  <th className="py-2.5 px-3 text-center">Situação</th>
                  <th className="py-2.5 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {instituicoesFiltradas.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-3">
                      <EmptyState icon="fa-building" texto="Nenhuma instituição encontrada." />
                    </td>
                  </tr>
                )}
                {instituicoesFiltradas.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2.5 px-3">
                      <div className="font-bold">{i.orgao}</div>
                      <div className="text-gov-text-muted">Resp: {i.responsavel}</div>
                    </td>
                    <td className="py-2.5 px-3">{i.email}</td>
                    <td className="py-2.5 px-3">{i.municipio} / {i.uf}</td>
                    <td className="py-2.5 px-3">{i.escopoAviso}</td>
                    <td className="py-2.5 px-3 text-center">
                      <BrTag variant={i.situacao === 'Ativo' ? 'success' : 'neutral'} density="small">{i.situacao}</BrTag>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button type="button" onClick={() => openEditarInst(i)} className="text-cetesb font-bold hover:underline">
                        Alterar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'operacional' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4 text-xs">
          <GovMessage severity="info" title="Eventos que geram comunicação">
            A configuração do servidor de e-mail é técnica e não faz parte desta tela. Abaixo estão os eventos operacionais e seus destinatários.
          </GovMessage>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border border-gov-border bg-gov-gray-2 space-y-1">
              <strong className="text-sm">1. Estoque abaixo do limite</strong>
              <p className="text-gov-text-muted">Destinatário: Setor CETESB responsável por bandeiras.</p>
            </div>
            <div className="p-4 border border-gov-border bg-gov-gray-2 space-y-1">
              <strong className="text-sm">2. Planilha de trocas e retorno</strong>
              <p className="text-gov-text-muted">A planilha vai para os e-mails da empresa operadora ativa; o retorno notifica a CETESB.</p>
            </div>
            <div className="p-4 border border-gov-border bg-gov-gray-2 space-y-1">
              <strong className="text-sm">3. Inconsistências na carga do AutoLab</strong>
              <p className="text-gov-text-muted">Destinatário: equipe técnica CETESB, com indicação do lote de origem.</p>
            </div>
            <div className="p-4 border border-gov-border bg-gov-gray-2 space-y-1">
              <strong className="text-sm">4. Boletim publicado</strong>
              <p className="text-gov-text-muted">Destinatários: cidadãos e instituições ativos, somente após a publicação oficial.</p>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cidadão */}
      <BrModal
        isOpen={cidModalOpen}
        onClose={() => setCidModalOpen(false)}
        title={cidEdicao ? `Alterar cidadão: ${cidEdicao.nome}` : 'Cadastrar cidadão'}
        maxWidth="540px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setCidModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarCidadao}>Salvar</BrButton>
          </>
        }
      >
        <div className="space-y-3">
          {cidErro && (
            <GovMessage severity="danger" title="Validação" onClose={() => setCidErro(null)}>
              {cidErro}
            </GovMessage>
          )}
          <BrInput label="Nome *" value={cidNome} onChange={(e) => setCidNome(e.target.value)} />
          <BrInput label="E-mail *" value={cidEmail} onChange={(e) => setCidEmail(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <BrSelect label="Município" value={cidMun} onChange={(e) => setCidMun(e.target.value)} options={municipiosLitoraneos.map((m) => ({ value: m.nome, label: m.nome }))} />
            <BrInput label="UF" value={cidUf} onChange={(e) => setCidUf(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <BrSelect label="Opção de recebimento" value={cidTipo} onChange={(e) => setCidTipo(e.target.value)} options={OPCOES_RECEBIMENTO.map((o) => ({ value: o, label: o }))} />
            <BrSelect label="Situação" value={cidSit} onChange={(e) => setCidSit(e.target.value as CidadaoInscrito['situacao'])} options={SITUACAO_OPCOES} />
          </div>
        </div>
      </BrModal>

      {/* Modal Instituição */}
      <BrModal
        isOpen={instModalOpen}
        onClose={() => setInstModalOpen(false)}
        title={instEdicao ? `Alterar instituição: ${instEdicao.orgao}` : 'Cadastrar instituição'}
        maxWidth="560px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setInstModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarInst}>Salvar</BrButton>
          </>
        }
      >
        <div className="space-y-3">
          {instErro && (
            <GovMessage severity="danger" title="Validação" onClose={() => setInstErro(null)}>
              {instErro}
            </GovMessage>
          )}
          <BrInput label="Instituição / Órgão *" value={instOrgao} onChange={(e) => setInstOrgao(e.target.value)} />
          <BrInput label="Responsável *" value={instResp} onChange={(e) => setInstResp(e.target.value)} />
          <BrInput label="E-mail *" value={instEmail} onChange={(e) => setInstEmail(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <BrSelect label="Município" value={instMun} onChange={(e) => setInstMun(e.target.value)} options={municipiosLitoraneos.map((m) => ({ value: m.nome, label: m.nome }))} />
            <BrInput label="UF" value={instUf} onChange={(e) => setInstUf(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <BrInput label="Escopo de recebimento" value={instEscopo} onChange={(e) => setInstEscopo(e.target.value)} />
            <BrSelect label="Situação" value={instSit} onChange={(e) => setInstSit(e.target.value as InstituicaoInscrita['situacao'])} options={SITUACAO_OPCOES} />
          </div>
        </div>
      </BrModal>
    </div>
  );
};
