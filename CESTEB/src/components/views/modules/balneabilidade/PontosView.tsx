import React, { useState, useMemo } from 'react';
import { BrButton } from '../../../common/dsgov';
import { useBalneabilidade } from '../../../../context/BalneabilidadeContext';
import { ModalNovoPonto } from './modals/ModalNovoPonto';
import CoastalMap, { type MapBeachPoint } from '../../../map/CoastalMap';
import type { PontoBalneabilidade } from '../../../../types/balneabilidade';

export const PontosView: React.FC = () => {
  const { pontos, reprocessarEnvioPontoAutoLab } = useBalneabilidade();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'propria' | 'impropria'>('all');
  const [selectedPontoCodigo, setSelectedPontoCodigo] = useState<string>('ST-001');
  const [mapLayer, setMapLayer] = useState<'balneabilidade' | 'rede'>('balneabilidade');
  const [showLegend, setShowLegend] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPonto, setEditingPonto] = useState<PontoBalneabilidade | null>(null);
  const [mobileViewMode, setMobileViewMode] = useState<'lista' | 'mapa' | 'ambos'>('ambos');

  // Contadores para os filtros
  const countPropria = pontos.filter((p) => p.classificacaoAtual === 'PROPRIA').length;
  const countImpropria = pontos.filter((p) => p.classificacaoAtual === 'IMPROPRIA').length;

  // Filtragem de pontos
  const filteredPontos = useMemo(() => {
    return pontos.filter((p) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        p.codigo.toLowerCase().includes(term) ||
        p.numeroCorporativoInfoAguas.toLowerCase().includes(term) ||
        p.nomeReferencia.toLowerCase().includes(term) ||
        p.municipio.toLowerCase().includes(term) ||
        p.praia.toLowerCase().includes(term);

      if (!matchesSearch) return false;

      if (statusFilter === 'propria') return p.classificacaoAtual === 'PROPRIA';
      if (statusFilter === 'impropria') return p.classificacaoAtual === 'IMPROPRIA';
      return true;
    });
  }, [pontos, searchTerm, statusFilter]);

  // Ponto selecionado para o painel de detalhes
  const selectedPonto =
    pontos.find((p) => p.codigo === selectedPontoCodigo) ||
    filteredPontos[0] ||
    pontos[0];

  // Mapeamento sincronizado com os pontos filtrados (EST-008)
  const mapPoints: MapBeachPoint[] = useMemo(() => {
    return filteredPontos.map((p) => {
      const isImpropria = p.classificacaoAtual === 'IMPROPRIA';
      return {
        id: p.codigo,
        code: p.codigo,
        name: p.nomeReferencia,
        municipality: p.municipio,
        latitude: p.coordenadas.latitude,
        longitude: p.coordenadas.longitude,
        flagColor: isImpropria ? 'vermelha' : 'verde',
        status: isImpropria ? 'impropria' : p.classificacaoAtual === 'PROPRIA' ? 'propria' : 'indeterminada',
        result: p.classificacaoAtual === 'INDETERMINADA' ? 'Sem classificação' : (p.ultimoIndicador || 'Aguardando coleta'),
      };
    });
  }, [filteredPontos]);

  const handleOpenNew = () => {
    setEditingPonto(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (ponto: PontoBalneabilidade) => {
    setEditingPonto(ponto);
    setIsModalOpen(true);
  };

  /* ─── Controles sobre o mapa (ArcGIS, Camadas e Expandir) ─── */
  const mapControls = (
    <div className="absolute top-3 left-3 right-3 z-[1000] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pointer-events-none">
      <div className="flex items-center gap-1.5 sm:gap-2 bg-white/95 backdrop-blur-md px-3 py-1.5 shadow-gov-sm border border-gov-border text-xs pointer-events-auto">
        <i className="fas fa-satellite text-cetesb" />
        <span className="font-bold text-gov-text">ArcGIS Server</span>
        <span className="hidden sm:inline text-gov-gray-30">|</span>
        <span className="hidden sm:inline text-gov-text-muted">Datum: SIRGAS 2000</span>
      </div>

      <div className="flex items-center gap-2 pointer-events-auto">
        {/* Alternador de Camada */}
        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-md p-1 shadow-gov-sm border border-gov-border text-xs">
          <button
            type="button"
            onClick={() => setMapLayer('balneabilidade')}
            className={`px-2.5 py-1 rounded font-bold transition-all ${mapLayer === 'balneabilidade'
                ? 'bg-cetesb text-white shadow-xs'
                : 'text-gov-text hover:bg-gov-gray-10'
              }`}
          >
            <i className="fas fa-flag text-[10px] mr-1" />
            Balneabilidade
          </button>
          <button
            type="button"
            onClick={() => setMapLayer('rede')}
            className={`px-2.5 py-1 rounded font-bold transition-all ${mapLayer === 'rede'
                ? 'bg-cetesb text-white shadow-xs'
                : 'text-gov-text hover:bg-gov-gray-10'
              }`}
          >
            <i className="fas fa-project-diagram text-[10px] mr-1" />
            Rede Costeira
          </button>
        </div>

        {/* Botão Expandir/Recolher */}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="bg-white/95 backdrop-blur-md p-2 shadow-gov-sm border border-gov-border text-gov-text hover:bg-gov-gray-10 transition-all"
          title={isExpanded ? 'Reduzir mapa' : 'Expandir mapa'}
        >
          <i className={`fas ${isExpanded ? 'fa-compress-arrows-alt' : 'fa-expand-arrows-alt'} text-xs`} />
        </button>
      </div>
    </div>
  );

  /* ─── Legenda Flutuante Cartográfica ─── */
  const legendOverlay = showLegend && mapLayer === 'balneabilidade' && (
    <div className="absolute bottom-4 left-14 z-[1000] pointer-events-auto">
      <div className="bg-white/95 backdrop-blur-md px-3 py-1.5 shadow-gov-sm border border-gov-border flex items-center gap-3 text-[11px]">
        <span className="flex items-center gap-1.5 font-semibold text-[#154c21]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#168821]" />
          Própria
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-[#8b0a03]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#e52207]" />
          Imprópria
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-gov-text-muted">
          <span className="w-2.5 h-2.5 rounded-full bg-gov-gray-40" />
          Sem classificação
        </span>
        <button
          type="button"
          onClick={() => setShowLegend(false)}
          className="ml-1 text-gov-gray-40 hover:text-gov-text transition-colors"
          title="Ocultar legenda"
        >
          <i className="fas fa-times text-[10px]" />
        </button>
      </div>
    </div>
  );

  const legendToggle = !showLegend && mapLayer === 'balneabilidade' && (
    <div className="absolute bottom-4 left-14 z-[1000] pointer-events-auto">
      <button
        type="button"
        onClick={() => setShowLegend(true)}
        className="bg-white/95 backdrop-blur-md px-2.5 py-1.5 shadow-gov-sm border border-gov-border text-[11px] font-bold text-gov-text hover:bg-gov-gray-10 transition-all"
        title="Mostrar legenda"
      >
        <i className="fas fa-map-signs text-xs mr-1" />
        Legenda
      </button>
    </div>
  );

  /* ─── Painel de Busca e Filtros da Coluna Esquerda ─── */
  const searchFilterPanel = (
    <div className="bg-white p-4 border border-gov-border shadow-gov-sm space-y-3">
      <div className="relative">
        <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gov-text-muted text-xs" />
        <input
          type="text"
          placeholder="Buscar município, praia ou código..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-8 pr-3 py-2 bg-white border border-gov-border text-xs text-gov-text focus:outline-none focus:border-cetesb focus:ring-1 focus:ring-cetesb"
        />
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-2.5 py-1 text-xs font-bold rounded transition-all ${statusFilter === 'all'
              ? 'bg-cetesb text-white shadow-xs'
              : 'bg-[#f0f0f0] text-[#333333] hover:bg-[#e6e6e6]'
            }`}
        >
          Todos ({pontos.length})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('propria')}
          className={`px-2.5 py-1 text-xs font-bold rounded transition-all border ${statusFilter === 'propria'
              ? 'bg-[#168821] text-white border-[#168821] shadow-xs'
              : 'bg-[#e3f5e1] text-[#154c21] border-[#168821]/40 hover:bg-[#b9f5be]'
            }`}
        >
          ✓ Própria ({countPropria})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('impropria')}
          className={`px-2.5 py-1 text-xs font-bold rounded transition-all border ${statusFilter === 'impropria'
              ? 'bg-[#e52207] text-white border-[#e52207] shadow-xs'
              : 'bg-[#fde0db] text-[#8b0a03] border-[#e52207]/40 hover:bg-[#fbaaa0]'
            }`}
        >
          ✕ Imprópria ({countImpropria})
        </button>
      </div>

      <p className="text-[11px] text-gov-text-muted">
        Exibindo {filteredPontos.length} estações com sinalização ativa na costa
      </p>
    </div>
  );

  /* ─── Rótulo de classificação em 3 estados (ponto novo não é "Imprópria") ─── */
  const classifLabel = (c: PontoBalneabilidade['classificacaoAtual']) =>
    c === 'PROPRIA' ? 'Própria' : c === 'IMPROPRIA' ? 'Imprópria' : 'Sem classificação';
  const classifPill = (c: PontoBalneabilidade['classificacaoAtual']) =>
    c === 'PROPRIA'
      ? 'bg-[#e3f5e1] text-[#154c21] border border-[#b9f5be]'
      : c === 'IMPROPRIA'
        ? 'bg-[#faece9] text-[#8b0a03] border border-[#fbaaa0]'
        : 'bg-gov-gray-10 text-gov-text-muted border border-gov-border';

  /* ─── Card de Ponto da Lista ─── */
  const renderPointCard = (ponto: PontoBalneabilidade) => {
    const isSelected = ponto.codigo === selectedPontoCodigo;

    return (
      <div
        key={ponto.codigo}
        onClick={() => setSelectedPontoCodigo(ponto.codigo)}
        className={`p-3.5 border transition-all cursor-pointer text-left ${isSelected
            ? 'bg-cetesb-bg/50 border-cetesb shadow-gov-sm ring-1 ring-cetesb'
            : 'bg-white border-gov-border hover:border-cetesb/60 hover:bg-gov-gray-2'
          }`}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-gov-background-dark truncate">
            {ponto.municipio} · Praia {ponto.praia}
          </h3>
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full flex-shrink-0 ${classifPill(ponto.classificacaoAtual)}`}>
            {classifLabel(ponto.classificacaoAtual)}
          </span>
        </div>

        <p className="text-xs text-gov-text-muted mt-1 font-medium">
          {ponto.codigo} · Balneabilidade
        </p>

        <div className="mt-2 pt-2 border-t border-gov-border/60 flex items-center justify-between text-xs">
          <span className="text-gov-text-muted">
            Enterococos:{' '}
            <strong className="font-mono text-gov-background-dark">
              {ponto.ultimoIndicador || 'Sem resultado'}
            </strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedPontoCodigo(ponto.codigo);
                setMobileViewMode('mapa');
              }}
              className="text-cetesb hover:text-cetesb-dark font-bold text-xs flex items-center gap-1 lg:hidden"
              title="Centralizar no mapa"
            >
              <i className="fas fa-map-marker-alt text-[10px]" />
              Ver no mapa
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenEdit(ponto);
              }}
              className="text-cetesb hover:text-cetesb-dark font-bold text-xs"
            >
              Editar
            </button>
          </div>
        </div>
      </div>
    );
  };

  /* ─── Painel Detalhado Inferior do Ponto Selecionado (3 Cards) ─── */
  const detailPanel = (
    <div className="bg-white border border-gov-border shadow-gov-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gov-border pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold bg-cetesb-pastel text-cetesb-dark px-2.5 py-0.5 border border-cetesb-border">
              {selectedPonto.codigo}
            </span>
            <span className="font-mono text-xs font-bold bg-gov-gray-5 text-gov-background-dark px-2.5 py-0.5 border border-gov-border">
              Nº corporativo: {selectedPonto.numeroCorporativoInfoAguas}
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                selectedPonto.classificacaoAtual === 'PROPRIA'
                  ? 'bg-[#e3f5e1] text-[#154c21]'
                  : selectedPonto.classificacaoAtual === 'IMPROPRIA'
                    ? 'bg-[#faece9] text-[#8b0a03]'
                    : 'bg-gov-gray-10 text-gov-text-muted'
              }`}
            >
              {selectedPonto.classificacaoAtual === 'PROPRIA'
                ? 'Própria (Verde)'
                : selectedPonto.classificacaoAtual === 'IMPROPRIA'
                  ? 'Imprópria (Vermelha)'
                  : 'Sem classificação'}
            </span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${selectedPonto.ativo ? 'bg-[#e3f5e1] text-[#154c21]' : 'bg-gov-gray-10 text-gov-text-muted'}`}>
              {selectedPonto.ativo ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          <h3 className="font-heading font-bold text-lg text-gov-background-dark mt-1">
            {selectedPonto.municipio} — Praia {selectedPonto.praia} ({selectedPonto.nomeReferencia})
          </h3>
          <p className="text-xs text-gov-text-muted mt-0.5">
            {selectedPonto.localReferenciaColeta} · Cadastro: {selectedPonto.dataCadastro}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <BrButton
            variant="secondary"
            density="small"
            icon="fas fa-edit"
            onClick={() => handleOpenEdit(selectedPonto)}
          >
            Editar cadastro
          </BrButton>
          <BrButton
            variant="primary"
            density="small"
            icon="fas fa-sync"
            onClick={() => reprocessarEnvioPontoAutoLab(selectedPonto.codigo)}
          >
            Enviar ponto ao AutoLab
          </BrButton>
        </div>
      </div>

      {/* Grid com 3 Cards de Atributos Oficiais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Identificação específica */}
        <div className="bg-gov-gray-2 border border-gov-border/80 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-cetesb-dark text-xs font-bold uppercase tracking-wider">
            <i className="fas fa-id-card text-cetesb" />
            <span>Identificação Cadastral</span>
          </div>
          <div className="text-xs space-y-1.5 text-gov-text">
            <p><strong>Nº corporativo:</strong> {selectedPonto.numeroCorporativoInfoAguas}</p>
            <p><strong>Bacia (UGRHI) / Município:</strong> {selectedPonto.ugrhi.replace(/^UGRHI-\d+\s*/, '').replace(/[()]/g, '') || selectedPonto.ugrhi} / {selectedPonto.municipio}</p>
            <p><strong>Praia / Distância:</strong> {selectedPonto.praia} ({selectedPonto.distanciaExtremoNorte}m)</p>
            <p><strong>Periodicidade:</strong> {selectedPonto.periodicidade}</p>
          </div>
        </div>

        {/* Card 2: Coordenadas */}
        <div className="bg-gov-gray-2 border border-gov-border/80 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-cetesb-dark text-xs font-bold uppercase tracking-wider">
            <i className="fas fa-crosshairs text-cetesb" />
            <span>Coordenadas ({selectedPonto.datum})</span>
          </div>
          <div className="text-xs space-y-1.5 text-gov-text font-mono">
            <p><strong>Tipo:</strong> {selectedPonto.tipoCoordenada === 'UTM' ? 'UTM (metros)' : 'Latitude / Longitude'}</p>
            <p><strong>Lat/Long:</strong> {selectedPonto.coordenadas.latitude.toFixed(4)}°, {selectedPonto.coordenadas.longitude.toFixed(4)}°</p>
            <p><strong>UTM E / N:</strong> {selectedPonto.coordenadas.utmX || '-'} / {selectedPonto.coordenadas.utmY || '-'}</p>
            <p><strong>Fuso UTM:</strong> {selectedPonto.fusoUtm ? `Fuso ${selectedPonto.fusoUtm}` : 'N/A'}</p>
          </div>
        </div>

        {/* Card 3: Balneabilidade */}
        <div className="bg-gov-gray-2 border border-gov-border/80 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-cetesb-dark text-xs font-bold uppercase tracking-wider">
            <i className="fas fa-water text-cetesb" />
            <span>Balneabilidade e Grupos</span>
          </div>
          <div className="text-xs space-y-1.5 text-gov-text">
            <p>
              <strong>Classificação:</strong>{' '}
              <span
                className={`font-bold ${selectedPonto.classificacaoAtual === 'PROPRIA'
                    ? 'text-[#168821]'
                    : selectedPonto.classificacaoAtual === 'IMPROPRIA'
                      ? 'text-[#e52207]'
                      : 'text-gov-text-muted'
                  }`}
              >
                {classifLabel(selectedPonto.classificacaoAtual)}
              </span>
            </p>
            <p><strong>Grupos de ponto:</strong> {selectedPonto.grupos.join(', ')}</p>
            <p>
              <strong>Sinalização recomendada:</strong>{' '}
              {selectedPonto.classificacaoAtual === 'PROPRIA'
                ? 'Verde'
                : selectedPonto.classificacaoAtual === 'IMPROPRIA'
                  ? 'Vermelha'
                  : 'Aguardando o primeiro boletim'}
            </p>
            <p><strong>Periodicidade:</strong> {selectedPonto.periodicidade}</p>
          </div>
        </div>
      </div>

      {/* Resultado da disponibilização do ponto ao AutoLab */}
      <div className="flex flex-row flex-wrap items-center justify-between gap-3 p-3.5 bg-gov-gray-2 border border-gov-border/80 text-xs">
        <div className="flex flex-row items-center gap-2">
          <i
            className={`fas ${
              selectedPonto.ultimoEnvioAutoLab?.situacao === 'SUCESSO'
                ? 'fa-check-circle text-[#168821]'
                : selectedPonto.ultimoEnvioAutoLab?.situacao === 'FALHA'
                  ? 'fa-exclamation-circle text-[#e52207]'
                  : 'fa-clock text-gov-text-muted'
            }`}
            aria-hidden="true"
          />
          <div className="flex flex-col gap-0.5">
            <strong className="text-gov-background-dark">Envio do ponto ao AutoLab</strong>
            <span className="text-gov-text-muted">
              {selectedPonto.ultimoEnvioAutoLab
                ? `${selectedPonto.ultimoEnvioAutoLab.situacao === 'SUCESSO' ? 'Enviado com sucesso' : selectedPonto.ultimoEnvioAutoLab.situacao === 'FALHA' ? 'Falha no envio — tente novamente' : 'Aguardando envio'} · ${selectedPonto.ultimoEnvioAutoLab.dataHora}`
                : 'Este ponto ainda não foi enviado ao AutoLab.'}
            </span>
          </div>
        </div>
        {selectedPonto.ultimoEnvioAutoLab?.detalhe && (
          <span className="text-gov-text-muted">{selectedPonto.ultimoEnvioAutoLab.detalhe}</span>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
            REDE DE AMOSTRAGEM · CADASTRO GEOESPACIAL
          </span>
          <h1 className="text-2xl lg:text-3xl font-heading font-semibold text-gov-background-dark tracking-tight mt-0.5">
            Pontos e Mapas de Balneabilidade
          </h1>
          <p className="text-sm text-gov-text-muted mt-1 leading-relaxed">
            Visualização geoespacial com base de satélite ArcGIS, demarcação costeira e gestão cadastral das estações.
          </p>
        </div>

        <BrButton variant="primary" icon="fas fa-plus" onClick={handleOpenNew}>
          Novo / complementar ponto
        </BrButton>
      </div>

      {/* ─── Modo Expandido (Full Map) ─── */}
      {isExpanded ? (
        <div className="relative isolate z-0">
          <div
            className="bg-gov-background-dark border border-gov-border shadow-gov-sm relative overflow-hidden isolate z-0 map-container-isolated"
            style={{ height: 'calc(100vh - 200px)', minHeight: 600 }}
          >
            {mapControls}
            <div className="w-full h-full">
              <CoastalMap
                points={mapPoints}
                selectedPointId={selectedPonto.codigo}
                onSelectPoint={(id) => setSelectedPontoCodigo(id)}
                mapLayer={mapLayer}
                isExpanded={true}
              />
            </div>
            {legendOverlay}
            {legendToggle}
          </div>

          {/* Painel lateral flutuante no modo expandido */}
          <div className="absolute top-16 left-4 bottom-16 w-[320px] z-[1000] flex flex-col gap-3 pointer-events-none">
            <div className="pointer-events-auto">{searchFilterPanel}</div>
            <div className="pointer-events-auto flex-1 overflow-y-auto space-y-2 pr-2 pb-6 overscroll-contain max-h-[calc(100vh-320px)]">
              {filteredPontos.map((p) => renderPointCard(p))}
              {filteredPontos.length === 0 && (
                <div className="p-6 text-center bg-white border border-gov-border text-gov-text-muted text-sm">
                  Nenhum ponto encontrado.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ─── Modo Normal (Layout Responsivo e Otimizado) ─── */
        <div className="space-y-4">
          {/* Seletor de visualização no Mobile/Tablet (< lg) */}
          <div className="flex lg:hidden items-center border border-gov-border bg-white shadow-gov-sm">
            <button
              type="button"
              onClick={() => setMobileViewMode('lista')}
              className={`flex-1 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                mobileViewMode === 'lista'
                  ? 'bg-cetesb text-white shadow-xs'
                  : 'text-gov-text hover:bg-gov-gray-2'
              }`}
            >
              <i className="fas fa-list-ul text-xs" />
              <span>Lista ({filteredPontos.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileViewMode('mapa')}
              className={`flex-1 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border-l border-gov-border ${
                mobileViewMode === 'mapa'
                  ? 'bg-cetesb text-white shadow-xs'
                  : 'text-gov-text hover:bg-gov-gray-2'
              }`}
            >
              <i className="fas fa-map-marked-alt text-xs" />
              <span>Mapa Satélite</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileViewMode('ambos')}
              className={`flex-1 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border-l border-gov-border ${
                mobileViewMode === 'ambos'
                  ? 'bg-cetesb text-white shadow-xs'
                  : 'text-gov-text hover:bg-gov-gray-2'
              }`}
            >
              <i className="fas fa-columns text-xs" />
              <span>Ambos</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Coluna Esquerda: Filtros e Lista de Pontos */}
            <div
              className={`lg:col-span-5 space-y-3 ${
                mobileViewMode === 'mapa' ? 'hidden lg:block' : 'block'
              }`}
            >
              {searchFilterPanel}

              {/* Contêiner da Lista com scroll suave, espaçamento lateral e padding inferior para não cortar cards */}
              <div
                className={`space-y-2.5 overflow-y-auto pr-2 pb-8 overscroll-contain transition-all ${
                  mobileViewMode === 'lista'
                    ? 'max-h-[calc(100vh-260px)] min-h-[460px]'
                    : 'max-h-[640px] lg:max-h-[calc(100vh-240px)] xl:max-h-[820px]'
                }`}
              >
                {filteredPontos.map((p) => renderPointCard(p))}
                {filteredPontos.length === 0 && (
                  <div className="p-8 text-center bg-white border border-gov-border text-gov-text-muted text-sm">
                    <i className="fas fa-map-marker-alt text-2xl text-gov-gray-30 mb-2 block" />
                    Nenhum ponto encontrado para os critérios selecionados.
                  </div>
                )}
              </div>
            </div>

            {/* Coluna Direita: Mapa Satélite ArcGIS + Detalhes */}
            <div
              className={`lg:col-span-7 space-y-4 isolate z-0 ${
                mobileViewMode === 'lista' ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* Notificação/Atalho de ponto no Mobile quando visualizando mapa */}
              {mobileViewMode === 'mapa' && (
                <div className="flex lg:hidden items-center justify-between p-2.5 bg-white border border-gov-border text-xs shadow-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-cetesb" />
                    <span className="text-gov-text truncate">
                      Ponto selecionado: <strong>{selectedPonto.codigo}</strong> ({selectedPonto.praia})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileViewMode('lista')}
                    className="text-cetesb hover:text-cetesb-dark font-bold underline flex-shrink-0 ml-2"
                  >
                    Trocar ponto
                  </button>
                </div>
              )}

              {/* Container do Mapa Satélite Oficial */}
              <div
                className="bg-gov-background-dark border border-gov-border shadow-gov-sm relative overflow-hidden isolate z-0 map-container-isolated"
                style={{ height: 540 }}
              >
                {mapControls}
                <div className="w-full h-full">
                  <CoastalMap
                    points={mapPoints}
                    selectedPointId={selectedPonto.codigo}
                    onSelectPoint={(id) => setSelectedPontoCodigo(id)}
                    mapLayer={mapLayer}
                    isExpanded={false}
                  />
                </div>
                {legendOverlay}
                {legendToggle}
              </div>

              {/* Painel com os 3 Cards de Atributos Específicos */}
              {detailPanel}
            </div>
          </div>
        </div>
      )}

      {/* Modal Novo / Editar Ponto */}
      <ModalNovoPonto
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        pontoEdicao={editingPonto}
      />
    </div>
  );
};

export default PontosView;
