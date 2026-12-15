import React, { useState, useEffect, useMemo } from 'react';
import { BrModal, BrButton, BrInput, BrSelect, BrTag } from '../../../../common/dsgov';
import GovMessage from '../../../../common/GovMessage';
import { useBalneabilidade } from '../../../../../context/BalneabilidadeContext';
import type { PontoBalneabilidade } from '../../../../../types/balneabilidade';

interface ModalNovoPontoProps {
  isOpen: boolean;
  onClose: () => void;
  pontoEdicao?: PontoBalneabilidade | null;
}

export const ModalNovoPonto: React.FC<ModalNovoPontoProps> = ({ isOpen, onClose, pontoEdicao }) => {
  const {
    adicionarPonto,
    atualizarPonto,
    pontos,
    praias,
    municipiosLitoraneos,
    gruposFuncionais,
    vinculosPontoGrupo,
    adicionarVinculo,
    auditoria,
  } = useBalneabilidade();

  const [activeTab, setActiveTab] = useState<'infoaguas' | 'balneabilidade' | 'coordenadas' | 'grupos' | 'historico'>('infoaguas');
  const [isDirty, setIsDirty] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const [numeroCorporativo, setNumeroCorporativo] = useState('');
  const [nomeReferencia, setNomeReferencia] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [praia, setPraia] = useState('');
  const [distanciaExtremoNorte, setDistanciaExtremoNorte] = useState('');
  const [periodicidade, setPeriodicidade] = useState<'' | 'Semanal' | 'Mensal'>('');
  const [localReferencia, setLocalReferencia] = useState('');
  const [ativo, setAtivo] = useState<boolean>(true);
  const [dataCadastro, setDataCadastro] = useState('07/09/2026');

  const [tipoCoordenada, setTipoCoordenada] = useState<'' | 'LAT_LONG' | 'UTM'>('');
  const [fusoUtm, setFusoUtm] = useState<'' | '22' | '23'>('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [utmX, setUtmX] = useState('');
  const [utmY, setUtmY] = useState('');

  const [grupoInicial, setGrupoInicial] = useState('');
  const [inicioVigenciaGrupo, setInicioVigenciaGrupo] = useState('07/09/2026');
  const [fimVigenciaGrupo, setFimVigenciaGrupo] = useState('');
  const [motivoGrupo, setMotivoGrupo] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Situação do registro no cadastro corporativo de pontos (serviço do InfoÁguas).
  // O número corporativo só existe depois que o cadastro corporativo confirma a operação.
  type SituacaoCorporativa = 'aguardando' | 'registrando' | 'confirmado' | 'indisponivel';
  const [situacaoCorporativa, setSituacaoCorporativa] = useState<SituacaoCorporativa>('aguardando');
  const [simularIndisponibilidade, setSimularIndisponibilidade] = useState(false);

  const munObj = useMemo(
    () => municipiosLitoraneos.find((m) => m.nome === municipio),
    [municipiosLitoraneos, municipio]
  );

  const praiasDisponiveis = useMemo(() => {
    if (!municipio) return praias;
    return praias.filter((pr) => pr.municipios.includes(municipio) || pr.municipio === municipio);
  }, [praias, municipio]);

  const sequencialCalculado = useMemo(() => {
    if (pontoEdicao) return pontoEdicao.sequencial;
    if (!municipio || !praia) return 1;
    return pontos.filter((p) => p.municipio === municipio && p.praia === praia).length + 1;
  }, [pontoEdicao, pontos, municipio, praia]);

  const codigoInteligentePreview = useMemo(() => {
    if (pontoEdicao) return pontoEdicao.codigo;
    const siglaMun = munObj?.siglaLitoranea || 'MUN';
    const prObj = praias.find((pr) => pr.nome === praia);
    const siglaPr = prObj?.sigla || 'PR';
    const seqStr = String(sequencialCalculado).padStart(3, '0');
    const dist = distanciaExtremoNorte ? `-${distanciaExtremoNorte}m` : '';
    return `${siglaMun}-${siglaPr}-${seqStr}${dist}`;
  }, [pontoEdicao, munObj, praias, praia, sequencialCalculado, distanciaExtremoNorte]);

  useEffect(() => {
    if (!isOpen) return;
    setConfirmAbandon(false);
    setIsDirty(false);
    setError(null);
    setActiveTab('infoaguas');
    setSituacaoCorporativa(pontoEdicao ? 'confirmado' : 'aguardando');
    setSimularIndisponibilidade(false);
    setFimVigenciaGrupo('');

    if (pontoEdicao) {
      setNumeroCorporativo(pontoEdicao.numeroCorporativoInfoAguas);
      setNomeReferencia(pontoEdicao.nomeReferencia);
      setMunicipio(pontoEdicao.municipio);
      setPraia(pontoEdicao.praia);
      setDistanciaExtremoNorte(String(pontoEdicao.distanciaExtremoNorte));
      setPeriodicidade(pontoEdicao.periodicidade);
      setLocalReferencia(pontoEdicao.localReferenciaColeta);
      setAtivo(pontoEdicao.ativo);
      setDataCadastro(pontoEdicao.dataCadastro);
      setTipoCoordenada(pontoEdicao.tipoCoordenada);
      setFusoUtm(pontoEdicao.fusoUtm || '');
      setLat(String(pontoEdicao.coordenadas.latitude));
      setLng(String(pontoEdicao.coordenadas.longitude));
      setUtmX(pontoEdicao.coordenadas.utmX);
      setUtmY(pontoEdicao.coordenadas.utmY);
      setGrupoInicial(pontoEdicao.grupos[0] || '');
    } else {
      setNumeroCorporativo('');
      setNomeReferencia('');
      setMunicipio('');
      setPraia('');
      setDistanciaExtremoNorte('');
      setPeriodicidade('');
      setLocalReferencia('');
      setAtivo(true);
      setDataCadastro('07/09/2026');
      setTipoCoordenada('');
      setFusoUtm('');
      setLat('');
      setLng('');
      setUtmX('');
      setUtmY('');
      setGrupoInicial('');
      setInicioVigenciaGrupo('07/09/2026');
      setMotivoGrupo('');
    }
  }, [pontoEdicao, isOpen]);

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
  };

  const handleRequestClose = () => {
    if (isDirty) {
      setConfirmAbandon(true);
    } else {
      onClose();
    }
  };

  const handleSalvar = () => {
    setError(null);
    if (!nomeReferencia.trim()) {
      setError('Informe a descrição / nome de referência do ponto.');
      setActiveTab('infoaguas');
      return;
    }
    if (!municipio || !praia) {
      setError('Selecione o município e a praia. Esses campos não podem ser alterados depois da inclusão.');
      setActiveTab('balneabilidade');
      return;
    }
    if (!pontoEdicao && !praiasDisponiveis.some((pr) => pr.nome === praia)) {
      setError(`A praia ${praia} não pertence ao município ${municipio}. Escolha uma praia da lista do município selecionado.`);
      setActiveTab('balneabilidade');
      return;
    }
    if (!distanciaExtremoNorte || Number.isNaN(Number(distanciaExtremoNorte))) {
      setError('Informe a distância ao extremo norte em metros.');
      setActiveTab('balneabilidade');
      return;
    }
    if (!periodicidade) {
      setError('Selecione a periodicidade de coleta (Semanal ou Mensal).');
      setActiveTab('balneabilidade');
      return;
    }
    if (!dataCadastro.trim()) {
      setError('A data de cadastramento é obrigatória.');
      setActiveTab('balneabilidade');
      return;
    }
    if (!tipoCoordenada) {
      setError('Selecione o tipo de coordenada (LAT/LONG ou UTM) no datum SIRGAS 2000.');
      setActiveTab('coordenadas');
      return;
    }
    if (tipoCoordenada === 'LAT_LONG') {
      if (!lat.trim() || !lng.trim() || Number.isNaN(Number(lat)) || Number.isNaN(Number(lng))) {
        setError('Informe latitude e longitude com valores numéricos válidos.');
        setActiveTab('coordenadas');
        return;
      }
    }
    if (tipoCoordenada === 'UTM') {
      if (!utmX.trim() || !utmY.trim() || !fusoUtm) {
        setError('Informe UTM E, UTM N e o Fuso (22 ou 23) em SIRGAS 2000.');
        setActiveTab('coordenadas');
        return;
      }
    }
    if (!pontoEdicao && !grupoInicial) {
      setError('Selecione o grupo inicial do ponto.');
      setActiveTab('grupos');
      return;
    }
    if (!pontoEdicao && fimVigenciaGrupo.trim()) {
      const toIso = (d: string) => d.split('/').reverse().join('-');
      if (toIso(fimVigenciaGrupo.trim()) < toIso(inicioVigenciaGrupo.trim())) {
        setError('O fim da vigência do vínculo não pode ser anterior ao início.');
        setActiveTab('grupos');
        return;
      }
    }

    if (pontoEdicao) {
      gravarPonto(numeroCorporativo);
      return;
    }

    // Inclusão: primeiro registra o ponto no cadastro corporativo e recebe o número oficial.
    // Indisponibilidade do serviço não é tratada como "ponto inexistente": nada é gravado
    // localmente e o usuário pode tentar de novo sem risco de duplicar o ponto.
    setSituacaoCorporativa('registrando');
    window.setTimeout(() => {
      if (simularIndisponibilidade) {
        setSituacaoCorporativa('indisponivel');
        setActiveTab('infoaguas');
        return;
      }
      const numero = numeroCorporativo || String(Math.floor(10100 + Math.random() * 800));
      setNumeroCorporativo(numero);
      setSituacaoCorporativa('confirmado');
      gravarPonto(numero);
    }, 900);
  };

  const gravarPonto = (numeroOficial: string) => {
    const ponto: PontoBalneabilidade = {
      numeroCorporativoInfoAguas: numeroOficial,
      codigo: codigoInteligentePreview,
      sequencial: sequencialCalculado,
      distanciaExtremoNorte: Number(distanciaExtremoNorte),
      nomeReferencia: nomeReferencia.trim(),
      ugrhi: munObj ? `${munObj.ugrhiCodigo} (${munObj.ugrhiNome})` : pontoEdicao?.ugrhi || '',
      municipio,
      praia,
      periodicidade: periodicidade as 'Semanal' | 'Mensal',
      localReferenciaColeta: localReferencia.trim() || 'Referência não informada',
      tipoCoordenada: tipoCoordenada as 'LAT_LONG' | 'UTM',
      fusoUtm: tipoCoordenada === 'UTM' ? (fusoUtm as '22' | '23') : undefined,
      datum: 'SIRGAS 2000',
      coordenadas: {
        latitude: tipoCoordenada === 'LAT_LONG' ? Number(lat) : pontoEdicao?.coordenadas.latitude || -23.9688,
        longitude: tipoCoordenada === 'LAT_LONG' ? Number(lng) : pontoEdicao?.coordenadas.longitude || -46.3332,
        utmX: tipoCoordenada === 'UTM' ? utmX.trim() : pontoEdicao?.coordenadas.utmX || '',
        utmY: tipoCoordenada === 'UTM' ? utmY.trim() : pontoEdicao?.coordenadas.utmY || '',
      },
      dataCadastro,
      // Ponto novo NÃO recebe classificação Própria nem resultado fictício (UX-001)
      classificacaoAtual: pontoEdicao ? pontoEdicao.classificacaoAtual : 'INDETERMINADA',
      subcategoriaAtual: pontoEdicao ? pontoEdicao.subcategoriaAtual : 'INDETERMINADA',
      boletimPublicacaoRef: pontoEdicao ? pontoEdicao.boletimPublicacaoRef : undefined,
      ultimoIndicador: pontoEdicao ? pontoEdicao.ultimoIndicador : undefined,
      grupos: pontoEdicao ? pontoEdicao.grupos : [grupoInicial],
      ativo: pontoEdicao ? ativo : true,
      usadoEmBoletimAnterior: pontoEdicao?.usadoEmBoletimAnterior,
      ultimoEnvioAutoLab: pontoEdicao?.ultimoEnvioAutoLab || {
        dataHora: dataCadastro,
        situacao: 'PENDENTE',
        detalhe: 'Aguardando disponibilização ao AutoLab.',
      },
    };

    if (pontoEdicao) {
      atualizarPonto(ponto);
    } else {
      const resultado = adicionarPonto(ponto);
      if (!resultado.ok) {
        // Ponto corporativo já criado: não recria; apenas pede revisão local (reconciliação pelo número oficial).
        setError(resultado.error || 'Não foi possível concluir a inclusão.');
        setActiveTab('balneabilidade');
        return;
      }
      adicionarVinculo({
        id: `VIN-${Date.now().toString().slice(-4)}`,
        pontoCodigo: ponto.codigo,
        grupoNome: grupoInicial,
        inicioVigencia: inicioVigenciaGrupo,
        fimVigencia: fimVigenciaGrupo.trim() || undefined,
        motivo: motivoGrupo || 'Vínculo inicial no cadastro do ponto',
        situacao: 'VIGENTE',
      });
    }

    onClose();
  };

  const vinculosDoPonto = useMemo(
    () => (pontoEdicao ? vinculosPontoGrupo.filter((v) => v.pontoCodigo === pontoEdicao.codigo) : []),
    [pontoEdicao, vinculosPontoGrupo]
  );

  const historicoSituacao = useMemo(
    () =>
      pontoEdicao
        ? auditoria.filter((a) => a.entidade.includes(pontoEdicao.codigo) && a.valorAnterior)
        : [],
    [pontoEdicao, auditoria]
  );

  const tabs = [
    { id: 'infoaguas', label: '1. Dados corporativos' },
    { id: 'balneabilidade', label: '2. Balneabilidade' },
    { id: 'coordenadas', label: '3. Coordenadas (SIRGAS 2000)' },
    { id: 'grupos', label: '4. Grupos e vigência' },
    { id: 'historico', label: '5. Histórico' },
  ] as const;

  const salvando = situacaoCorporativa === 'registrando';

  return (
    <BrModal
      isOpen={isOpen}
      onClose={handleRequestClose}
      title={
        pontoEdicao
          ? `Alterar ponto ${pontoEdicao.codigo} (nº corporativo ${pontoEdicao.numeroCorporativoInfoAguas})`
          : 'Novo ponto de Balneabilidade'
      }
      subtitle="O número corporativo do ponto é atribuído pelo cadastro oficial de pontos de monitoramento. O código do ponto é usado apenas para apresentação."
      maxWidth="780px"
      footer={
        confirmAbandon ? (
          <div className="flex items-center justify-between w-full gap-3">
            <span className="text-xs font-semibold text-gov-status-atencao-text">
              As informações inseridas não foram salvas. Deseja abandonar a tela?
            </span>
            <div className="flex gap-2">
              <BrButton variant="secondary" density="small" onClick={() => setConfirmAbandon(false)}>
                Não (continuar editando)
              </BrButton>
              <BrButton variant="primary" density="small" onClick={onClose}>
                Sim (abandonar)
              </BrButton>
            </div>
          </div>
        ) : (
          <>
            <BrButton variant="secondary" density="small" onClick={handleRequestClose}>
              Cancelar
            </BrButton>
            <BrButton variant="primary" density="small" onClick={handleSalvar} disabled={salvando}>
              {pontoEdicao
                ? 'Salvar alterações'
                : salvando
                  ? 'Registrando no cadastro corporativo…'
                  : situacaoCorporativa === 'indisponivel'
                    ? 'Tentar novamente'
                    : 'Salvar inclusão'}
            </BrButton>
          </>
        )
      }
    >
      <div className="space-y-4">
        <div className="flex border-b border-gov-border overflow-x-auto gap-1">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setActiveTab(tb.id)}
              className={`px-3 py-2 text-xs font-bold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === tb.id
                  ? 'border-cetesb text-cetesb-dark bg-cetesb-pastel/30'
                  : 'border-transparent text-gov-text-muted hover:text-gov-background-dark'
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {error && (
          <GovMessage severity="danger" title="Validação de campo" onClose={() => setError(null)}>
            {error}
          </GovMessage>
        )}

        {activeTab === 'infoaguas' && (
          <div className="space-y-4">
            <GovMessage severity="info" title="Dados corporativos do ponto">
              O cadastro oficial do ponto fica no sistema corporativo de monitoramento (InfoÁguas). A Balneabilidade guarda apenas o número corporativo e as informações próprias do ponto.
            </GovMessage>

            {!pontoEdicao && (
              <>
                <div
                  className={`flex flex-row items-start gap-3 p-3 border rounded-gov-sm text-xs ${
                    situacaoCorporativa === 'confirmado'
                      ? 'bg-[#e3f5e1] border-[#b9f5be] text-[#154c21]'
                      : situacaoCorporativa === 'indisponivel'
                        ? 'bg-[#fff5c2] border-[#ffe366] text-[#5c4809]'
                        : 'bg-gov-gray-2 border-gov-border text-gov-text'
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  <i
                    className={`fas ${
                      situacaoCorporativa === 'registrando'
                        ? 'fa-spinner fa-spin'
                        : situacaoCorporativa === 'confirmado'
                          ? 'fa-check-circle'
                          : situacaoCorporativa === 'indisponivel'
                            ? 'fa-plug'
                            : 'fa-info-circle'
                    } text-sm pt-0.5`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <strong>
                      {situacaoCorporativa === 'aguardando' && 'O número corporativo será atribuído ao salvar'}
                      {situacaoCorporativa === 'registrando' && 'Registrando o ponto no cadastro corporativo…'}
                      {situacaoCorporativa === 'confirmado' && `Ponto registrado com o número corporativo ${numeroCorporativo}`}
                      {situacaoCorporativa === 'indisponivel' && 'Cadastro corporativo temporariamente indisponível'}
                    </strong>
                    <span>
                      {situacaoCorporativa === 'aguardando' &&
                        'Preencha as abas e clique em "Salvar inclusão". O ponto só é criado na Balneabilidade depois da confirmação do cadastro corporativo.'}
                      {situacaoCorporativa === 'registrando' && 'Aguarde. Não feche esta janela.'}
                      {situacaoCorporativa === 'confirmado' && 'Complemento de Balneabilidade e vínculo inicial gravados juntos.'}
                      {situacaoCorporativa === 'indisponivel' &&
                        'Nenhum dado foi gravado e o ponto não foi considerado inexistente. Seus dados continuam nesta tela — tente novamente em instantes, sem risco de duplicar o ponto.'}
                    </span>
                  </div>
                </div>
                <label className="flex flex-row items-center gap-2 text-[11px] text-gov-text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simularIndisponibilidade}
                    onChange={(e) => setSimularIndisponibilidade(e.target.checked)}
                  />
                  Simular indisponibilidade do cadastro corporativo (demonstração)
                </label>
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BrInput
                label="Número corporativo do ponto"
                value={numeroCorporativo || 'Atribuído ao salvar'}
                disabled
              />
              <BrInput
                label="Código do ponto (gerado automaticamente)"
                value={codigoInteligentePreview}
                disabled
              />
            </div>

            <BrInput
              label="Descrição do ponto *"
              placeholder="Ex: Santos / Gonzaga"
              value={nomeReferencia}
              onChange={(e) => {
                setNomeReferencia(e.target.value);
                markDirty();
              }}
            />

            <BrInput
              label="Local de referência"
              placeholder="Ex: Em frente à Av. Ana Costa, canal 3"
              value={localReferencia}
              onChange={(e) => {
                setLocalReferencia(e.target.value);
                markDirty();
              }}
            />
          </div>
        )}

        {activeTab === 'balneabilidade' && (
          <div className="space-y-4">
            {pontoEdicao && (
              <GovMessage severity="warning" title="Campos que não podem ser alterados">
                Município, praia, número sequencial e distância ao extremo norte ficam bloqueados depois da inclusão do ponto.
              </GovMessage>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BrSelect
                label="Município *"
                value={municipio}
                disabled={Boolean(pontoEdicao)}
                onChange={(e) => {
                  setMunicipio(e.target.value);
                  setPraia('');
                  markDirty();
                }}
                options={[
                  { value: '', label: 'Selecione o município...' },
                  ...municipiosLitoraneos
                    .filter((m) => m.ativo)
                    .map((m) => ({ value: m.nome, label: `${m.nome} — ${m.ugrhiNome}` })),
                ]}
              />

              <BrSelect
                label="Praia *"
                value={praia}
                disabled={Boolean(pontoEdicao) || !municipio}
                onChange={(e) => {
                  setPraia(e.target.value);
                  markDirty();
                }}
                options={[
                  { value: '', label: 'Selecione a praia...' },
                  ...praiasDisponiveis.map((pr) => ({
                    value: pr.nome,
                    label: `${pr.nome} (${pr.sigla})`,
                  })),
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <BrInput
                label="Nº sequencial (por município e praia)"
                value={String(sequencialCalculado)}
                disabled
              />
              <BrInput
                label="Distância extremo norte (m) *"
                type="number"
                placeholder="Ex: 150"
                disabled={Boolean(pontoEdicao)}
                value={distanciaExtremoNorte}
                onChange={(e) => {
                  setDistanciaExtremoNorte(e.target.value);
                  markDirty();
                }}
              />
              <BrSelect
                label="Periodicidade de coleta *"
                value={periodicidade}
                onChange={(e) => {
                  setPeriodicidade(e.target.value as 'Semanal' | 'Mensal');
                  markDirty();
                }}
                options={[
                  { value: '', label: 'Selecione...' },
                  { value: 'Semanal', label: 'Semanal' },
                  { value: 'Mensal', label: 'Mensal' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BrSelect
                label="Situação do ponto"
                value={ativo ? 'Ativo' : 'Inativo'}
                disabled={!pontoEdicao}
                onChange={(e) => {
                  setAtivo(e.target.value === 'Ativo');
                  markDirty();
                }}
                options={[
                  { value: 'Ativo', label: 'Ativo' },
                  { value: 'Inativo', label: 'Inativo' },
                ]}
              />
              <BrInput
                label="Data de cadastramento *"
                placeholder="DD/MM/AAAA"
                value={dataCadastro}
                disabled={Boolean(pontoEdicao)}
                onChange={(e) => {
                  setDataCadastro(e.target.value);
                  markDirty();
                }}
              />
            </div>
          </div>
        )}

        {activeTab === 'coordenadas' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BrInput label="Datum oficial (fixo)" value="SIRGAS 2000" disabled />
              <BrSelect
                label="Tipo de coordenada *"
                value={tipoCoordenada}
                onChange={(e) => {
                  setTipoCoordenada(e.target.value as 'LAT_LONG' | 'UTM');
                  markDirty();
                }}
                options={[
                  { value: '', label: 'Selecione...' },
                  { value: 'LAT_LONG', label: 'LAT / LONG (Graus decimais)' },
                  { value: 'UTM', label: 'UTM (Metros)' },
                ]}
              />
            </div>

            {tipoCoordenada === 'LAT_LONG' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <BrInput
                  label="Latitude *"
                  placeholder="-23.9688"
                  value={lat}
                  onChange={(e) => {
                    setLat(e.target.value);
                    markDirty();
                  }}
                />
                <BrInput
                  label="Longitude *"
                  placeholder="-46.3332"
                  value={lng}
                  onChange={(e) => {
                    setLng(e.target.value);
                    markDirty();
                  }}
                />
              </div>
            )}

            {tipoCoordenada === 'UTM' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <BrSelect
                  label="Fuso UTM *"
                  value={fusoUtm}
                  onChange={(e) => {
                    setFusoUtm(e.target.value as '22' | '23');
                    markDirty();
                  }}
                  options={[
                    { value: '', label: 'Selecione (22 ou 23)...' },
                    { value: '22', label: 'Fuso 22' },
                    { value: '23', label: 'Fuso 23' },
                  ]}
                />
                <BrInput
                  label="UTM E *"
                  placeholder="364120"
                  value={utmX}
                  onChange={(e) => {
                    setUtmX(e.target.value);
                    markDirty();
                  }}
                />
                <BrInput
                  label="UTM N *"
                  placeholder="7348920"
                  value={utmY}
                  onChange={(e) => {
                    setUtmY(e.target.value);
                    markDirty();
                  }}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'grupos' && (
          <div className="space-y-4">
            {!pontoEdicao ? (
              <div className="space-y-3">
                <BrSelect
                  label="Grupo inicial do ponto *"
                  value={grupoInicial}
                  onChange={(e) => {
                    setGrupoInicial(e.target.value);
                    markDirty();
                  }}
                  options={[
                    { value: '', label: 'Selecione o grupo inicial...' },
                    ...gruposFuncionais.map((g) => ({ value: g.nome, label: g.nome })),
                  ]}
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <BrInput
                    label="Início da vigência do vínculo"
                    placeholder="DD/MM/AAAA"
                    value={inicioVigenciaGrupo}
                    onChange={(e) => {
                      setInicioVigenciaGrupo(e.target.value);
                      markDirty();
                    }}
                  />
                  <BrInput
                    label="Fim da vigência do vínculo"
                    placeholder="DD/MM/AAAA (opcional)"
                    value={fimVigenciaGrupo}
                    onChange={(e) => {
                      setFimVigenciaGrupo(e.target.value);
                      markDirty();
                    }}
                  />
                  <BrInput
                    label="Motivo do vínculo"
                    placeholder="Opcional (obrigatório em Impróprio)"
                    value={motivoGrupo}
                    onChange={(e) => {
                      setMotivoGrupo(e.target.value);
                      markDirty();
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-gov-text-muted">
                  Novos vínculos, alterações e encerramentos são feitos em <strong>Praias e Grupos</strong>. Não é permitido remover um grupo sem encerrar a vigência.
                </p>
                <div className="divide-y divide-gov-border border border-gov-border rounded-gov-sm">
                  {vinculosDoPonto.length > 0 ? (
                    vinculosDoPonto.map((v) => (
                      <div key={v.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-gov-background-dark">{v.grupoNome}</span>
                          <p className="text-gov-text-muted">
                            Início: {v.inicioVigencia} {v.fimVigencia ? `· Fim: ${v.fimVigencia}` : ''}
                          </p>
                        </div>
                        <BrTag variant={v.situacao === 'VIGENTE' ? 'success' : 'neutral'} density="small">
                          {v.situacao === 'VIGENTE' ? 'Vigente' : 'Encerrado'}
                        </BrTag>
                      </div>
                    ))
                  ) : (
                    <p className="p-3 text-xs text-gov-text-muted">Nenhum vínculo registrado.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'historico' && (
          <div className="space-y-4 text-xs">
            <div className="space-y-2">
              <p className="font-bold text-gov-background-dark">
                Histórico de Alterações Cadastrais
              </p>
              {pontoEdicao?.historicoCadastral && pontoEdicao.historicoCadastral.length > 0 ? (
                <div className="divide-y divide-gov-border border border-gov-border rounded-gov-sm">
                  {pontoEdicao.historicoCadastral.map((snap) => (
                    <div key={snap.versaoCadastral} className="p-3">
                      <p className="font-semibold text-gov-background-dark">
                        Versão {snap.versaoCadastral} do cadastro · {snap.nomeReferencia} ({snap.periodicidade})
                      </p>
                      <p className="text-gov-text-muted">
                        {snap.dataRegistro} · Situação: {snap.ativo ? 'Ativo' : 'Inativo'} {snap.motivo ? `· ${snap.motivo}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gov-text-muted">
                  Nenhum snapshot cadastral anterior registrado (o histórico é gravado automaticamente ao alterar o ponto).
                </p>
              )}
            </div>

            <div className="space-y-2">
              <p className="font-bold text-gov-background-dark">Histórico de situação (ativo / inativo)</p>
              {historicoSituacao.length > 0 ? (
                <div className="divide-y divide-gov-border border border-gov-border rounded-gov-sm">
                  {historicoSituacao.map((h) => (
                    <div key={h.id} className="p-3">
                      <p className="font-semibold text-gov-background-dark">
                        {h.valorAnterior} → {h.valorNovo}
                      </p>
                      <p className="text-gov-text-muted">
                        {h.dataHora} · {h.usuario}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gov-text-muted">
                  Nenhuma mudança de situação (Ativo/Inativo) registrada até o momento.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </BrModal>
  );
};
