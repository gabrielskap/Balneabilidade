import React, { useState, useEffect } from 'react';
import { BrModal, BrButton, BrSelect, BrInput } from '../../../../common/dsgov';
import GovMessage from '../../../../common/GovMessage';
import { useBalneabilidade } from '../../../../../context/BalneabilidadeContext';
import type { CorBandeira } from '../../../../../types/balneabilidade';

const COR_LABEL: Record<CorBandeira, string> = { VERDE: 'Verde', VERMELHA: 'Vermelha' };

const parseDataHora = (v?: string): Date | null => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/.exec((v || '').trim());
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]);
  return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? d : null;
};

interface ModalTrocaBandeiraProps {
  isOpen: boolean;
  onClose: () => void;
  pontoPreSelecionado?: string;
}

export const ModalTrocaBandeira: React.FC<ModalTrocaBandeiraProps> = ({
  isOpen,
  onClose,
  pontoPreSelecionado,
}) => {
  const { controleBandeiras, planilhaTrocas, registrarRetornoTroca } = useBalneabilidade();

  // O retorno se refere aos pontos da planilha enviada; sem planilha com itens, usa o comparativo de bandeiras
  const opcoesPlanilha = planilhaTrocas.itens.length > 0
    ? planilhaTrocas.itens.map((it) => ({
        value: it.pontoCodigo,
        label: `${it.pontoCodigo} · ${it.pontoNome} (de ${COR_LABEL[it.corAnterior]} para ${COR_LABEL[it.corNova]})`,
      }))
    : controleBandeiras.map((b) => ({
        value: b.pontoCodigo,
        label: `${b.pontoCodigo} · ${b.pontoNome} (atual: ${COR_LABEL[b.bandeiraAtual]} | esperada: ${COR_LABEL[b.bandeiraEsperada]})`,
      }));

  const extraPreSel = pontoPreSelecionado && !opcoesPlanilha.some((o) => o.value === pontoPreSelecionado)
    ? controleBandeiras.filter((b) => b.pontoCodigo === pontoPreSelecionado).map((b) => ({
        value: b.pontoCodigo,
        label: `${b.pontoCodigo} · ${b.pontoNome} (fora da planilha atual)`,
      }))
    : [];
  const opcoesPonto = [...opcoesPlanilha, ...extraPreSel];

  const [pontoCodigo, setPontoCodigo] = useState(pontoPreSelecionado || planilhaTrocas.itens[0]?.pontoCodigo || controleBandeiras[0]?.pontoCodigo || '');
  const [bandeiraTrocada, setBandeiraTrocada] = useState<'SIM' | 'NAO'>('SIM');
  const [novaBandeira, setNovaBandeira] = useState<CorBandeira>('VERMELHA');
  const [mastroSubstituido, setMastroSubstituido] = useState<'SIM' | 'NAO'>('NAO');
  const [estadoMastro, setEstadoMastro] = useState<'OK' | 'Em manutenção' | 'Danificado' | 'Ausente'>('OK');
  const [motivoNaoTroca, setMotivoNaoTroca] = useState('');
  const [dataExecucao, setDataExecucao] = useState('');
  const [observacao, setObservacao] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setMotivoNaoTroca('');
    setObservacao('');
    setDataExecucao(new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).replace(',', ''));
    if (pontoPreSelecionado) {
      setPontoCodigo(pontoPreSelecionado);
      const item = controleBandeiras.find((c) => c.pontoCodigo === pontoPreSelecionado);
      if (item) {
        setNovaBandeira(item.bandeiraEsperada);
        setEstadoMastro(item.estadoMastro);
      }
    }
  }, [isOpen, pontoPreSelecionado, controleBandeiras]);

  const dEnvio = parseDataHora(planilhaTrocas.dataEnvio);
  const dExecPrev = parseDataHora(dataExecucao);
  const prazoExcedido = !!(dEnvio && dExecPrev && dExecPrev.getTime() - dEnvio.getTime() > 24 * 60 * 60 * 1000);

  const handleSalvar = () => {
    setError(null);
    if (bandeiraTrocada === 'NAO' && !motivoNaoTroca.trim()) {
      setError('Informe o motivo quando a bandeira não foi trocada.');
      return;
    }
    if (!pontoCodigo) {
      setError('Selecione o ponto da planilha.');
      return;
    }
    const dExec = parseDataHora(dataExecucao);
    if (!dExec) {
      setError('Informe a data e hora da execução no formato DD/MM/AAAA HH:MM.');
      return;
    }
    if (dEnvio && dExec.getTime() < dEnvio.getTime()) {
      setError('A execução não pode ser anterior ao envio da planilha.');
      return;
    }

    registrarRetornoTroca({
      planilhaCodigo: planilhaTrocas.codigo,
      boletimCodigo: planilhaTrocas.boletimCodigo,
      empresaOperadora: planilhaTrocas.empresaOperadora,
      pontoCodigo,
      bandeiraTrocada: bandeiraTrocada === 'SIM',
      novaBandeira: bandeiraTrocada === 'SIM' ? novaBandeira : undefined,
      mastroSubstituido: mastroSubstituido === 'SIM',
      estadoMastro,
      motivoNaoTroca: bandeiraTrocada === 'NAO' ? motivoNaoTroca.trim() : undefined,
      dataEnvioPlanilha: planilhaTrocas.dataEnvio || planilhaTrocas.dataGeracao,
      dataRecebimentoPlanilha: planilhaTrocas.dataEnvio || planilhaTrocas.dataGeracao,
      dataExecucaoRetorno: dataExecucao.trim(),
      prazo24hExcedido: prazoExcedido,
      observacao: observacao.trim() || undefined,
    });
    onClose();
  };

  return (
    <BrModal
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar retorno de troca de bandeira e mastro"
      subtitle={`Planilha ${planilhaTrocas.codigo} · Empresa: ${planilhaTrocas.empresaOperadora}${planilhaTrocas.dataEnvio ? ` · Enviada em ${planilhaTrocas.dataEnvio}` : ''}`}
      maxWidth="620px"
      footer={
        <>
          <BrButton variant="secondary" density="small" onClick={onClose}>Cancelar</BrButton>
          <BrButton variant="primary" density="small" onClick={handleSalvar}>Registrar retorno</BrButton>
        </>
      }
    >
      <div className="space-y-4">
        {error && <GovMessage severity="danger" title="Validação" onClose={() => setError(null)}>{error}</GovMessage>}

        {!planilhaTrocas.dataEnvio && (
          <GovMessage severity="warning" title="Planilha ainda não enviada">
            A planilha de trocas ainda não foi enviada à empresa operadora. O retorno pode ser registrado, mas o prazo de 24 horas só é contado a partir do envio.
          </GovMessage>
        )}

        <BrSelect
          label="Ponto da planilha *"
          value={pontoCodigo}
          onChange={(e) => setPontoCodigo(e.target.value)}
          options={opcoesPonto}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <BrSelect
            label="Bandeira trocada? *"
            value={bandeiraTrocada}
            onChange={(e) => setBandeiraTrocada(e.target.value as 'SIM' | 'NAO')}
            options={[
              { value: 'SIM', label: 'Sim, troca executada' },
              { value: 'NAO', label: 'Não, troca não executada (pendência mantida)' },
            ]}
          />

          {bandeiraTrocada === 'SIM' ? (
            <BrSelect
              label="Nova cor em campo *"
              value={novaBandeira}
              onChange={(e) => setNovaBandeira(e.target.value as CorBandeira)}
              options={[
                { value: 'VERDE', label: 'Verde (Própria)' },
                { value: 'VERMELHA', label: 'Vermelha (Imprópria)' },
              ]}
            />
          ) : (
            <BrInput
              label="Motivo da não troca *"
              placeholder="Ex: Ressaca / acesso interditado"
              value={motivoNaoTroca}
              onChange={(e) => setMotivoNaoTroca(e.target.value)}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <BrSelect
            label="Mastro substituído?"
            value={mastroSubstituido}
            onChange={(e) => setMastroSubstituido(e.target.value as 'SIM' | 'NAO')}
            options={[
              { value: 'NAO', label: 'Não' },
              { value: 'SIM', label: 'Sim' },
            ]}
          />
          <BrSelect
            label="Estado do mastro"
            value={estadoMastro}
            onChange={(e) => setEstadoMastro(e.target.value as typeof estadoMastro)}
            options={[
              { value: 'OK', label: 'OK' },
              { value: 'Em manutenção', label: 'Em manutenção' },
              { value: 'Danificado', label: 'Danificado' },
              { value: 'Ausente', label: 'Ausente' },
            ]}
          />
          <BrInput
            label="Data/hora da execução *"
            placeholder="DD/MM/AAAA HH:MM"
            value={dataExecucao}
            onChange={(e) => setDataExecucao(e.target.value)}
          />
        </div>

        {prazoExcedido && (
          <span className="text-xs text-gov-status-atencao-text font-medium">
            Retorno registrado mais de 24 horas após o envio da planilha. O atraso ficará registrado.
          </span>
        )}

        <BrInput
          label="Observação operacional"
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </div>
    </BrModal>
  );
};
