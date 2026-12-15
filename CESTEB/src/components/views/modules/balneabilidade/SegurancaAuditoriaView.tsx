import React, { useState, useMemo } from 'react';
import { BrTag, BrInput, BrSelect, BrButton } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { sanitizeUiText } from '../../../../utils/specRefs';

const PERFIL_LABEL: Record<string, string> = {
  CETESB: 'Equipe CETESB',
  LABORATORIO: 'Laboratório conveniado',
  OPERADORA: 'Empresa operadora de bandeiras',
  PUBLICO: 'Público (sem login)',
};
const INTEGRACAO_LABEL: Record<string, string> = {
  SUCESSO: 'Sucesso',
  PARCIAL: 'Parcial',
  FALHA: 'Falha',
  'N/A': 'Não se aplica',
};

export const SegurancaAuditoriaView: React.FC = () => {
  const { perfisPermissao, auditoria, session } = useBalneabilidade();
  const [busca, setBusca] = useState('');
  const [moduloFiltro, setModuloFiltro] = useState('TODOS');
  const [integracaoFiltro, setIntegracaoFiltro] = useState('TODOS');

  const eventosFiltrados = useMemo(() => {
    const q = busca.toLowerCase();
    return auditoria.filter((ev) => {
      const matchModulo = moduloFiltro === 'TODOS' || ev.modulo === moduloFiltro;
      const matchInteg = integracaoFiltro === 'TODOS' || (ev.resultadoIntegracao || 'N/A') === integracaoFiltro;
      const matchText =
        !q ||
        ev.acao.toLowerCase().includes(q) ||
        ev.entidade.toLowerCase().includes(q) ||
        ev.usuario.toLowerCase().includes(q) ||
        ev.funcionalidade.toLowerCase().includes(q) ||
        ev.detalheMotivo.toLowerCase().includes(q);
      return matchModulo && matchInteg && matchText;
    });
  }, [auditoria, busca, moduloFiltro, integracaoFiltro]);

  const handleExportCsv = () => {
    const headers = ['Data/Hora', 'Usuario', 'Modulo', 'Funcionalidade', 'Acao', 'Entidade', 'Valor anterior', 'Valor novo', 'Integracao', 'Detalhe'];
    const rows = eventosFiltrados.map((e) => [
      e.dataHora,
      e.usuario,
      e.modulo,
      sanitizeUiText(e.funcionalidade),
      e.acao,
      e.entidade,
      e.valorAnterior || '',
      e.valorNovo || '',
      INTEGRACAO_LABEL[e.resultadoIntegracao || 'N/A'] || e.resultadoIntegracao,
      sanitizeUiText(e.detalheMotivo).replace(/;/g, ','),
    ]);
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', 'auditoria-unificada-cetesb.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            SEGURANÇA DE ACESSO E AUDITORIA UNIFICADA
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Segurança e Auditoria
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Acesso autorizado pelo login corporativo da CETESB, sem cadastro de senhas próprio, e trilha de auditoria somente para leitura.
          </p>
        </div>

        <BrButton variant="secondary" icon="fas fa-download" disabled={eventosFiltrados.length === 0} onClick={handleExportCsv}>
          Exportar trilha (CSV)
        </BrButton>
      </div>

      <GovMessage severity="info" title={`Sessão ativa: ${session.usuarioNome} (${PERFIL_LABEL[session.perfil] || session.perfil})`}>
        A matriz abaixo mostra o que cada perfil de acesso pode fazer no sistema.
      </GovMessage>

      {/* Matriz de Perfis */}
      <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-3">
        <h3 className="font-heading font-bold text-base text-gov-background-dark">
          Perfis de acesso e permissões
        </h3>
        <div className="overflow-x-auto border border-gov-border">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                <th className="py-2.5 px-3">Perfil</th>
                <th className="py-2.5 px-3 text-center">Importar / Incluir</th>
                <th className="py-2.5 px-3 text-center">Publicar boletins</th>
                <th className="py-2.5 px-3 text-center">Administrar cadastros</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gov-gray-10">
              {perfisPermissao.map((p) => (
                <tr key={p.perfil}>
                  <td className="py-2.5 px-3 font-bold">{PERFIL_LABEL[p.perfil] || p.perfil}</td>
                  <td className="py-2.5 px-3 text-center">
                    <BrTag variant={p.importarEditar ? 'success' : 'neutral'} density="small">{p.importarEditar ? 'Sim' : 'Não'}</BrTag>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <BrTag variant={p.publicar ? 'success' : 'neutral'} density="small">{p.publicar ? 'Sim' : 'Não'}</BrTag>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <BrTag variant={p.admCadastros ? 'success' : 'neutral'} density="small">{p.admCadastros ? 'Sim' : 'Não'}</BrTag>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trilha Unificada (Somente Leitura) */}
      <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <BrInput
            label="Pesquisar na trilha (objeto, usuário, ação)"
            placeholder="Ex: SV-001, SEM-2026-42, L-2026-041..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          <BrSelect
            label="Módulo"
            value={moduloFiltro}
            onChange={(e) => setModuloFiltro(e.target.value)}
            options={[
              { value: 'TODOS', label: 'Todos' },
              { value: 'Balneabilidade', label: 'Balneabilidade' },
              { value: 'Integrações', label: 'Integrações' },
              { value: 'Publicação', label: 'Publicação' },
              { value: 'SICACS', label: 'Acesso e login' },
            ]}
          />
          <BrSelect
            label="Resultado da integração"
            value={integracaoFiltro}
            onChange={(e) => setIntegracaoFiltro(e.target.value)}
            options={[
              { value: 'TODOS', label: 'Todos' },
              { value: 'SUCESSO', label: 'Sucesso' },
              { value: 'PARCIAL', label: 'Parcial' },
              { value: 'FALHA', label: 'Falha' },
              { value: 'N/A', label: 'Não se aplica' },
            ]}
          />
        </div>

        <div className="overflow-x-auto border border-gov-border">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                <th className="py-2.5 px-3">Data/Hora / Usuário</th>
                <th className="py-2.5 px-3">Módulo / Funcionalidade</th>
                <th className="py-2.5 px-3">Ação / Entidade</th>
                <th className="py-2.5 px-3">Valor anterior → novo</th>
                <th className="py-2.5 px-3">Integração</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gov-gray-10">
              {eventosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 px-3 text-center text-gov-text-muted">
                    Nenhum registro de auditoria encontrado para os filtros informados.
                  </td>
                </tr>
              )}
              {eventosFiltrados.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2.5 px-3">
                    <div className="font-mono font-bold">{ev.dataHora}</div>
                    <div className="text-[11px] text-gov-text-muted">{ev.usuario}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold">{ev.modulo === 'SICACS' ? 'Acesso e login' : ev.modulo}</div>
                    <div className="text-[11px] text-gov-text-muted">{sanitizeUiText(ev.funcionalidade)}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-gov-background-dark">{ev.acao} — {ev.entidade}</div>
                    <div className="text-[11px] text-gov-text-muted">{sanitizeUiText(ev.detalheMotivo)}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono">
                    {ev.valorAnterior ? `${ev.valorAnterior} → ${ev.valorNovo}` : '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    <BrTag
                      variant={
                        ev.resultadoIntegracao === 'FALHA'
                          ? 'danger'
                          : ev.resultadoIntegracao === 'PARCIAL'
                            ? 'warning'
                            : ev.resultadoIntegracao === 'SUCESSO'
                              ? 'success'
                              : 'neutral'
                      }
                      density="small"
                    >
                      {INTEGRACAO_LABEL[ev.resultadoIntegracao || 'N/A'] || ev.resultadoIntegracao}
                    </BrTag>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
