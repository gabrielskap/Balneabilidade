import React, { useState } from 'react';
import { BrButton, BrTag, BrModal, BrInput, BrSelect } from '../../../common/dsgov';
import GovMessage from '../../../common/GovMessage';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { ModalTrocaBandeira } from './modals/ModalTrocaBandeira';
import type { EmpresaOperadora } from '../../../../types/balneabilidade';

const COR_LABEL: Record<string, string> = { VERDE: 'Verde', VERMELHA: 'Vermelha' };
const PLANILHA_STATUS_LABEL: Record<string, string> = {
  PENDENTE_ENVIO: 'Aguardando envio',
  ENVIADA: 'Enviada',
  SEM_TROCAS_NOTIFICADA: 'Sem trocas (aviso enviado)',
  FALHA_ENVIO: 'Falha no envio',
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL_RE = /^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/;

export const BandeirasMastrosView: React.FC = () => {
  const {
    controleBandeiras,
    divergenciasCount,
    empresasOperadoras,
    adicionarEmpresaOperadora,
    atualizarEmpresaOperadora,
    estoque,
    atualizarEstoque,
    informacoesAdicionais,
    adicionarInformacaoAdicional,
    retornosTrocas,
    planilhaTrocas,
    gerarPlanilhaTrocas,
    enviarPlanilhaTrocas,
    selectedBoletimCodigo,
    pontos,
    session,
  } = useBalneabilidade();

  // Permissões conforme os atores das histórias:
  // CETESB: comparativo, informação adicional, planilha (gerar/enviar), consulta de retornos e cadastro de operadoras.
  // Empresa operadora: consulta a planilha recebida, registra a execução das trocas e informa o estoque.
  const isOperadora = session.perfil === 'OPERADORA';
  const isCetesb = session.perfil === 'CETESB';
  const planilhaRecebida = planilhaTrocas.status === 'ENVIADA' || planilhaTrocas.status === 'SEM_TROCAS_NOTIFICADA';
  const [infoErro, setInfoErro] = useState<string | null>(null);
  const [estErro, setEstErro] = useState<string | null>(null);

  // Pontos da planilha atual sem retorno registrado: ausência de retorno é diferente de 'não trocada'
  const pontosSemRetorno = planilhaTrocas.itens.filter(
    (it) => !retornosTrocas.some((r) => r.planilhaCodigo === planilhaTrocas.codigo && r.pontoCodigo === it.pontoCodigo)
  );

  const handleAtualizarEstoque = () => {
    setEstErro(null);
    const valores = [estVerdes, estVermelhas, estMastros];
    if (valores.some((v) => v.trim() === '' || !/^\d+$/.test(v.trim()))) {
      setEstErro('Informe quantidades inteiras e não negativas para bandeiras e mastros.');
      return;
    }
    atualizarEstoque(Number(estVerdes), Number(estVermelhas), Number(estMastros));
  };

  type Aba = 'comparativo' | 'planilha' | 'retornos' | 'estoque' | 'operadora';
  const abasPermitidas: Aba[] = isOperadora ? ['planilha', 'retornos', 'estoque'] : ['comparativo', 'planilha', 'retornos', 'estoque', 'operadora'];
  const [abaSelecionada, setActiveTab] = useState<Aba>(isOperadora ? 'planilha' : 'comparativo');
  const activeTab: Aba = abasPermitidas.includes(abaSelecionada) ? abaSelecionada : abasPermitidas[0];
  const [trocaModalOpen, setTrocaModalOpen] = useState(false);
  const [pontoSelecionado, setPontoSelecionado] = useState<string | undefined>(undefined);

  // Estoque (US_062)
  const [estVerdes, setEstVerdes] = useState(String(estoque.bandeirasVerdes));
  const [estVermelhas, setEstVermelhas] = useState(String(estoque.bandeirasVermelhas));
  const [estMastros, setEstMastros] = useState(String(estoque.mastros));

  // Informação Adicional independente (US_063)
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoPonto, setInfoPonto] = useState(pontos[0]?.codigo || 'GRJ-014');
  const [infoConteudo, setInfoConteudo] = useState('');
  const [infoJustificativa, setInfoJustificativa] = useState('');

  // Empresa Operadora (US_012 / US_013 / US_014)
  const [opModalOpen, setOpModalOpen] = useState(false);
  const [opEdicao, setOpEdicao] = useState<EmpresaOperadora | null>(null);
  const [opNome, setOpNome] = useState('');
  const [opEmails, setOpEmails] = useState('');
  const [opTel1, setOpTel1] = useState('');
  const [opTel2, setOpTel2] = useState('');
  const [opSituacao, setOpSituacao] = useState<'Ativo' | 'Inativo'>('Ativo');
  const [opErro, setOpErro] = useState<string | null>(null);

  const openNovaOperadora = () => {
    setOpEdicao(null);
    setOpNome('');
    setOpEmails('');
    setOpTel1('');
    setOpTel2('');
    setOpSituacao('Ativo');
    setOpErro(null);
    setOpModalOpen(true);
  };

  const openEditarOperadora = (op: EmpresaOperadora) => {
    setOpEdicao(op);
    setOpNome(op.nome);
    setOpEmails(op.emails.join(', '));
    setOpTel1(op.telefone1);
    setOpTel2(op.telefone2 || '');
    setOpSituacao(op.situacao);
    setOpErro(null);
    setOpModalOpen(true);
  };

  const handleSalvarOperadora = () => {
    setOpErro(null);
    if (!opNome.trim() || !opEmails.trim() || !opTel1.trim()) {
      setOpErro('Nome da empresa, ao menos um e-mail e Telefone 1 com DDD são obrigatórios.');
      return;
    }
    const emailsInformados = opEmails.split(',').map((e) => e.trim()).filter(Boolean);
    const emailInvalido = emailsInformados.find((e) => !EMAIL_RE.test(e));
    if (emailInvalido) {
      setOpErro(`E-mail inválido: ${emailInvalido}.`);
      return;
    }
    if (!TEL_RE.test(opTel1.trim()) || (opTel2.trim() && !TEL_RE.test(opTel2.trim()))) {
      setOpErro('Informe os telefones com DDD, por exemplo (13) 99999-0000.');
      return;
    }
    const payload: EmpresaOperadora = {
      id: opEdicao?.id || `OP-${Date.now().toString().slice(-3)}`,
      nome: opNome.trim(),
      emails: opEmails.split(',').map((e) => e.trim()).filter(Boolean),
      telefone1: opTel1.trim(),
      telefone2: opTel2.trim() || undefined,
      situacao: opSituacao,
      dataInicio: opEdicao?.dataInicio || '07/09/2026',
    };
    const res = opEdicao ? atualizarEmpresaOperadora(payload) : adicionarEmpresaOperadora(payload);
    if (!res.ok) {
      setOpErro(res.error || 'Erro ao salvar empresa operadora.');
      return;
    }
    setOpModalOpen(false);
  };

  const handleSalvarInfoAdicional = () => {
    setInfoErro(null);
    if (!infoConteudo.trim()) {
      setInfoErro('Descreva a informação adicional de sinalização.');
      return;
    }
    adicionarInformacaoAdicional({
      pontoCodigo: infoPonto,
      conteudo: infoConteudo.trim(),
      origem: 'CETESB',
      justificativa: infoJustificativa.trim() || undefined,
      incluidaNaPlanilha: true,
    });
    setInfoConteudo('');
    setInfoJustificativa('');
    setInfoModalOpen(false);
  };

  const alertaVerde = estoque.bandeirasVerdes < estoque.limiteMinimoBandeira;
  const alertaVermelha = estoque.bandeirasVermelhas < estoque.limiteMinimoBandeira;
  const alertaMastro = estoque.mastros < estoque.limiteMinimoMastro;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            {isOperadora ? 'ÁREA DA EMPRESA OPERADORA' : 'BANDEIRAS, MASTROS, ESTOQUE E OPERADORA'}
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Bandeiras e Mastros
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            {isOperadora
              ? 'Consulte a planilha de trocas recebida da CETESB, registre a execução das trocas em até 24 horas e informe o estoque de bandeiras e mastros.'
              : 'Comparativo entre o AutoLab e o último boletim publicado, planilha de trocas antes da publicação, retornos em até 24 horas, estoque informado pela operadora e cadastro da empresa operadora.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isCetesb && (
            <BrButton variant="secondary" icon="fas fa-comment-medical" onClick={() => { setInfoErro(null); setInfoModalOpen(true); }}>
              Informação adicional
            </BrButton>
          )}
          {isOperadora && (
            <BrButton
              variant="primary"
              icon="fas fa-flag"
              disabled={!planilhaRecebida}
              onClick={() => {
                setPontoSelecionado(undefined);
                setTrocaModalOpen(true);
              }}
            >
              Registrar retorno
            </BrButton>
          )}
        </div>
      </div>

      <div className="border-b border-gov-border flex gap-2 overflow-x-auto">
        {[
          { id: 'comparativo', label: `Comparativo AutoLab × publicado (${divergenciasCount} divergência(s))` },
          { id: 'planilha', label: `Planilha de trocas (${planilhaTrocas.codigo})` },
          { id: 'retornos', label: `Retornos e prazo de 24h (${retornosTrocas.length})` },
          { id: 'estoque', label: `Estoque (mínimos ${estoque.limiteMinimoBandeira}/${estoque.limiteMinimoMastro})` },
          { id: 'operadora', label: `Empresa Operadora (${empresasOperadoras.length})` },
        ].filter((tb) => abasPermitidas.includes(tb.id as Aba)).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setActiveTab(tb.id as Aba)}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 whitespace-nowrap ${
              activeTab === tb.id ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30' : 'border-transparent text-gov-text-muted'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {activeTab === 'comparativo' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="info" title="Como a comparação é feita">
            Compara o <strong>último boletim válido publicado, de qualquer tipo</strong>, com a <strong>última ficha do AutoLab para o parâmetro bandeira</strong>. A falta de ficha no AutoLab aparece como ausência de informação, nunca como concordância.
          </GovMessage>
          {controleBandeiras.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-gov-border text-xs text-gov-text-muted">
              <i className="fas fa-flag text-xl" aria-hidden="true" />
              Nenhum ponto com controle de bandeira. A comparação aparece após a primeira publicação de boletim.
            </div>
          )}

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Ponto</th>
                  <th className="py-3 px-3">Último Boletim Publicado</th>
                  <th className="py-3 px-3">Última Ficha AutoLab (Bandeira)</th>
                  <th className="py-3 px-3">Mastro / Info Adicional</th>
                  <th className="py-3 px-3 text-center">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {controleBandeiras.map((b) => (
                  <tr key={b.pontoCodigo} className={b.divergente ? 'bg-gov-status-impropria-bg/30' : ''}>
                    <td className="py-3 px-3">
                      <div className="font-mono font-bold text-gov-background-dark">{b.pontoCodigo}</div>
                      <div className="text-[11px] text-gov-text-muted">{b.pontoNome}</div>
                    </td>
                    <td className="py-3 px-3">
                      <BrTag variant={b.bandeiraUltimoBoletim === 'VERDE' ? 'success' : 'danger'} density="small">
                        {COR_LABEL[b.bandeiraUltimoBoletim]}
                      </BrTag>
                      <div className="text-[11px] text-gov-text-muted mt-1">
                        {b.boletimUltimoPublicadoCodigo} ({b.boletimUltimoPublicadoData})
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      {b.bandeiraFichaAutoLab === 'SEM_FICHA' || !b.bandeiraFichaAutoLab ? (
                        <BrTag variant="neutral" density="small">Sem ficha AutoLab</BrTag>
                      ) : (
                        <>
                          <BrTag variant={b.bandeiraFichaAutoLab === 'VERDE' ? 'success' : 'danger'} density="small">
                            {COR_LABEL[b.bandeiraFichaAutoLab]}
                          </BrTag>
                          <div className="text-[11px] text-gov-text-muted mt-1">{b.ultimaFichaAutoLabData}</div>
                        </>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div>Mastro: <strong>{b.estadoMastro}</strong></div>
                      {b.informacaoAdicional && (
                        <div className="text-[11px] text-cetesb-dark mt-0.5">{b.informacaoAdicional}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {b.bandeiraFichaAutoLab === 'SEM_FICHA' ? (
                        <BrTag variant="warning" density="small">Ausência de ficha</BrTag>
                      ) : b.divergente ? (
                        <BrTag variant="danger" density="small">Divergente</BrTag>
                      ) : (
                        <BrTag variant="success" density="small">Conforme</BrTag>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'planilha' && isOperadora && !planilhaRecebida && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-8 flex flex-col items-center justify-center gap-2 text-center text-xs text-gov-text-muted">
          <i className="fas fa-inbox text-2xl" aria-hidden="true" />
          <p className="font-bold text-sm text-gov-background-dark">Nenhuma planilha de trocas recebida</p>
          <p>A planilha aparece aqui depois que a CETESB a enviar para a empresa operadora.</p>
        </div>
      )}

      {activeTab === 'planilha' && (isCetesb || planilhaRecebida) && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Planilha de trocas anterior à publicação — {planilhaTrocas.codigo}
              </h3>
              <p className="text-xs text-gov-text-muted">
                Boletim: {planilhaTrocas.boletimCodigo} (versão {planilhaTrocas.boletimVersao}) · Operadora: {planilhaTrocas.empresaOperadora} ({planilhaTrocas.emailsDestino.join(', ')})
              </p>
            </div>
            {isCetesb && (
            <div className="flex flex-wrap gap-2">
              <BrButton variant="secondary" density="small" onClick={() => gerarPlanilhaTrocas(selectedBoletimCodigo)}>
                Regerar planilha ({selectedBoletimCodigo})
              </BrButton>
              <BrButton variant="secondary" density="small" onClick={() => enviarPlanilhaTrocas(true)}>
                Simular falha no envio
              </BrButton>
              <BrButton variant="primary" density="small" icon="fas fa-paper-plane" onClick={() => enviarPlanilhaTrocas(false)}>
                Enviar à operadora
              </BrButton>
            </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span>Situação da planilha:</span>
            <BrTag
              variant={
                planilhaTrocas.status === 'ENVIADA' || planilhaTrocas.status === 'SEM_TROCAS_NOTIFICADA'
                  ? 'success'
                  : planilhaTrocas.status === 'FALHA_ENVIO'
                    ? 'danger'
                    : 'warning'
              }
              density="small"
            >
              {PLANILHA_STATUS_LABEL[planilhaTrocas.status] || planilhaTrocas.status}
            </BrTag>
            {planilhaTrocas.dataEnvio && <span className="text-gov-text-muted">Enviada em: {planilhaTrocas.dataEnvio}</span>}
          </div>

          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Ponto</th>
                  <th className="py-2.5 px-3">Cor Anterior → Nova</th>
                  <th className="py-2.5 px-3">Mastro</th>
                  <th className="py-2.5 px-3">Motivo / Informação Adicional</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {planilhaTrocas.itens.length > 0 ? (
                  planilhaTrocas.itens.map((it) => (
                    <tr key={it.pontoCodigo}>
                      <td className="py-2.5 px-3 font-bold">{it.pontoCodigo} — {it.pontoNome} ({it.municipio})</td>
                      <td className="py-2.5 px-3">{COR_LABEL[it.corAnterior]} → <strong>{COR_LABEL[it.corNova]}</strong></td>
                      <td className="py-2.5 px-3">{it.estadoMastro}</td>
                      <td className="py-2.5 px-3">
                        <div>{it.motivo}</div>
                        {it.informacaoAdicional && <div className="text-cetesb-dark">Info adicional: {it.informacaoAdicional}</div>}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-4 px-3 text-center text-gov-text-muted">
                      Nenhuma troca necessária para esta versão. Ao enviar, a empresa operadora recebe o aviso de que não há trocas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {informacoesAdicionais.length > 0 && (
            <div className="text-xs text-gov-text-muted">
              <strong>Informações adicionais registradas pela CETESB:</strong> {informacoesAdicionais.map((i) => `${i.pontoCodigo}: ${i.conteudo}`).join(' | ')}
            </div>
          )}
        </div>
      )}

      {activeTab === 'retornos' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="info" title="Prazo de 24 horas e retorno semanal">
            Trocas executadas e não executadas ficam rastreáveis por planilha e empresa operadora. Uma troca isolada não conclui automaticamente todas as divergências do checklist. Ponto sem retorno é diferente de troca não executada.
          </GovMessage>
          <div className="overflow-x-auto border border-gov-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Planilha / Ponto</th>
                  <th className="py-2.5 px-3">Trocada?</th>
                  <th className="py-2.5 px-3">Mastro</th>
                  <th className="py-2.5 px-3">Data da execução</th>
                  <th className="py-2.5 px-3">Motivo / observação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {pontosSemRetorno.map((it) => (
                  <tr key={`sem-${it.pontoCodigo}`} className="bg-gov-gray-2">
                    <td className="py-2.5 px-3 font-mono font-bold">{planilhaTrocas.codigo} · {it.pontoCodigo}</td>
                    <td className="py-2.5 px-3">
                      <BrTag variant="neutral" density="small">Sem retorno</BrTag>
                    </td>
                    <td className="py-2.5 px-3">—</td>
                    <td className="py-2.5 px-3">—</td>
                    <td className="py-2.5 px-3 text-gov-text-muted">Aguardando retorno da empresa operadora</td>
                  </tr>
                ))}
                {retornosTrocas.length === 0 && pontosSemRetorno.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-4 px-3 text-center text-gov-text-muted">
                      Nenhum retorno registrado.
                    </td>
                  </tr>
                )}
                {retornosTrocas.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-mono font-bold">{r.planilhaCodigo} · {r.pontoCodigo}</td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex flex-row flex-nowrap items-center gap-1.5">
                        <BrTag variant={r.bandeiraTrocada === null ? 'neutral' : r.bandeiraTrocada ? 'success' : 'danger'} density="small">
                          {r.bandeiraTrocada === null ? 'Sem retorno' : r.bandeiraTrocada ? `Sim (${r.novaBandeira ? COR_LABEL[r.novaBandeira] : '—'})` : 'Não executada'}
                        </BrTag>
                        {r.prazo24hExcedido && <BrTag variant="warning" density="small">Após 24h</BrTag>}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">{r.estadoMastro} {r.mastroSubstituido ? '(Substituído)' : ''}</td>
                    <td className="py-2.5 px-3 font-mono">{r.dataExecucaoRetorno}</td>
                    <td className="py-2.5 px-3">{r.motivoNaoTroca || r.observacao || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'estoque' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <GovMessage severity="info" title="Limites mínimos de estoque">
            O alerta é gerado apenas quando o estoque fica <strong>abaixo</strong> de {estoque.limiteMinimoBandeira} bandeiras por cor ou <strong>abaixo</strong> de {estoque.limiteMinimoMastro} mastros. Quantidade igual ao limite não gera alerta.
          </GovMessage>
          {estErro && (
            <GovMessage severity="danger" title="Validação" onClose={() => setEstErro(null)}>
              {estErro}
            </GovMessage>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`p-4 border rounded-gov-sm ${alertaVerde ? 'border-gov-status-impropria bg-gov-status-impropria-bg/40' : 'border-gov-border bg-gov-gray-2'}`}>
              <p className="text-xs font-bold uppercase text-gov-text-muted">Bandeiras verdes</p>
              <p className="text-2xl font-heading font-bold mt-1">{estoque.bandeirasVerdes}</p>
              <BrTag variant={alertaVerde ? 'danger' : 'success'} density="small">
                {alertaVerde ? `Abaixo de ${estoque.limiteMinimoBandeira}` : `OK (mín. ${estoque.limiteMinimoBandeira})`}
              </BrTag>
            </div>
            <div className={`p-4 border rounded-gov-sm ${alertaVermelha ? 'border-gov-status-impropria bg-gov-status-impropria-bg/40' : 'border-gov-border bg-gov-gray-2'}`}>
              <p className="text-xs font-bold uppercase text-gov-text-muted">Bandeiras vermelhas</p>
              <p className="text-2xl font-heading font-bold mt-1">{estoque.bandeirasVermelhas}</p>
              <BrTag variant={alertaVermelha ? 'danger' : 'success'} density="small">
                {alertaVermelha ? `Abaixo de ${estoque.limiteMinimoBandeira}` : `OK (mín. ${estoque.limiteMinimoBandeira})`}
              </BrTag>
            </div>
            <div className={`p-4 border rounded-gov-sm ${alertaMastro ? 'border-gov-status-impropria bg-gov-status-impropria-bg/40' : 'border-gov-border bg-gov-gray-2'}`}>
              <p className="text-xs font-bold uppercase text-gov-text-muted">Mastros</p>
              <p className="text-2xl font-heading font-bold mt-1">{estoque.mastros}</p>
              <BrTag variant={alertaMastro ? 'danger' : 'success'} density="small">
                {alertaMastro ? `Abaixo de ${estoque.limiteMinimoMastro}` : `OK (mín. ${estoque.limiteMinimoMastro})`}
              </BrTag>
            </div>
          </div>

          {isOperadora ? (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end pt-2 border-t border-gov-border">
            <BrInput label="Qtd. bandeiras verdes" type="number" min={0} value={estVerdes} onChange={(e) => setEstVerdes(e.target.value)} />
            <BrInput label="Qtd. bandeiras vermelhas" type="number" min={0} value={estVermelhas} onChange={(e) => setEstVermelhas(e.target.value)} />
            <BrInput label="Qtd. mastros" type="number" min={0} value={estMastros} onChange={(e) => setEstMastros(e.target.value)} />
            <BrButton
              variant="primary"
              onClick={handleAtualizarEstoque}
            >
              Atualizar estoque
            </BrButton>
          </div>
          ) : (
            <p className="text-xs text-gov-text pt-2 border-t border-gov-border">
              O estoque é informado pela empresa operadora. A CETESB acompanha as quantidades e os alertas de estoque mínimo.
            </p>
          )}
          <p className="text-xs text-gov-text-muted">
            Última atualização: {estoque.ultimaAtualizacao} por {estoque.atualizadoPor} ({estoque.empresaNome}).
          </p>
        </div>
      )}

      {activeTab === 'operadora' && (
        <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gov-border pb-3">
            <div>
              <h3 className="font-heading font-bold text-base text-gov-background-dark">
                Empresas operadoras de bandeiras
              </h3>
              <p className="text-xs text-gov-text-muted">
                Somente uma empresa operadora pode permanecer Ativa por vez; múltiplos e-mails e dois telefones com DDD.
              </p>
            </div>
            <BrButton variant="secondary" density="small" icon="fas fa-plus" onClick={openNovaOperadora}>
              Nova empresa operadora
            </BrButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {empresasOperadoras.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-2 p-6 border border-dashed border-gov-border text-xs text-gov-text-muted">
                Nenhuma empresa operadora cadastrada. Cadastre uma empresa para enviar a planilha de trocas.
              </div>
            )}
            {empresasOperadoras.map((op) => (
              <div key={op.id} className="p-4 border border-gov-border bg-gov-gray-2 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-gov-background-dark">{op.nome}</strong>
                  <BrTag variant={op.situacao === 'Ativo' ? 'success' : 'neutral'} density="small">{op.situacao}</BrTag>
                </div>
                <p><strong>E-mails:</strong> {op.emails.join(', ')}</p>
                <p><strong>Telefones:</strong> {op.telefone1} {op.telefone2 ? `| ${op.telefone2}` : ''}</p>
                <p className="text-gov-text-muted">Vigência: {op.dataInicio} {op.dataFim ? `até ${op.dataFim}` : ''}</p>
                <button type="button" onClick={() => openEditarOperadora(op)} className="text-cetesb font-bold hover:underline">
                  Editar empresa
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal Informação Adicional Independente (US_063) */}
      <BrModal
        isOpen={infoModalOpen}
        onClose={() => setInfoModalOpen(false)}
        title="Registrar informação adicional de sinalização"
        subtitle="Incluída na planilha de trocas mesmo sem indicação do AutoLab."
        maxWidth="540px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setInfoModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarInfoAdicional}>Salvar informação</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {infoErro && (
            <GovMessage severity="danger" title="Validação" onClose={() => setInfoErro(null)}>
              {infoErro}
            </GovMessage>
          )}
          <BrSelect
            label="Ponto *"
            value={infoPonto}
            onChange={(e) => setInfoPonto(e.target.value)}
            options={pontos.map((p) => ({ value: p.codigo, label: `${p.codigo} — ${p.nomeReferencia}` }))}
          />
          <BrInput label="Informação adicional *" placeholder="Ex: Mastro danificado ou ausente..." value={infoConteudo} onChange={(e) => setInfoConteudo(e.target.value)} />
          <BrInput label="Justificativa" value={infoJustificativa} onChange={(e) => setInfoJustificativa(e.target.value)} />
        </div>
      </BrModal>

      {/* Modal Empresa Operadora (US_012 / US_013) */}
      <BrModal
        isOpen={opModalOpen}
        onClose={() => setOpModalOpen(false)}
        title={opEdicao ? `Alterar empresa operadora: ${opEdicao.nome}` : 'Cadastrar empresa operadora'}
        maxWidth="560px"
        footer={
          <>
            <BrButton variant="secondary" density="small" onClick={() => setOpModalOpen(false)}>Cancelar</BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvarOperadora}>Salvar empresa</BrButton>
          </>
        }
      >
        <div className="space-y-4">
          {opErro && <GovMessage severity="danger" title="Validação" onClose={() => setOpErro(null)}>{opErro}</GovMessage>}
          <span className="text-[11px] text-gov-text-muted">Somente uma empresa pode ficar ativa por vez. Telefones devem incluir o DDD.</span>
          <BrInput label="Razão Social / Empresa *" value={opNome} onChange={(e) => setOpNome(e.target.value)} />
          <BrInput label="E-mails (separados por vírgula) *" value={opEmails} onChange={(e) => setOpEmails(e.target.value)} />
          <div className="grid grid-cols-2 gap-4">
            <BrInput label="Telefone 1 (com DDD) *" value={opTel1} onChange={(e) => setOpTel1(e.target.value)} />
            <BrInput label="Telefone 2 (com DDD)" value={opTel2} onChange={(e) => setOpTel2(e.target.value)} />
          </div>
          <BrSelect
            label="Situação *"
            value={opSituacao}
            onChange={(e) => setOpSituacao(e.target.value as 'Ativo' | 'Inativo')}
            options={[{ value: 'Ativo', label: 'Ativo' }, { value: 'Inativo', label: 'Inativo' }]}
          />
        </div>
      </BrModal>

      <ModalTrocaBandeira
        isOpen={trocaModalOpen}
        onClose={() => setTrocaModalOpen(false)}
        pontoPreSelecionado={pontoSelecionado}
      />
    </div>
  );
};
