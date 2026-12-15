import React, { useState, useMemo } from 'react';
import { BrModal, BrButton, BrSelect, BrInput, BrTag } from '../../../../common/dsgov';
import GovMessage from '../../../../common/GovMessage';
import { useBalneabilidade } from '../../../../../context/BalneabilidadeContext';
import type { TipoBoletim } from '../../../../../types/balneabilidade';

const TIPO_LABEL: Record<TipoBoletim, string> = {
  SEMANAL: 'Semanal',
  EMERGENCIAL: 'Emergencial',
  MUNICIPIO_CONVENIADO: 'Município conveniado',
  INTENSIFICADO: 'Intensificado',
};

const CLASSIF_LABEL: Record<string, string> = {
  PROPRIA: 'Própria',
  IMPROPRIA: 'Imprópria',
  INDETERMINADA: 'Sem classificação',
};

const PERIODO_RE = /^\d{2}\/\d{2}\/\d{4} a \d{2}\/\d{2}\/\d{4}$/;

interface ModalWizardBoletimProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ModalWizardBoletim: React.FC<ModalWizardBoletimProps> = ({ isOpen, onClose }) => {
  const { pontos, adicionarBoletim, session } = useBalneabilidade();
  const [erro, setErro] = useState<string | null>(null);
  const [tipo, setTipo] = useState<TipoBoletim>('SEMANAL');
  const [periodoProprio, setPeriodoProprio] = useState('16/08/2026 a 13/09/2026');
  const [periodoConveniado, setPeriodoConveniado] = useState('15/08/2026 a 12/09/2026');
  const [periodoIntensificado, setPeriodoIntensificado] = useState('07/09/2026 a 13/09/2026');
  const [motivo, setMotivo] = useState('Ciclo regular de monitoramento');
  const [pontosSelecionados, setPontosSelecionados] = useState<string[]>([]);
  const [step, setStep] = useState<1 | 2>(1);

  const pontosElegiveisExibicao = useMemo(() => {
    // BAL-REF069: Pontos ativos elegíveis (exclui Grupo Especial por padrão)
    const ativosPublicos = pontos.filter((p) => p.ativo && !p.grupos.includes('Especial'));
    if (tipo === 'MUNICIPIO_CONVENIADO') {
      return ativosPublicos.filter((p) => p.grupos.includes('Município Conveniado'));
    }
    if (tipo === 'INTENSIFICADO') {
      return ativosPublicos.filter((p) => p.grupos.includes('Intensificado') || p.codigo === 'GRJ-014');
    }
    if (tipo === 'EMERGENCIAL') {
      return ativosPublicos.filter((p) => pontosSelecionados.includes(p.codigo));
    }
    return ativosPublicos;
  }, [pontos, tipo, pontosSelecionados]);

  const togglePonto = (codigo: string) => {
    setPontosSelecionados((prev) =>
      prev.includes(codigo) ? prev.filter((c) => c !== codigo) : [...prev, codigo]
    );
  };

  const validarPasso1 = (): boolean => {
    setErro(null);
    const periodos: Array<[string, string]> = [];
    if (tipo === 'SEMANAL' || tipo === 'EMERGENCIAL') periodos.push(['Período próprio', periodoProprio]);
    if (tipo === 'SEMANAL' || tipo === 'MUNICIPIO_CONVENIADO') periodos.push(['Período do município conveniado', periodoConveniado]);
    if (tipo === 'INTENSIFICADO') periodos.push(['Período intensificado', periodoIntensificado]);
    const invalido = periodos.find(([, v]) => !PERIODO_RE.test(v.trim()));
    if (invalido) {
      setErro(`Informe o ${invalido[0].toLowerCase()} no formato DD/MM/AAAA a DD/MM/AAAA.`);
      return false;
    }
    if (tipo === 'EMERGENCIAL' && !motivo.trim()) {
      setErro('O boletim emergencial exige o motivo da emissão.');
      return false;
    }
    if (tipo === 'EMERGENCIAL' && pontosSelecionados.length === 0) {
      setErro('Selecione ao menos um ponto para o boletim emergencial.');
      return false;
    }
    if (pontosElegiveisExibicao.length === 0) {
      setErro('Nenhum ponto ativo atende a este tipo de boletim. Verifique os vínculos de grupo dos pontos.');
      return false;
    }
    return true;
  };

