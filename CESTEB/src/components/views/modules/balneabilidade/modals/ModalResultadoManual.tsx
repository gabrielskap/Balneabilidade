import React, { useState } from 'react';
import { BrModal, BrButton, BrSelect, BrInput, BrUpload, BrTag } from '../../../../common/dsgov';
import GovMessage from '../../../../common/GovMessage';
import { useBalneabilidade } from '../../../../../context/useBalneabilidade';

const LABORATORIOS_CETESB = [
  'Laboratório de Microbiologia CETESB — São Paulo',
  'Laboratório Regional CETESB — Santos',
  'Laboratório Regional CETESB — Taubaté',
];

interface ModalResultadoManualProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ModalResultadoManual: React.FC<ModalResultadoManualProps> = ({ isOpen, onClose }) => {
  const {
    pontos,
    laboratoriosConveniados,
    tiposColeta,
    adicionarResultado,
    session,
  } = useBalneabilidade();

  // A origem é definida pelo perfil: o laboratório conveniado registra os próprios resultados;
  // a inclusão manual é exclusiva do setor CETESB.
  const isLabProfile = session.perfil === 'LABORATORIO';
  const origem: 'Conveniado' | 'Manual_CETESB' = isLabProfile ? 'Conveniado' : 'Manual_CETESB';
  const labDoUsuario = laboratoriosConveniados.find((l) => l.id === session.laboratorioId);
  const laboratorio = labDoUsuario?.nome || '';
  // Pontos autorizados ao laboratório: escopo de município do convênio
  const pontosPermitidos = isLabProfile && session.municipioEscopo
    ? pontos.filter((p) => p.municipio === session.municipioEscopo)
    : pontos;
  const [pontoCodigo, setPontoCodigo] = useState(pontosPermitidos[0]?.codigo || '');
  const [dataHora, setDataHora] = useState('07/09/2026 09:30');
  const [codigoAmostra, setCodigoAmostra] = useState('');
  const [laudoCodigo, setLaudoCodigo] = useState('');
  const [parametro, setParametro] = useState('Enterococos');
  const [sinalResultado, setSinalResultado] = useState<'' | '<' | '>' | '='>('');
  const [resultadoValor, setResultadoValor] = useState('');
  const [tipoColetaCodigo, setTipoColetaCodigo] = useState('0');
  const [ordemServico, setOrdemServico] = useState('');
  const [laboratorioCetesb, setLaboratorioCetesb] = useState(LABORATORIOS_CETESB[0]);
  const [laudosPdf, setLaudosPdf] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [estavaAberto, setEstavaAberto] = useState(isOpen);
  if (estavaAberto !== isOpen) {
    setEstavaAberto(isOpen);
    if (isOpen) {
      setError(null);
      setCodigoAmostra('');
      setLaudoCodigo('');
      setSinalResultado('');
      setResultadoValor('');
      setOrdemServico('');
      setLaudosPdf([]);
    }
  }

  const handleAddPdf = (files: FileList | null) => {
    if (!files) return;
    const names = Array.from(files).map((f) => f.name);
    setLaudosPdf((prev) => Array.from(new Set([...prev, ...names])));
  };

  const handleSalvar = () => {
    setError(null);
    if (!codigoAmostra.trim()) {
      setError('Informe o código da amostra.');
      return;
    }
    const val = parseFloat(resultadoValor);
    if (Number.isNaN(val) || val < 0) {
      setError('O valor do resultado microbiológico deve ser numérico e não negativo.');
      return;
    }
    if (!pontosPermitidos.some((p) => p.codigo === pontoCodigo)) {
      setError('Selecione um ponto autorizado.');
      return;
    }
    if (origem === 'Conveniado') {
      if (!laboratorio) {
        setError('Usuário sem laboratório conveniado vinculado. Solicite o vínculo à CETESB.');
        return;
      }
      if (!laudoCodigo.trim()) {
        setError('Informe o código do laudo emitido pelo laboratório conveniado.');
        return;
      }
      if (laudosPdf.length === 0) {
        setError('Anexe ao menos um laudo em PDF.');
        return;
      }
    }
    if (origem === 'Manual_CETESB' && !ordemServico.trim()) {
      setError('Informe a ordem de serviço (OS).');
      return;
    }
    if (origem === 'Manual_CETESB' && !laudoCodigo.trim()) {
      setError('Informe o código do laudo.');
      return;
    }

    const now = new Date();
    const dataInclusao = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    adicionarResultado({
      id: `RES-${Date.now().toString().slice(-5)}`,
      codigoAmostra: codigoAmostra.trim(),
      pontoCodigo,
      dataHoraColeta: dataHora.trim(),
      dataInclusao,
      origem,
      laboratorio: origem === 'Conveniado' ? laboratorio : laboratorioCetesb,
      parametro,
      sinalResultado,
      resultadoValor: val,
      unidade: 'NMP/100mL', // Unidade padrão do parâmetro (BAL-REF020/021)
      laudoCodigo: laudoCodigo.trim(),
      laudosPdf: origem === 'Conveniado' ? laudosPdf : [],
      tipoColetaCodigo: origem === 'Manual_CETESB' ? tipoColetaCodigo : undefined,
      ordemServico: origem === 'Manual_CETESB' ? ordemServico.trim() : undefined,
      situacao: 'VALIDO',
    });

    onClose();
  };

