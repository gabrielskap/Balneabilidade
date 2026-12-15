import React, { useState, useMemo } from 'react';
import { BrButton, BrTag, BrModal, BrInput, BrSelect } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { ModalVincularGrupo } from './modals/ModalVincularGrupo';
import type { PraiaDicionario, GrupoFuncional, VinculoPontoGrupo } from '../../../../types/balneabilidade';

export const PraiasGruposView: React.FC = () => {
  const {
    praias,
    adicionarPraia,
    atualizarPraia,
    gruposFuncionais,
    adicionarGrupo,
    atualizarGrupo,
    vinculosPontoGrupo,
    municipiosLitoraneos,
  } = useBalneabilidade();

  const [activeTab, setActiveTab] = useState<'praias-grupos' | 'vinculos-vigencias' | 'municipios'>('praias-grupos');

  // Vínculos modal state (UX-019)
  const [vinculoModalOpen, setVinculoModalOpen] = useState(false);
  const [vinculoEdicao, setVinculoEdicao] = useState<VinculoPontoGrupo | null>(null);
  const [vinculoModo, setVinculoModo] = useState<'INCLUIR' | 'ALTERAR' | 'ENCERRAR'>('INCLUIR');

  // Praia modal state (UX-002)
  const [buscaPraia, setBuscaPraia] = useState('');
  const [praiaModalOpen, setPraiaModalOpen] = useState(false);
  const [praiaEdicao, setPraiaEdicao] = useState<PraiaDicionario | null>(null);
  const [praiaNome, setPraiaNome] = useState('');
  const [praiaSigla, setPraiaSigla] = useState('');
  const [praiaExtensao, setPraiaExtensao] = useState('');
  const [praiaMunicipios, setPraiaMunicipios] = useState<string[]>([]);
  const [praiaAtivo, setPraiaAtivo] = useState(true);
  const [praiaErro, setPraiaErro] = useState<string | null>(null);

  // Grupo modal state (UX-005)
  const [grupoModalOpen, setGrupoModalOpen] = useState(false);
  const [grupoEdicao, setGrupoEdicao] = useState<GrupoFuncional | null>(null);
  const [grpNome, setGrpNome] = useState('');
  const [grpDesc, setGrpDesc] = useState('');
  const [grpApresenta, setGrpApresenta] = useState(true);
  const [grpRes1, setGrpRes1] = useState(false);
  const [grpDomingo, setGrpDomingo] = useState(false);
  const [grpExclusivo, setGrpExclusivo] = useState(false);
  const [grpMotivo, setGrpMotivo] = useState('');
  const [grpInicio, setGrpInicio] = useState('07/09/2026');
  const [grpFim, setGrpFim] = useState('');
  const [grpErro, setGrpErro] = useState<string | null>(null);

  // Municípios filtro (UX-003)
  const [buscaMunicipio, setBuscaMunicipio] = useState('');

  const praiasFiltradas = useMemo(() => {
    const q = buscaPraia.toLowerCase();
    return praias.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        p.sigla.toLowerCase().includes(q) ||
        p.municipios.some((m) => m.toLowerCase().includes(q))
    );
  }, [praias, buscaPraia]);

  const municipiosFiltrados = useMemo(() => {
    const q = buscaMunicipio.toLowerCase();
    return municipiosLitoraneos.filter(
      (m) =>
        m.nome.toLowerCase().includes(q) ||
        m.siglaLitoranea.toLowerCase().includes(q) ||
        m.ugrhiNome.toLowerCase().includes(q)
    );
  }, [municipiosLitoraneos, buscaMunicipio]);

  const openNovaPraia = () => {
    setPraiaEdicao(null);
    setPraiaNome('');
    setPraiaSigla('');
    setPraiaExtensao('');
    setPraiaMunicipios([]);
    setPraiaAtivo(true);
    setPraiaErro(null);
    setPraiaModalOpen(true);
  };

  const openEditarPraia = (pr: PraiaDicionario) => {
    setPraiaEdicao(pr);
    setPraiaNome(pr.nome);
    setPraiaSigla(pr.sigla);
    setPraiaExtensao(String(pr.extensaoMetros));
    setPraiaMunicipios(pr.municipios);
    setPraiaAtivo(pr.ativo);
    setPraiaErro(null);
    setPraiaModalOpen(true);
  };

  const togglePraiaMunicipio = (munNome: string) => {
    setPraiaMunicipios((prev) =>
      prev.includes(munNome) ? prev.filter((m) => m !== munNome) : [...prev, munNome]
    );
  };

  const handleSalvarPraia = () => {
    setPraiaErro(null);
    if (!praiaNome.trim() || !praiaSigla.trim()) {
      setPraiaErro('Nome da praia e Sigla são obrigatórios.');
      return;
    }
    if (praiaMunicipios.length === 0) {
      setPraiaErro('Selecione ao menos um município de abrangência (a praia pode pertencer a mais de um município).');
      return;
    }
    const ext = Number(praiaExtensao) || 0;
    if (praiaEdicao) {
      atualizarPraia({
        ...praiaEdicao,
        nome: praiaNome.trim(),
        sigla: praiaEdicao.sigla, // Sigla bloqueada após inclusão (BAL-REF023)
        extensaoMetros: ext,
        municipios: praiaMunicipios,
        municipio: praiaMunicipios.join(', '),
        ativo: praiaAtivo,
      });
    } else {
      adicionarPraia({
        id: `PR-${Date.now().toString().slice(-4)}`,
        nome: praiaNome.trim(),
        sigla: praiaSigla.trim().toUpperCase(),
        extensaoMetros: ext,
        municipios: praiaMunicipios,
        municipio: praiaMunicipios.join(', '),
        pontosCount: 0,
        ativo: praiaAtivo,
      });
    }
    setPraiaModalOpen(false);
  };

  const openNovoGrupo = () => {
    setGrupoEdicao(null);
    setGrpNome('');
    setGrpDesc('');
    setGrpApresenta(true);
    setGrpRes1(false);
    setGrpDomingo(false);
    setGrpExclusivo(false);
    setGrpMotivo('');
    setGrpInicio('07/09/2026');
    setGrpFim('');
    setGrpErro(null);
    setGrupoModalOpen(true);
  };

  const openEditarGrupo = (g: GrupoFuncional) => {
    setGrupoEdicao(g);
    setGrpNome(g.nome);
    setGrpDesc(g.descricaoRegra);
    setGrpApresenta(g.apresentaNoBoletim);
    setGrpRes1(g.consideraResultado1Ausencia);
    setGrpDomingo(g.geraDataDomingo);
    setGrpExclusivo(g.grupoExclusivo);
    setGrpMotivo(g.motivoCriacao);
    setGrpInicio(g.dataInicial);
    setGrpFim(g.dataFinal || '');
    setGrpErro(null);
    setGrupoModalOpen(true);
  };

  const handleSalvarGrupo = () => {
    setGrpErro(null);
    if (!grpNome.trim() || !grpMotivo.trim() || !grpInicio.trim()) {
      setGrpErro('Descrição do grupo, motivo e data inicial são obrigatórios.');
      return;
    }
    if (grupoEdicao) {
      atualizarGrupo({
        ...grupoEdicao,
        nome: grpNome.trim(),
        descricaoRegra: grpDesc.trim() || grpMotivo.trim(),
        apresentaNoBoletim: grpApresenta,
        consideraResultado1Ausencia: grpRes1,
        geraDataDomingo: grpDomingo,
        grupoExclusivo: grpExclusivo,
        motivoCriacao: grpMotivo.trim(),
        dataInicial: grpInicio.trim(),
        dataFinal: grpFim.trim() || undefined,
      });
    } else {
      adicionarGrupo({
        id: `GRP-${Date.now().toString().slice(-4)}`,
        nome: grpNome.trim(),
        descricaoRegra: grpDesc.trim() || grpMotivo.trim(),
        apresentaNoBoletim: grpApresenta,
        consideraResultado1Ausencia: grpRes1,
        geraDataDomingo: grpDomingo,
        grupoExclusivo: grpExclusivo,
        motivoCriacao: grpMotivo.trim(),
        dataInicial: grpInicio.trim(),
        dataFinal: grpFim.trim() || undefined,
        pontosCount: 0,
        corTag: 'blue',
      });
    }
    setGrupoModalOpen(false);
  };

  const openVinculoModal = (modo: 'INCLUIR' | 'ALTERAR' | 'ENCERRAR', vinculo: VinculoPontoGrupo | null = null) => {
    setVinculoModo(modo);
    setVinculoEdicao(vinculo);
    setVinculoModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            01 CADASTROS E 04 DADOS E GRUPOS
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Praias, Municípios e Grupos de Ponto
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Cadastro de praias, consulta de municípios litorâneos, grupos de pontos e vínculos dos pontos aos grupos com período de vigência.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <BrButton variant="secondary" icon="fas fa-umbrella-beach" onClick={openNovaPraia}>
            Nova praia
          </BrButton>
          <BrButton variant="primary" icon="fas fa-link" onClick={() => openVinculoModal('INCLUIR', null)}>
            Novo vínculo
          </BrButton>
        </div>
      </div>

      {/* Abas */}
      <div className="border-b border-gov-border flex gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('praias-grupos')}
          className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'praias-grupos'
              ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30'
              : 'border-transparent text-gov-text-muted hover:text-gov-background-dark'
          }`}
        >
          Praias e Grupos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('vinculos-vigencias')}
          className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'vinculos-vigencias'
              ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30'
              : 'border-transparent text-gov-text-muted hover:text-gov-background-dark'
          }`}
        >
          Vínculos e Vigências ({vinculosPontoGrupo.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('municipios')}
          className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'municipios'
              ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30'
              : 'border-transparent text-gov-text-muted hover:text-gov-background-dark'
          }`}
        >
          Municípios litorâneos (consulta)
        </button>
      </div>

      {activeTab === 'praias-grupos' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Dicionário Praia */}
          <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gov-border pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-gov-background-dark">
                  Praias
                </h3>
                <p className="text-xs text-gov-text-muted mt-0.5">
                  A sigla não pode ser alterada após a inclusão; a praia pode pertencer a mais de um município.
                </p>
              </div>
              <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovaPraia}>
                Nova praia
              </BrButton>
            </div>

            <BrInput
              label="Pesquisar praia ou município"
              placeholder="Ex: Gonzaga, ITR, Santos..."
              value={buscaPraia}
              onChange={(e) => setBuscaPraia(e.target.value)}
            />

            <div className="overflow-x-auto border border-gov-border max-h-[340px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">Sigla</th>
                    <th className="py-2.5 px-3">Praia / Extensão</th>
                    <th className="py-2.5 px-3">Municípios</th>
                    <th className="py-2.5 px-3 text-center">Situação</th>
                    <th className="py-2.5 px-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gov-gray-10">
                  {praiasFiltradas.map((pr) => (
                    <tr key={pr.id} className="hover:bg-gov-gray-2">
                      <td className="py-2.5 px-3 font-mono font-bold text-cetesb-dark">{pr.sigla}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-gov-background-dark">{pr.nome}</div>
                        <div className="text-[11px] text-gov-text-muted">{pr.extensaoMetros} m</div>
                      </td>
                      <td className="py-2.5 px-3 text-gov-text">{pr.municipios.join(', ')}</td>
                      <td className="py-2.5 px-3 text-center">
                        <BrTag variant={pr.ativo ? 'success' : 'neutral'} density="small">
                          {pr.ativo ? 'Ativa' : 'Inativa'}
                        </BrTag>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditarPraia(pr)}
                          className="text-cetesb hover:text-cetesb-dark font-bold"
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Grupos Funcionais */}
          <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-gov-border pb-3">
              <div>
                <h3 className="font-heading font-bold text-base text-gov-background-dark">
                  Grupos de pontos
                </h3>
                <p className="text-xs text-gov-text-muted mt-0.5">
                  Indicadores do grupo e período de vigência
                </p>
              </div>
              <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovoGrupo}>
                Novo grupo
              </BrButton>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {gruposFuncionais.map((grp) => (
                <div key={grp.id} className="p-4 border border-gov-border bg-gov-gray-2 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading font-bold text-sm text-gov-background-dark">
                      {grp.nome}
                    </span>
                    <div className="flex items-center gap-2">
                      <BrTag variant="info" density="small">{grp.pontosCount} pontos</BrTag>
                      <button
                        type="button"
                        onClick={() => openEditarGrupo(grp)}
                        className="text-xs font-bold text-cetesb hover:underline"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-gov-text">{grp.descricaoRegra}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <BrTag variant={grp.apresentaNoBoletim ? 'success' : 'neutral'} density="small">
                      Apresenta boletim: {grp.apresentaNoBoletim ? 'Sim' : 'Não'}
                    </BrTag>
                    <BrTag variant={grp.consideraResultado1Ausencia ? 'warning' : 'neutral'} density="small">
                      Res. 1 ausência: {grp.consideraResultado1Ausencia ? 'Sim' : 'Não'}
                    </BrTag>
                    <BrTag variant={grp.geraDataDomingo ? 'info' : 'neutral'} density="small">
                      Domingo AutoLab: {grp.geraDataDomingo ? 'Sim' : 'Não'}
                    </BrTag>
                    <BrTag variant={grp.grupoExclusivo ? 'danger' : 'neutral'} density="small">
                      Exclusivo: {grp.grupoExclusivo ? 'Sim' : 'Não'}
                    </BrTag>
                  </div>
                  <p className="text-[11px] text-gov-text-muted">
                    Vigência: {grp.dataInicial} {grp.dataFinal ? `até ${grp.dataFinal}` : '(sem fim definido)'} · Motivo: {grp.motivoCriacao}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'vinculos-vigencias' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Vínculos dos pontos aos grupos
              </h3>
              <p className="text-xs text-gov-text-muted mt-0.5">
                Alterar edita o vínculo selecionado sem duplicar; Encerrar informa a data final e preserva o histórico. Os períodos de um mesmo ponto e grupo não podem se sobrepor.
              </p>
            </div>
            <BrButton variant="primary" density="small" icon="fas fa-plus" onClick={() => openVinculoModal('INCLUIR', null)}>
              Incluir vínculo
            </BrButton>
          </div>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Ponto</th>
                  <th className="py-3 px-4">Grupo</th>
                  <th className="py-3 px-4">Início</th>
                  <th className="py-3 px-4">Fim</th>
                  <th className="py-3 px-4">Motivo / Dias</th>
                  <th className="py-3 px-4 text-center">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {vinculosPontoGrupo.map((vin) => (
                  <tr key={vin.id} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-4 font-mono font-bold text-gov-background-dark">{vin.pontoCodigo}</td>
                    <td className="py-3 px-4 font-semibold text-cetesb-dark">{vin.grupoNome}</td>
                    <td className="py-3 px-4">{vin.inicioVigencia}</td>
                    <td className="py-3 px-4">{vin.fimVigencia || '—'}</td>
                    <td className="py-3 px-4 max-w-xs truncate">
                      {vin.motivo || '—'}
                      {vin.diasColetaIntensificada?.length ? ` (${vin.diasColetaIntensificada.join(', ')})` : ''}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <BrTag variant={vin.situacao === 'VIGENTE' ? 'success' : 'neutral'} density="small">
                        {vin.situacao === 'VIGENTE' ? 'Vigente' : 'Encerrado'}
                      </BrTag>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openVinculoModal('ALTERAR', vin)}
                        className="text-cetesb hover:text-cetesb-dark font-bold"
                      >
                        Alterar
                      </button>
                      {vin.situacao === 'VIGENTE' && (
                        <button
                          type="button"
                          onClick={() => openVinculoModal('ENCERRAR', vin)}
                          className="text-gov-status-impropria-text hover:underline font-bold"
                        >
                          Encerrar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'municipios' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="border-b border-gov-border pb-3">
            <h3 className="font-heading font-bold text-base text-gov-background-dark">
              Municípios litorâneos — somente consulta
            </h3>
            <p className="text-xs text-gov-text-muted mt-0.5">
              Os dados oficiais do município vêm do cadastro corporativo do Estado; a sigla litorânea e a indicação de convênio são mantidas pela equipe técnica.
            </p>
          </div>

          <BrInput
            label="Pesquisar município, sigla ou bacia (UGRHI)"
            placeholder="Ex: Santos, UBT, Baixada..."
            value={buscaMunicipio}
            onChange={(e) => setBuscaMunicipio(e.target.value)}
          />

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Município</th>
                  <th className="py-3 px-4">Bacia (UGRHI)</th>
                  <th className="py-3 px-4">Sigla Litorânea</th>
                  <th className="py-3 px-4 text-center">Conveniado</th>
                  <th className="py-3 px-4 text-center">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {municipiosFiltrados.map((m) => (
                  <tr key={m.codigoIbge} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-4 font-bold text-gov-background-dark">{m.nome} ({m.uf})</td>
                    <td className="py-3 px-4">{m.ugrhiNome}</td>
                    <td className="py-3 px-4 font-mono font-bold text-cetesb-dark">{m.siglaLitoranea}</td>
                    <td className="py-3 px-4 text-center">
                      <BrTag variant={m.conveniado ? 'info' : 'neutral'} density="small">
                        {m.conveniado ? 'Sim' : 'Não'}
                      </BrTag>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <BrTag variant={m.ativo ? 'success' : 'neutral'} density="small">
                        {m.ativo ? 'Ativo' : 'Inativo'}
                      </BrTag>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Praia (US_002 / US_003) */}
      <BrModal
        isOpen={praiaModalOpen}
        onClose={() => setPraiaModalOpen(false)}
        title={praiaEdicao ? `Alterar praia: ${praiaEdicao.nome} (${praiaEdicao.sigla})` : 'Cadastrar nova praia'}
        subtitle="Sigla imutável após inclusão. Permite vincular múltiplos municípios."
        maxWidth="580px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setPraiaModalOpen(false)}>
              Cancelar
            </BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarPraia}>
              Salvar praia
            </BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {praiaErro && (
            <GovMessage severity="danger" title="Validação" onClose={() => setPraiaErro(null)}>
              {praiaErro}
            </GovMessage>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <BrInput label="Nome da praia *" value={praiaNome} onChange={(e) => setPraiaNome(e.target.value)} />
            </div>
            <BrInput
              label="Sigla *"
              value={praiaSigla}
              disabled={Boolean(praiaEdicao)}
              placeholder="Ex: GNZ"
              onChange={(e) => setPraiaSigla(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrInput
              label="Extensão (metros)"
              type="number"
              value={praiaExtensao}
              onChange={(e) => setPraiaExtensao(e.target.value)}
            />
            <BrSelect
              label="Situação"
              value={praiaAtivo ? 'Ativo' : 'Inativo'}
              onChange={(e) => setPraiaAtivo(e.target.value === 'Ativo')}
              options={[
                { value: 'Ativo', label: 'Ativo' },
                { value: 'Inativo', label: 'Inativo' },
              ]}
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gov-background-dark block mb-2">
              Municípios de abrangência (Banco Único) *
            </label>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 border border-gov-border rounded-gov-sm">
              {municipiosLitoraneos.filter((m) => m.ativo).map((m) => {
                const selected = praiaMunicipios.includes(m.nome);
                return (
                  <button
                    key={m.codigoIbge}
                    type="button"
                    onClick={() => togglePraiaMunicipio(m.nome)}
                    className={`px-2.5 py-1 rounded-gov-sm text-xs font-bold border ${
                      selected
                        ? 'bg-cetesb text-white border-cetesb'
                        : 'bg-gov-pure-0 text-gov-text border-gov-border'
                    }`}
                  >
                    {m.nome}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </BrModal>

      {/* Modal Grupo (US_009 / US_010) */}
      <BrModal
        isOpen={grupoModalOpen}
        onClose={() => setGrupoModalOpen(false)}
        title={grupoEdicao ? `Alterar grupo: ${grupoEdicao.nome}` : 'Cadastrar grupo de pontos'}
        subtitle="Indicadores do grupo e período de vigência."
        maxWidth="600px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setGrupoModalOpen(false)}>
              Cancelar
            </BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarGrupo}>
              Salvar grupo
            </BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {grpErro && (
            <GovMessage severity="danger" title="Validação" onClose={() => setGrpErro(null)}>
              {grpErro}
            </GovMessage>
          )}
          <BrInput label="Descrição do grupo *" value={grpNome} onChange={(e) => setGrpNome(e.target.value)} />
          <BrInput label="Regra / Observação" value={grpDesc} onChange={(e) => setGrpDesc(e.target.value)} />
          <BrInput label="Motivo da criação *" value={grpMotivo} onChange={(e) => setGrpMotivo(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrInput label="Data inicial *" placeholder="DD/MM/AAAA" value={grpInicio} onChange={(e) => setGrpInicio(e.target.value)} />
            <BrInput label="Data final" placeholder="DD/MM/AAAA" value={grpFim} onChange={(e) => setGrpFim(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center gap-2 p-2.5 border border-gov-border rounded-gov-sm cursor-pointer">
              <input type="checkbox" checked={grpApresenta} onChange={(e) => setGrpApresenta(e.target.checked)} />
              <span>Apresenta no boletim</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 border border-gov-border rounded-gov-sm cursor-pointer">
              <input type="checkbox" checked={grpRes1} onChange={(e) => setGrpRes1(e.target.checked)} />
              <span>Considera resultado 1 na ausência</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 border border-gov-border rounded-gov-sm cursor-pointer">
              <input type="checkbox" checked={grpDomingo} onChange={(e) => setGrpDomingo(e.target.checked)} />
              <span>Gera data de domingo (somente AutoLab)</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 border border-gov-border rounded-gov-sm cursor-pointer">
              <input type="checkbox" checked={grpExclusivo} onChange={(e) => setGrpExclusivo(e.target.checked)} />
              <span>Grupo exclusivo</span>
            </label>
          </div>
        </div>
      </BrModal>

      <ModalVincularGrupo
        isOpen={vinculoModalOpen}
        onClose={() => setVinculoModalOpen(false)}
        vinculoEdicao={vinculoEdicao}
        modo={vinculoModo}
      />
    </div>
  );
};