  const handleGerar = () => {
    const periodoPrincipal =
      tipo === 'MUNICIPIO_CONVENIADO'
        ? periodoConveniado
        : tipo === 'INTENSIFICADO'
          ? periodoIntensificado
          : periodoProprio;

    adicionarBoletim({
      tipo,
      periodo: periodoPrincipal,
      periodoProprio: tipo === 'SEMANAL' || tipo === 'EMERGENCIAL' ? periodoProprio : undefined,
      periodoConveniado: tipo === 'SEMANAL' || tipo === 'MUNICIPIO_CONVENIADO' ? periodoConveniado : undefined,
      periodoIntensificado: tipo === 'INTENSIFICADO' ? periodoIntensificado : undefined,
      motivo,
      pontosRecalculados: pontosElegiveisExibicao.map((p) => p.codigo),
    });
    setStep(1);
    setErro(null);
    onClose();
  };

  return (
    <BrModal
      isOpen={isOpen}
      onClose={onClose}
      title="Gerar novo boletim oficial"
      subtitle="Tipos oficiais: Semanal, Emergencial, Município conveniado e Intensificado. Gerar o boletim não o publica."
      maxWidth="760px"
      footer={
        <>
          <BrButton variant="secondary" density="small" onClick={onClose}>
            Cancelar
          </BrButton>
          {step === 1 ? (
            <BrButton variant="primary" density="small" onClick={() => validarPasso1() && setStep(2)}>
              Avançar para a prévia
            </BrButton>
          ) : (
            <>
              <BrButton variant="secondary" density="small" onClick={() => setStep(1)}>
                Voltar
              </BrButton>
              <BrButton variant="primary" density="small" onClick={handleGerar}>
                Gerar rascunho em revisão
              </BrButton>
            </>
          )}
        </>
      }
    >
      {step === 1 ? (
        <div className="space-y-4">
          {erro && (
            <GovMessage severity="danger" title="Revise os dados do boletim" onClose={() => setErro(null)}>
              {erro}
            </GovMessage>
          )}
          <div className="flex flex-row flex-wrap items-center gap-3 px-3 py-2 bg-gov-gray-2 border border-gov-border rounded-gov-sm text-[11px] text-gov-text-muted">
            <span>
              <strong className="text-gov-background-dark">Solicitante:</strong> {session.usuarioNome}
            </span>
            <span>
              <strong className="text-gov-background-dark">Número do boletim:</strong> atribuído automaticamente ao gerar
            </span>
          </div>
          <BrSelect
            label="Tipo de boletim *"
            value={tipo}
            onChange={(e) => { setTipo(e.target.value as TipoBoletim); setErro(null); }}
            options={(Object.keys(TIPO_LABEL) as TipoBoletim[]).map((t) => ({ value: t, label: TIPO_LABEL[t] }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(tipo === 'SEMANAL' || tipo === 'EMERGENCIAL') && (
              <BrInput label="Período próprio (CETESB) *" placeholder="DD/MM/AAAA a DD/MM/AAAA" value={periodoProprio} onChange={(e) => setPeriodoProprio(e.target.value)} />
            )}
            {(tipo === 'SEMANAL' || tipo === 'MUNICIPIO_CONVENIADO') && (
              <BrInput label="Período do município conveniado *" placeholder="DD/MM/AAAA a DD/MM/AAAA" value={periodoConveniado} onChange={(e) => setPeriodoConveniado(e.target.value)} />
            )}
            {tipo === 'INTENSIFICADO' && (
              <BrInput label="Período intensificado *" placeholder="DD/MM/AAAA a DD/MM/AAAA" value={periodoIntensificado} onChange={(e) => setPeriodoIntensificado(e.target.value)} />
            )}
            <BrInput label={tipo === 'EMERGENCIAL' ? 'Motivo da emissão *' : 'Motivo / observação'} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>

          {tipo === 'EMERGENCIAL' && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-gov-background-dark block">
                Selecione os pontos recalculados. Os demais mantêm a classificação do último boletim válido: *
              </label>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 border border-gov-border rounded-gov-sm">
                {pontos.filter((p) => p.ativo && !p.grupos.includes('Especial')).map((p) => {
                  const sel = pontosSelecionados.includes(p.codigo);
                  return (
                    <button
                      key={p.codigo}
                      type="button"
                      onClick={() => togglePonto(p.codigo)}
                      className={`px-2.5 py-1 rounded-gov-sm text-xs font-bold border ${
                        sel ? 'bg-cetesb text-white border-cetesb' : 'bg-white text-gov-text border-gov-border'
                      }`}
                    >
                      {p.codigo} · {p.praia}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <GovMessage severity="info" title="Preservação de classificações">
            {tipo === 'SEMANAL'
              ? 'O boletim semanal recalcula todos os pontos ativos públicos com as amostras elegíveis do período.'
              : 'Os pontos não recalculados mantêm a classificação do último boletim válido publicado, de qualquer tipo.'}
          </GovMessage>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 bg-gov-gray-5 border border-gov-border rounded-gov-sm text-xs space-y-1">
            <div className="flex items-center justify-between">
              <strong className="text-sm text-gov-background-dark">
                Prévia do boletim {TIPO_LABEL[tipo].toLowerCase()} (não publicado)
              </strong>
              <BrTag variant="warning" density="small">Prévia / Rascunho</BrTag>
            </div>
            <p className="text-gov-text-muted">
              Período(s): {tipo === 'SEMANAL' ? `Próprio: ${periodoProprio} | Conveniado: ${periodoConveniado}` : tipo === 'MUNICIPIO_CONVENIADO' ? periodoConveniado : tipo === 'INTENSIFICADO' ? periodoIntensificado : periodoProprio}
            </p>
            <p className="text-gov-text-muted">
              Pontos recalculados neste boletim: <strong>{pontosElegiveisExibicao.length}</strong> (pontos do Grupo Especial não são divulgados).
            </p>
            <p className="text-gov-text-muted">
              Solicitante: {session.usuarioNome} · Motivo: {motivo || '—'}
            </p>
          </div>

          <div className="overflow-x-auto border border-gov-border max-h-60">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gov-gray-5 border-b border-gov-border text-gov-text-muted font-bold uppercase">
                  <th className="py-2 px-3">UGRHI / Município</th>
                  <th className="py-2 px-3">Ponto / Praia</th>
                  <th className="py-2 px-3">Periodicidade</th>
                  <th className="py-2 px-3">Classificação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gov-gray-10">
                {pontosElegiveisExibicao.map((p) => (
                  <tr key={p.codigo}>
                    <td className="py-2 px-3">{p.ugrhi} · {p.municipio}</td>
                    <td className="py-2 px-3 font-bold">
                      {p.codigo} — {p.praia}
                      {p.grupos.includes('Incondicionalmente Impróprio') ? ' *' : ''}
                      {p.periodicidade === 'Mensal' ? ' **' : ''}
                    </td>
                    <td className="py-2 px-3">{p.periodicidade}</td>
                    <td className="py-2 px-3">
                      <span className="inline-flex flex-row items-center gap-1.5">
                        <BrTag variant={p.classificacaoAtual === 'PROPRIA' ? 'success' : p.classificacaoAtual === 'IMPROPRIA' ? 'danger' : 'neutral'} density="small">
                          {CLASSIF_LABEL[p.classificacaoAtual] || p.classificacaoAtual}
                        </BrTag>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-gov-text-muted">
            Rodapé oficial: Setor de Águas Litorâneas CETESB · * Ponto incondicionalmente impróprio · ** Periodicidade mensal.
          </p>
        </div>
      )}
    </BrModal>
  );
};