  return (
    <BrModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        origem === 'Conveniado'
          ? 'Incluir resultado de laboratório conveniado'
          : 'Incluir resultado manual da CETESB'
      }
      subtitle="Preserva origem, data real da coleta, sinal separado do valor e unidade padrão do parâmetro."
      maxWidth="700px"
      footer={
        <>
          <BrButton variant="secondary" density="small" onClick={onClose}>
            Cancelar
          </BrButton>
          <BrButton variant="primary" density="small" onClick={handleSalvar}>
            Salvar resultado
          </BrButton>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <GovMessage severity="danger" title="Validação" onClose={() => setError(null)}>
            {error}
          </GovMessage>
        )}

        <div className="flex flex-row flex-wrap items-center gap-3 px-3 py-2 bg-gov-gray-2 border border-gov-border rounded-gov-sm text-[11px] text-gov-text-muted">
          <span>
            <strong className="text-gov-background-dark">Origem do registro:</strong>{' '}
            {origem === 'Conveniado' ? 'Laboratório conveniado' : 'Inclusão manual CETESB'}
          </span>
          <span>
            <strong className="text-gov-background-dark">Data da inclusão:</strong> registrada automaticamente ao salvar
          </span>
          <span>
            <strong className="text-gov-background-dark">Incluído por:</strong> {session.usuarioNome}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {origem === 'Conveniado' ? (
            <BrInput
              label="Laboratório conveniado"
              id="manual-lab"
              value={labDoUsuario ? `${labDoUsuario.nome} (${labDoUsuario.municipio})` : 'Nenhum laboratório vinculado'}
              disabled
              readOnly
            />
          ) : (
            <BrSelect
              label="Tipo de coleta *"
              id="manual-tipo-coleta"
              value={tipoColetaCodigo}
              onChange={(e) => setTipoColetaCodigo(e.target.value)}
              options={tiposColeta.map((t) => ({ label: t.descricao, value: t.codigo }))}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <BrSelect
            label="Ponto de coleta *"
            id="manual-ponto"
            value={pontoCodigo}
            onChange={(e) => setPontoCodigo(e.target.value)}
            options={pontosPermitidos.map((p) => ({
              label: `${p.codigo} - ${p.nomeReferencia}`,
              value: p.codigo,
            }))}
          />
          <BrInput
            label="Data/Hora real da coleta *"
            id="manual-datahora"
            placeholder="DD/MM/AAAA HH:MM"
            value={dataHora}
            onChange={(e) => setDataHora(e.target.value)}
          />
          <BrInput
            label="Código da amostra *"
            id="manual-amostra-cod"
            placeholder="Ex: A-99320"
            value={codigoAmostra}
            onChange={(e) => setCodigoAmostra(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <BrSelect
            label="Parâmetro *"
            id="manual-param"
            value={parametro}
            onChange={(e) => setParametro(e.target.value)}
            options={[
              { label: 'Enterococos', value: 'Enterococos' },
              { label: 'Escherichia coli', value: 'Escherichia coli' },
            ]}
          />
          <BrSelect
            label="Sinal"
            id="manual-sinal"
            value={sinalResultado}
            onChange={(e) => setSinalResultado(e.target.value as '' | '<' | '>' | '=')}
            options={[
              { label: 'Exato (=)', value: '' },
              { label: 'Menor que (<)', value: '<' },
              { label: 'Maior que (>)', value: '>' },
            ]}
          />
          <BrInput
            label="Valor numérico *"
            id="manual-resultado-val"
            type="number"
            placeholder="Ex: 10"
            value={resultadoValor}
            onChange={(e) => setResultadoValor(e.target.value)}
          />
          <BrInput
            label="Unidade padrão"
            id="manual-unidade"
            value="NMP/100mL"
            disabled
          />
        </div>

        {origem === 'Conveniado' ? (
          <div className="space-y-3 border-t border-gov-border pt-3">
            <BrInput
              label="Código do laudo conveniado *"
              id="manual-laudo-cod"
              placeholder="Ex: LD-88210"
              value={laudoCodigo}
              onChange={(e) => setLaudoCodigo(e.target.value)}
            />
            <BrUpload
              id="upload-laudo-pdf"
              label="Anexar laudo(s) em PDF (um ou mais arquivos) *"
              accept=".pdf"
              multiple
              onFilesChange={handleAddPdf}
            />
            {laudosPdf.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {laudosPdf.map((name) => (
                  <BrTag key={name} variant="info" density="small">
                    <i className="fas fa-file-pdf mr-1" />
                    {name}
                  </BrTag>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="border-t border-gov-border pt-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <BrSelect
                label="Laboratório *"
                id="manual-lab-cetesb"
                value={laboratorioCetesb}
                onChange={(e) => setLaboratorioCetesb(e.target.value)}
                options={LABORATORIOS_CETESB.map((l) => ({ label: l, value: l }))}
              />
              <BrInput
                label="Código do laudo *"
                id="manual-laudo-cetesb"
                placeholder="Ex: LD-CET-1203"
                value={laudoCodigo}
                onChange={(e) => setLaudoCodigo(e.target.value)}
              />
              <BrInput
                label="Ordem de serviço (OS) *"
                id="manual-os"
                placeholder="Ex: OS-2026-450"
                value={ordemServico}
                onChange={(e) => setOrdemServico(e.target.value)}
              />
            </div>
            <p className="text-[11px] text-gov-text-muted mt-1">
              A inclusão manual preserva a data real da coleta, sem ajuste automático para o domingo da semana.
            </p>
          </div>
        )}
      </div>
    </BrModal>
  );
};
