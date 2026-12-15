import React, { useState, useEffect } from 'react';
import { BrModal, BrButton, BrSelect, BrInput } from '../../../../common/dsgov';
import GovMessage from '../../../../common/GovMessage';
import { useBalneabilidade } from '../../../../../context/BalneabilidadeContext';
import type { VinculoPontoGrupo } from '../../../../../types/balneabilidade';

interface ModalVincularGrupoProps {
  isOpen: boolean;
  onClose: () => void;
  vinculoEdicao?: VinculoPontoGrupo | null;
  modo?: 'INCLUIR' | 'ALTERAR' | 'ENCERRAR';
}

const DIAS_SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

// DD/MM/AAAA → AAAA-MM-DD (comparável); vazio = vigência em aberto
const toIso = (d?: string) => (d && d.trim() ? d.trim().split('/').reverse().join('-') : '');
const FIM_ABERTO = '9999-12-31';

export const ModalVincularGrupo: React.FC<ModalVincularGrupoProps> = ({
  isOpen,
  onClose,
  vinculoEdicao = null,
  modo = 'INCLUIR',
}) => {
  const {
    pontos,
    gruposFuncionais,
    vinculosPontoGrupo,
    adicionarVinculo,
    atualizarVinculo,
    encerrarVinculo,
  } = useBalneabilidade();

  const [pontoCodigo, setPontoCodigo] = useState(pontos[0]?.codigo || 'ST-001');
  const [grupoNome, setGrupoNome] = useState(gruposFuncionais[0]?.nome || 'Município Conveniado');
  const [inicioVigencia, setInicioVigencia] = useState('07/09/2026');
  const [fimVigencia, setFimVigencia] = useState('');
  const [motivo, setMotivo] = useState('');
  const [diasIntensificada, setDiasIntensificada] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (vinculoEdicao) {
      setPontoCodigo(vinculoEdicao.pontoCodigo);
      setGrupoNome(vinculoEdicao.grupoNome);
      setInicioVigencia(vinculoEdicao.inicioVigencia);
      setFimVigencia(vinculoEdicao.fimVigencia || (modo === 'ENCERRAR' ? '07/09/2026' : ''));
      setMotivo(vinculoEdicao.motivo || '');
      setDiasIntensificada(vinculoEdicao.diasColetaIntensificada || []);
    } else {
      setPontoCodigo(pontos[0]?.codigo || 'ST-001');
      setGrupoNome(gruposFuncionais[0]?.nome || 'Município Conveniado');
      setInicioVigencia('07/09/2026');
      setFimVigencia('');
      setMotivo('');
      setDiasIntensificada([]);
    }
  }, [isOpen, vinculoEdicao, modo, pontos, gruposFuncionais]);

  const isImproprio = grupoNome.toLowerCase().includes('impróprio');
  const isIntensificado = grupoNome.toLowerCase().includes('intensificado');

  const toggleDia = (dia: string) => {
    setDiasIntensificada((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia]
    );
  };

  const handleSalvar = () => {
    setError(null);

    if (modo === 'ENCERRAR' && vinculoEdicao) {
      if (!fimVigencia.trim()) {
        setError('Informe a data final da vigência para encerrar o vínculo.');
        return;
      }
      if (toIso(fimVigencia) < toIso(vinculoEdicao.inicioVigencia)) {
        setError('A data final não pode ser anterior ao início da vigência do vínculo.');
        return;
      }
      if (isImproprio && !motivo.trim()) {
        setError('Informe o motivo do encerramento do vínculo com o grupo Incondicionalmente Impróprio.');
        return;
      }
      encerrarVinculo(vinculoEdicao.id, fimVigencia.trim(), motivo.trim() || undefined);
      onClose();
      return;
    }

    if (!inicioVigencia.trim()) {
      setError('A data de início da vigência é obrigatória.');
      return;
    }

    if (isImproprio && !motivo.trim()) {
      setError('O motivo do vínculo é obrigatório para o grupo Incondicionalmente Impróprio.');
      return;
    }

    if (fimVigencia.trim() && toIso(fimVigencia) < toIso(inicioVigencia)) {
      setError('O fim da vigência não pode ser anterior ao início.');
      return;
    }

    // Sobreposição: o mesmo ponto não pode ter dois períodos do mesmo grupo que se cruzem
    // (inclui vínculos já encerrados — o histórico é preservado e conta para a validação).
    const ini = toIso(inicioVigencia);
    const fim = toIso(fimVigencia) || FIM_ABERTO;
    const sobreposto = vinculosPontoGrupo.find((v) => {
      if (v.id === vinculoEdicao?.id || v.pontoCodigo !== pontoCodigo || v.grupoNome !== grupoNome) return false;
      const vIni = toIso(v.inicioVigencia);
      const vFim = toIso(v.fimVigencia) || FIM_ABERTO;
      return ini <= vFim && vIni <= fim;
    });
    if (sobreposto) {
      setError(
        `O ponto ${pontoCodigo} já participa do grupo "${grupoNome}" no período de ${sobreposto.inicioVigencia}${sobreposto.fimVigencia ? ` a ${sobreposto.fimVigencia}` : ' (em aberto)'}. Ajuste as datas para não sobrepor os períodos.`
      );
      return;
    }

    if (isIntensificado && diasIntensificada.length === 0) {
      setError('Informe os dias de coleta intensificada para este grupo.');
      return;
    }

    // Validar exclusividade de grupo (BAL-REF024 / BAL-REF025)
    const grupoAlvo = gruposFuncionais.find((g) => g.nome === grupoNome);
    const vinculosAtivosDoPonto = vinculosPontoGrupo.filter(
      (v) => v.pontoCodigo === pontoCodigo && v.situacao === 'VIGENTE' && v.id !== vinculoEdicao?.id
    );

    if (grupoAlvo?.grupoExclusivo && vinculosAtivosDoPonto.length > 0) {
      setError(
        `O grupo "${grupoNome}" é exclusivo e não pode coexistir com outros vínculos vigentes no ponto ${pontoCodigo} (${vinculosAtivosDoPonto.map((v) => v.grupoNome).join(', ')}). Encerre o vínculo anterior primeiro.`
      );
      return;
    }

    const existeExclusivoVigente = vinculosAtivosDoPonto.find(
      (v) => gruposFuncionais.find((g) => g.nome === v.grupoNome)?.grupoExclusivo
    );
    if (existeExclusivoVigente) {
      setError(
        `O ponto ${pontoCodigo} possui vínculo vigente com grupo exclusivo ("${existeExclusivoVigente.grupoNome}"). Encerre-o antes de vincular outro grupo.`
      );
      return;
    }

    if (modo === 'ALTERAR' && vinculoEdicao) {
      atualizarVinculo({
        ...vinculoEdicao,
        pontoCodigo,
        grupoNome,
        inicioVigencia: inicioVigencia.trim(),
        fimVigencia: fimVigencia.trim() || undefined,
        motivo: motivo.trim() || undefined,
        diasColetaIntensificada: isIntensificado ? diasIntensificada : undefined,
      });
    } else {
      adicionarVinculo({
        id: `VIN-${Date.now().toString().slice(-4)}`,
        pontoCodigo,
        grupoNome,
        inicioVigencia: inicioVigencia.trim(),
        fimVigencia: fimVigencia.trim() || undefined,
        motivo: motivo.trim() || undefined,
        diasColetaIntensificada: isIntensificado ? diasIntensificada : undefined,
        situacao: 'VIGENTE',
      });
    }

    onClose();
  };

  const titulo =
    modo === 'ENCERRAR'
      ? `Encerrar vínculo: ${vinculoEdicao?.pontoCodigo} → ${vinculoEdicao?.grupoNome}`
      : modo === 'ALTERAR'
        ? `Alterar vínculo: ${vinculoEdicao?.pontoCodigo} → ${vinculoEdicao?.grupoNome}`
        : 'Vincular ponto a grupo';

  return (
    <BrModal
      isOpen={isOpen}
      onClose={onClose}
      title={titulo}
      subtitle="Os períodos de um mesmo ponto e grupo não podem se sobrepor. Encerrar um vínculo preserva o histórico."
      maxWidth="620px"
      footer={
        <>
          <BrButton variant="secondary" density="small" onClick={onClose}>
            Cancelar
          </BrButton>
          <BrButton variant="primary" density="small" onClick={handleSalvar}>
            {modo === 'ENCERRAR' ? 'Confirmar encerramento' : modo === 'ALTERAR' ? 'Salvar alteração' : 'Salvar vínculo'}
          </BrButton>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <GovMessage severity="danger" title="Validação de vínculo" onClose={() => setError(null)}>
            {error}
          </GovMessage>
        )}

        <BrSelect
          label="Ponto de Balneabilidade *"
          id="vinculo-ponto-select"
          value={pontoCodigo}
          disabled={modo !== 'INCLUIR'}
          onChange={(e) => setPontoCodigo(e.target.value)}
          options={pontos.map((p) => ({
            label: `${p.codigo} · ${p.nomeReferencia}`,
            value: p.codigo,
          }))}
        />

        <BrSelect
          label="Grupo *"
          id="vinculo-grupo-select"
          value={grupoNome}
          disabled={modo === 'ENCERRAR'}
          onChange={(e) => setGrupoNome(e.target.value)}
          options={gruposFuncionais.map((g) => ({
            label: `${g.nome}${g.grupoExclusivo ? ' (Exclusivo)' : ''}`,
            value: g.nome,
          }))}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <BrInput
            label="Início da vigência *"
            id="vinculo-inicio"
            placeholder="DD/MM/AAAA"
            disabled={modo === 'ENCERRAR'}
            value={inicioVigencia}
            onChange={(e) => setInicioVigencia(e.target.value)}
          />
          <BrInput
            label={modo === 'ENCERRAR' ? 'Fim da vigência *' : 'Fim da vigência (opcional)'}
            id="vinculo-fim"
            placeholder="DD/MM/AAAA"
            value={fimVigencia}
            onChange={(e) => setFimVigencia(e.target.value)}
          />
        </div>

        <span className="text-[11px] text-gov-text-muted">
          Validação de período: o sistema verifica todo o intervalo informado, inclusive vínculos já encerrados.
        </span>

        <BrInput
          label={isImproprio ? (modo === 'ENCERRAR' ? 'Motivo do encerramento *' : 'Motivo do vínculo *') : 'Motivo / Observação'}
          id="vinculo-motivo"
          placeholder="Descreva a justificativa técnica..."
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />

        {isIntensificado && modo !== 'ENCERRAR' && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-gov-background-dark block">
              Dias de coleta intensificada *
            </label>
            <div className="flex flex-wrap gap-2">
              {DIAS_SEMANA.map((dia) => {
                const selected = diasIntensificada.includes(dia);
                return (
                  <button
                    key={dia}
                    type="button"
                    onClick={() => toggleDia(dia)}
                    className={`px-3 py-1.5 rounded-gov-sm text-xs font-bold border transition-colors ${
                      selected
                        ? 'bg-cetesb text-white border-cetesb'
                        : 'bg-gov-pure-0 text-gov-text border-gov-border hover:border-cetesb'
                    }`}
                  >
                    {dia}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </BrModal>
  );
};
