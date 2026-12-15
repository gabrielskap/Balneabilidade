import React, { useState } from 'react';
import { BrButton, BrTag, BrModal, BrInput, BrSelect } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { ModalResultadoManual } from './modals/ModalResultadoManual';
import type { LaboratorioConveniado, ResultadoAmostra } from '../../../../types/balneabilidade';

const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

const ORIGEM_LABEL: Record<string, string> = {
  AutoLab: 'AutoLab (CETESB)',
  Conveniado: 'Laboratório conveniado',
  Manual_CETESB: 'Inclusão manual CETESB',
};

const SITUACAO_LABEL: Record<string, string> = {
  VALIDO: 'Válido',
  REVISAR: 'Revisar',
  DUPLICADO: 'Duplicado',
  CORRIGIDO: 'Corrigido',
};

export const LaboratoriosResultadosView: React.FC = () => {
  const {
    resultadosAmostras,
    corrigirResultadoConveniado,
    laboratoriosConveniados,
    adicionarLaboratorio,
    atualizarLaboratorio,
    municipiosLitoraneos,
    session,
  } = useBalneabilidade();

  const isLabProfile = session.perfil === 'LABORATORIO';
  const labDoUsuario = laboratoriosConveniados.find((l) => l.id === session.laboratorioId);
  // O laboratório conveniado consulta apenas os resultados que ele próprio registrou;
  // AutoLab, inclusões manuais CETESB e outros laboratórios ficam restritos à CETESB.
  const resultadosVisiveis = isLabProfile
    ? resultadosAmostras.filter((r) => r.origem === 'Conveniado' && !!labDoUsuario && r.laboratorio === labDoUsuario.nome)
    : resultadosAmostras;

  const [activeTab, setActiveTab] = useState<'resultados' | 'laboratorios' | 'duplicidades'>('resultados');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Correção CETESB (US_050)
  const [correcaoItem, setCorrecaoItem] = useState<ResultadoAmostra | null>(null);
  const [novoSinal, setNovoSinal] = useState<'' | '<' | '>' | '='>('');
  const [novoValor, setNovoValor] = useState('');
  const [justificativaCorrecao, setJustificativaCorrecao] = useState('');
  const [correcaoErro, setCorrecaoErro] = useState<string | null>(null);

  // Laboratório CRUD (UX-004: US_006, US_007, US_008)
  const [labModalOpen, setLabModalOpen] = useState(false);
  const [labEdicao, setLabEdicao] = useState<LaboratorioConveniado | null>(null);
  const [labNome, setLabNome] = useState('');
  const [labMunicipio, setLabMunicipio] = useState('Santos');
  const [labEmail, setLabEmail] = useState('');
  const [labTelefone, setLabTelefone] = useState('');
  const [labDias, setLabDias] = useState<string[]>([]);
  const [labDetalhe, setLabDetalhe] = useState('');
  const [labStatus, setLabStatus] = useState<'Ativo' | 'Inativo'>('Ativo');
  const [labErro, setLabErro] = useState<string | null>(null);

  // Duplicidades (UX-020: US_051 — mesma chave amostra/data-hora/laudo/parâmetro, origens/resultados diferentes)
  const paresDuplicados = React.useMemo(() => {
    const grupos = new Map<string, ResultadoAmostra[]>();
    resultadosAmostras.forEach((r) => {
      const chave = `${r.pontoCodigo}|${r.dataHoraColeta}|${r.laudoCodigo}|${r.parametro}`;
      const arr = grupos.get(chave) || [];
      arr.push(r);
      grupos.set(chave, arr);
    });
    return Array.from(grupos.entries())
      .filter(([, arr]) => arr.length > 1 || arr.some((x) => x.situacao === 'DUPLICADO'))
      .map(([chave, arr]) => ({ chave, itens: arr }));
  }, [resultadosAmostras]);

  const openCorrecao = (am: ResultadoAmostra) => {
    setCorrecaoItem(am);
    setNovoSinal(am.sinalResultado);
    setNovoValor(String(am.resultadoValor));
    setJustificativaCorrecao('');
    setCorrecaoErro(null);
  };

  const handleSalvarCorrecao = () => {
    if (!correcaoItem) return;
    const v = parseFloat(novoValor);
    if (Number.isNaN(v) || v < 0 || !justificativaCorrecao.trim()) {
      setCorrecaoErro('Informe valor numérico válido e justificativa obrigatória para a correção.');
      return;
    }
    corrigirResultadoConveniado(correcaoItem.id, v, novoSinal, justificativaCorrecao.trim());
    setCorrecaoItem(null);
  };

  const openNovoLab = () => {
    setLabEdicao(null);
    setLabNome('');
    setLabMunicipio('Santos');
    setLabEmail('');
    setLabTelefone('');
    setLabDias([]);
    setLabDetalhe('');
    setLabStatus('Ativo');
    setLabErro(null);
    setLabModalOpen(true);
  };

  const openEditarLab = (lab: LaboratorioConveniado) => {
    setLabEdicao(lab);
    setLabNome(lab.nome);
    setLabMunicipio(lab.municipio);
    setLabEmail(lab.email);
    setLabTelefone(lab.telefone);
    setLabDias(lab.diasColeta);
    setLabDetalhe(lab.detalhamentoConvenio);
    setLabStatus(lab.status);
    setLabErro(null);
    setLabModalOpen(true);
  };

  const toggleDiaLab = (dia: string) => {
    setLabDias((prev) => (prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]));
  };

  const handleSalvarLab = () => {
    setLabErro(null);
    if (!labNome.trim() || !labEmail.trim() || !labTelefone.trim()) {
      setLabErro('Nome do laboratório, e-mail e telefone são obrigatórios.');
      return;
    }
    const payload: LaboratorioConveniado = {
      id: labEdicao?.id || `LAB-${Date.now().toString().slice(-4)}`,
      nome: labNome.trim(),
      // CNPJ não faz parte do cadastro previsto: valor anterior apenas preservado, sem novo campo na tela.
      cnpj: labEdicao?.cnpj,
      municipio: labMunicipio,
      email: labEmail.trim(),
      telefone: labTelefone.trim(),
      diasColeta: labDias,
      detalhamentoConvenio: labDetalhe.trim() || 'Convênio técnico vigente.',
      acordoVigencia: labEdicao?.acordoVigencia || 'Convênio Vigente',
      status: labStatus,
    };
    if (labEdicao) {
      atualizarLaboratorio(payload);
    } else {
      adicionarLaboratorio(payload);
    }
    setLabModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            RECEBIMENTO E PREPARAÇÃO DE RESULTADOS
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Laboratórios e Resultados
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            {isLabProfile
              ? `Inclusão dos resultados e laudos em PDF do ${labDoUsuario?.nome || 'laboratório conveniado'}. Após a inclusão, correções são feitas somente pela CETESB.`
              : 'Inclusão manual de resultados pela CETESB, consulta dos resultados conveniados, correções com histórico de versões, cadastro de laboratórios e análise de resultados duplicados.'}
          </p>
        </div>

        <BrButton variant="primary" icon="fas fa-plus" onClick={() => setIsModalOpen(true)}>
          Incluir resultado
        </BrButton>
      </div>

      <div className="border-b border-gov-border flex gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('resultados')}
          className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap ${
            activeTab === 'resultados' ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30' : 'border-transparent text-gov-text-muted'
          }`}
        >
          {isLabProfile ? 'Resultados enviados' : 'Resultados'} ({resultadosVisiveis.length})
        </button>
        {session.perfil === 'CETESB' && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('laboratorios')}
              className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap ${
                activeTab === 'laboratorios' ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30' : 'border-transparent text-gov-text-muted'
              }`}
            >
              Laboratórios Conveniados ({laboratoriosConveniados.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('duplicidades')}
              className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap ${
                activeTab === 'duplicidades' ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30' : 'border-transparent text-gov-text-muted'
              }`}
            >
              Duplicidades ({paresDuplicados.length})
            </button>
          </>
        )}
      </div>

      {activeTab === 'resultados' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="info" title="Regras de origem e alteração">
            Resultados AutoLab não recebem edição livre. Resultados conveniados só podem ser corrigidos pela CETESB após a inclusão (o laboratório conveniado não altera após enviar).
          </GovMessage>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Amostra / Ponto</th>
                  <th className="py-3 px-3">Coleta Real / Inclusão</th>
                  <th className="py-3 px-3">Origem / Lab</th>
                  <th className="py-3 px-3">Resultado</th>
                  <th className="py-3 px-3">Laudo / PDFs</th>
                  <th className="py-3 px-3 text-center">Situação</th>
                  <th className="py-3 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {resultadosVisiveis.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 px-3 text-center text-gov-text-muted">
                      {isLabProfile ? 'Nenhum resultado enviado por este laboratório.' : 'Nenhum resultado registrado.'}
                    </td>
                  </tr>
                )}
                {resultadosVisiveis.map((am) => (
                  <tr key={am.id} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-3">
                      <div className="font-mono font-bold text-cetesb-dark">{am.codigoAmostra}</div>
                      <div className="font-mono text-[11px] text-gov-text-muted">{am.pontoCodigo}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div>{am.dataHoraColeta}</div>
                      <div className="text-[11px] text-gov-text-muted">Incl: {am.dataInclusao}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold">{ORIGEM_LABEL[am.origem] || am.origem}</div>
                      <div className="text-[11px] text-gov-text-muted">{am.laboratorio}</div>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-gov-background-dark">
                      <div>{am.sinalResultado}{am.resultadoValor} {am.unidade}</div>
                      {am.resultadoTextual && (
                        <div className="mt-1 font-sans font-normal text-[11px]">
                          Resultado descritivo: {am.resultadoTextual}
                        </div>
                      )}
                      {am.valorOriginal && am.unidadeOriginal && am.unidadeOriginal !== am.unidade && (
                        <div className="mt-1 font-sans font-normal text-[11px] text-gov-text-muted whitespace-nowrap">
                          Valor recebido: {am.valorOriginal} {am.unidadeOriginal}
                        </div>
                      )}
                      {(am.versao || 1) > 1 && (
                        <div className="mt-1 text-[10px] font-normal text-cetesb whitespace-nowrap">
                          Versão {am.versao} · corrige a versão anterior
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-mono font-bold text-cetesb">{am.laudoCodigo}</div>
                      {am.laudosPdf.length > 0 && (
                        <div className="text-[11px] text-gov-text-muted">{am.laudosPdf.length} PDF(s)</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <BrTag
                        variant={
                          am.situacao === 'VALIDO'
                            ? 'success'
                            : am.situacao === 'CORRIGIDO'
                              ? 'info'
                              : am.situacao === 'DUPLICADO'
                                ? 'danger'
                                : 'warning'
                        }
                        density="small"
                      >
                        {SITUACAO_LABEL[am.situacao] || am.situacao}
                      </BrTag>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {am.origem === 'Conveniado' && session.perfil === 'CETESB' && am.situacao !== 'CORRIGIDO' ? (
                        <button
                          type="button"
                          onClick={() => openCorrecao(am)}
                          className="text-cetesb hover:underline font-bold"
                        >
                          Corrigir (CETESB)
                        </button>
                      ) : am.situacao === 'CORRIGIDO' ? (
                        <span className="text-[11px] text-gov-text-muted">
                          Versão anterior preservada{am.usadoEmBoletim ? ' (usada em boletim)' : ''}
                        </span>
                      ) : (
                        <span className="text-[11px] text-gov-text-muted">Somente leitura</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'laboratorios' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Laboratórios conveniados
              </h3>
              <p className="text-xs text-gov-text-muted">
                Município, contatos, dias de coleta previstos no convênio e situação.
              </p>
            </div>
            <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovoLab}>
              Novo laboratório
            </BrButton>
          </div>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Laboratório</th>
                  <th className="py-3 px-4">Município</th>
                  <th className="py-3 px-4">Contatos</th>
                  <th className="py-3 px-4">Dias de coleta</th>
                  <th className="py-3 px-4">Convênio</th>
                  <th className="py-3 px-4 text-center">Situação</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {laboratoriosConveniados.map((lab) => (
                  <tr key={lab.id} className="hover:bg-gov-gray-2">
                    <td className="py-3 px-4 font-bold text-gov-background-dark">{lab.nome}</td>
                    <td className="py-3 px-4">{lab.municipio}</td>
                    <td className="py-3 px-4">
                      <div>{lab.email}</div>
                      <div className="text-gov-text-muted">{lab.telefone}</div>
                    </td>
                    <td className="py-3 px-4">{lab.diasColeta.join(', ') || 'Não definido'}</td>
                    <td className="py-3 px-4 max-w-xs truncate">{lab.detalhamentoConvenio}</td>
                    <td className="py-3 px-4 text-center">
                      <BrTag variant={lab.status === 'Ativo' ? 'success' : 'neutral'} density="small">
                        {lab.status}
                      </BrTag>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button type="button" onClick={() => openEditarLab(lab)} className="text-cetesb font-bold hover:underline">
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'duplicidades' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="warning" title="Como a duplicidade é identificada">
            São comparados ponto, data e hora da coleta, laudo e parâmetro. Quando há resultados diferentes, vale o de inclusão mais recente (a regra para laboratórios conveniados ainda está em definição). Resultados próprios e conveniados nunca são confundidos, mesmo com o mesmo número de amostra.
          </GovMessage>

          {paresDuplicados.length === 0 && (
            <div className="p-6 text-center border border-dashed border-gov-border text-xs text-gov-text-muted">
              Nenhum resultado duplicado encontrado.
            </div>
          )}

          {paresDuplicados.map((par) => {
            const [pontoChave, dataChave, laudoChave, parametroChave] = par.chave.split('|');
            const toIso = (d: string) => {
              const [data, hora = ''] = d.split(' ');
              return `${data.split('/').reverse().join('-')} ${hora}`;
            };
            const considerado = [...par.itens].sort((a, b) => toIso(b.dataInclusao).localeCompare(toIso(a.dataInclusao)))[0];
            return (
              <div key={par.chave} className="border border-gov-border rounded-gov-sm p-4 space-y-3">
                <div className="text-xs font-bold text-gov-background-dark">
                  Ponto {pontoChave} · coleta {dataChave} · laudo {laudoChave} · {parametroChave}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {par.itens.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 border rounded-gov-sm text-xs space-y-1 ${
                        item.id === considerado.id ? 'bg-[#e3f5e1]/50 border-[#168821]/40' : 'bg-gov-gray-2 border-gov-border'
                      }`}
                    >
                      <div className="flex flex-row flex-wrap items-center justify-between gap-1.5">
                        <span className="font-bold text-cetesb-dark">Origem: {ORIGEM_LABEL[item.origem] || item.origem}</span>
                        <BrTag variant="neutral" density="small">
                          Inclusão: {item.dataInclusao}
                        </BrTag>
                      </div>
                      <p><strong>Laboratório:</strong> {item.laboratorio}</p>
                      <p><strong>Resultado:</strong> {item.sinalResultado}{item.resultadoValor} {item.unidade}</p>
                      {item.id === considerado.id ? (
                        <BrTag variant="success" density="small" icon="fas fa-check">Resultado considerado</BrTag>
                      ) : (
                        <p className="text-gov-text-muted">
                          {item.origem === 'Conveniado'
                            ? 'Regra para laboratório conveniado em definição — mantido para análise.'
                            : 'Não considerado: existe inclusão mais recente.'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Correção CETESB (US_050) */}
      <BrModal
        isOpen={Boolean(correcaoItem)}
        onClose={() => setCorrecaoItem(null)}
        title={`Corrigir Resultado Conveniado — ${correcaoItem?.codigoAmostra || ''}`}
        subtitle="Somente a CETESB pode corrigir um resultado já enviado pelo laboratório. A correção cria uma nova versão e mantém a anterior."
        maxWidth="520px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setCorrecaoItem(null)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarCorrecao}>Confirmar correção</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {correcaoErro && <GovMessage severity="danger" title="Validação">{correcaoErro}</GovMessage>}
          <div className="grid grid-cols-2 gap-4">
            <BrSelect
              label="Sinal"
              value={novoSinal}
              onChange={(e) => setNovoSinal(e.target.value as '' | '<' | '>' | '=')}
              options={[
                { label: 'Exato (=)', value: '' },
                { label: 'Menor que (<)', value: '<' },
                { label: 'Maior que (>)', value: '>' },
              ]}
            />
            <BrInput label="Novo valor *" type="number" value={novoValor} onChange={(e) => setNovoValor(e.target.value)} />
          </div>
          <BrInput
            label="Justificativa técnica da correção *"
            value={justificativaCorrecao}
            onChange={(e) => setJustificativaCorrecao(e.target.value)}
          />
        </div>
      </BrModal>

      {/* Modal Laboratório Conveniado (US_006 / US_007) */}
      <BrModal
        isOpen={labModalOpen}
        onClose={() => setLabModalOpen(false)}
        title={labEdicao ? `Alterar laboratório: ${labEdicao.nome}` : 'Cadastrar laboratório conveniado'}
        maxWidth="600px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setLabModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarLab}>Salvar laboratório</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {labErro && <GovMessage severity="danger" title="Validação">{labErro}</GovMessage>}
          <BrInput label="Nome do laboratório *" value={labNome} onChange={(e) => setLabNome(e.target.value)} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrSelect
              label="Município *"
              value={labMunicipio}
              onChange={(e) => setLabMunicipio(e.target.value)}
              options={municipiosLitoraneos.map((m) => ({ value: m.nome, label: m.nome }))}
            />
            <BrSelect
              label="Situação"
              value={labStatus}
              onChange={(e) => setLabStatus(e.target.value as 'Ativo' | 'Inativo')}
              options={[
                { value: 'Ativo', label: 'Ativo' },
                { value: 'Inativo', label: 'Inativo' },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BrInput label="E-mail *" value={labEmail} onChange={(e) => setLabEmail(e.target.value)} />
            <BrInput label="Telefone com DDD *" value={labTelefone} onChange={(e) => setLabTelefone(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-bold text-gov-background-dark block mb-2">Dias de coleta previstos</label>
            <div className="flex flex-wrap gap-2">
              {DIAS_SEMANA.map((dia) => (
                <button
                  key={dia}
                  type="button"
                  onClick={() => toggleDiaLab(dia)}
                  className={`px-2.5 py-1 rounded-gov-sm text-xs font-bold border ${
                    labDias.includes(dia) ? 'bg-cetesb text-white border-cetesb' : 'bg-white text-gov-text border-gov-border'
                  }`}
                >
                  {dia}
                </button>
              ))}
            </div>
          </div>
          <BrInput label="Detalhamento do convênio" value={labDetalhe} onChange={(e) => setLabDetalhe(e.target.value)} />
        </div>
      </BrModal>

      <ModalResultadoManual isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};
