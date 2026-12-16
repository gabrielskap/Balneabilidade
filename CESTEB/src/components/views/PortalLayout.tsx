import { useState, useMemo, type ReactNode } from "react";
import { BrButton, BrInput, BrSelect, BrTag } from "../common/dsgov";
import StatusTag from "../common/StatusTag";
import GovMessage from "../common/GovMessage";
import CoastalMap, { type MapBeachPoint } from "../map/CoastalMap";
import type { Boletim, ClassificacaoBalneabilidade, PontoBalneabilidade } from "../../types/balneabilidade";

const TIPO_BOLETIM_LABEL: Record<string, string> = {
  SEMANAL: "Boletim semanal",
  EMERGENCIAL: "Boletim emergencial",
  MUNICIPIO_CONVENIADO: "Boletim de município conveniado",
  INTENSIFICADO: "Boletim intensificado",
};

/** Legenda única usada no mapa e na lista. */
const LEGENDA = [
  { chave: "PROPRIA", label: "Própria", dot: "bg-gov-status-propria" },
  { chave: "IMPROPRIA", label: "Imprópria", dot: "bg-gov-status-impropria" },
  { chave: "INDETERMINADA", label: "Sem classificação publicada", dot: "bg-gov-gray-60" },
] as const;

type PublicPointView = Pick<PontoBalneabilidade, 'codigo' | 'praia' | 'municipio' | 'classificacaoAtual' | 'ultimoIndicador' | 'localReferenciaColeta'> & {
  coordenadas: Pick<PontoBalneabilidade['coordenadas'], 'latitude' | 'longitude'>
}
type PublicBulletinView = Pick<Boletim, 'codigo' | 'periodo' | 'tipo' | 'revisaoNumero' | 'dataPublicacao'>

export default function PortalLayout({ pontosPublicos, ultimoPublicado, municipiosLitoraneos, openBulletin, referenceMap = false, children }: {
  pontosPublicos: PublicPointView[]
  ultimoPublicado: PublicBulletinView | null
  municipiosLitoraneos: { nome: string; ativo: boolean }[]
  openBulletin: () => void
  referenceMap?: boolean
  children: ReactNode
}) {

  // Sem boletim publicado não há classificação oficial a divulgar
  const classifPublica = (c: ClassificacaoBalneabilidade): ClassificacaoBalneabilidade =>
    ultimoPublicado ? c : "INDETERMINADA";

  const [filtroMunicipio, setFiltroMunicipio] = useState<string>("TODOS");
  const [buscaTexto, setBuscaTexto] = useState<string>("");
  const [selectedPointId, setSelectedPointId] = useState<string | null>(pontosPublicos[0]?.codigo || null);
  const filtrosAtivos = filtroMunicipio !== "TODOS" || buscaTexto.trim() !== "";

  const pontosFiltrados = useMemo(() => {
    const termo = buscaTexto.trim().toLowerCase();
    return pontosPublicos.filter((p) => {
      const matchMun = filtroMunicipio === "TODOS" || p.municipio === filtroMunicipio;
      const matchText =
        !termo ||
        p.praia.toLowerCase().includes(termo) ||
        p.municipio.toLowerCase().includes(termo) ||
        p.codigo.toLowerCase().includes(termo);
      return matchMun && matchText;
    });
  }, [pontosPublicos, filtroMunicipio, buscaTexto]);

  const mapPoints: MapBeachPoint[] = useMemo(() => {
    return pontosFiltrados.map((p) => {
      const c = ultimoPublicado ? p.classificacaoAtual : "INDETERMINADA";
      return {
        id: p.codigo,
        code: p.codigo,
        name: p.praia,
        municipality: p.municipio,
        latitude: p.coordenadas.latitude,
        longitude: p.coordenadas.longitude,
        flagColor: c === "IMPROPRIA" ? "vermelha" : c === "PROPRIA" ? "verde" : "cinza",
        status: c === "IMPROPRIA" ? "impropria" : c === "PROPRIA" ? "propria" : "indeterminada",
        result: c === "INDETERMINADA" ? "Sem classificação publicada" : p.ultimoIndicador || "Conforme boletim publicado",
        resultLabel: referenceMap ? undefined : "Classificação publicada",
      };
    });
  }, [pontosFiltrados, ultimoPublicado, referenceMap]);

  const contagem = useMemo(() => {
    const classes = pontosPublicos.map((p) => (ultimoPublicado ? p.classificacaoAtual : "INDETERMINADA"));
    return {
      total: classes.length,
      proprias: classes.filter((c) => c === "PROPRIA").length,
      improprias: classes.filter((c) => c === "IMPROPRIA").length,
      semClass: classes.filter((c) => c === "INDETERMINADA").length,
    };
  }, [pontosPublicos, ultimoPublicado]);

  const limparFiltros = () => {
    setBuscaTexto("");
    setFiltroMunicipio("TODOS");
  };

  const kpis = [
    {
      titulo: "Próprias",
      valor: contagem.proprias,
      apoio: "Bandeira verde · banho liberado",
      icone: "fas fa-check-circle text-gov-status-propria",
      corValor: "text-gov-status-propria-text",
    },
    {
      titulo: "Impróprias",
      valor: contagem.improprias,
      apoio: "Bandeira vermelha · banho não recomendado",
      icone: "fas fa-times-circle text-gov-status-impropria",
      corValor: "text-gov-status-impropria-text",
    },
    {
      titulo: "Sem classificação",
      valor: contagem.semClass,
      apoio: "Sem classificação para o período",
      icone: "fas fa-minus-circle text-gov-gray-60",
      corValor: "text-gov-background-dark",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Apresentação, boletim vigente e resumo das classificações */}
      <section aria-labelledby="portal-titulo" className="bg-gov-pure-0 border border-gov-border shadow-gov-sm">
        <div className="grid grid-cols-1 xl:grid-cols-12">
          <div className="xl:col-span-7 2xl:col-span-8 p-6 lg:p-8 flex flex-col justify-center gap-2">
            <span className="text-gov-xs font-bold uppercase tracking-wider text-cetesb-darker">
              Consulta pública · Litoral paulista
            </span>
            <h1 id="portal-titulo" className="text-gov-2xl lg:text-gov-3xl font-heading font-bold text-gov-background-dark">
              Qualidade das praias para banho
            </h1>
            <p className="text-gov-base text-gov-text max-w-3xl">
              Consulte a classificação das praias no mapa e baixe os boletins publicados.
            </p>
          </div>

          <div className="xl:col-span-5 2xl:col-span-4 p-6 lg:p-8 bg-gov-gray-5 border-t xl:border-t-0 xl:border-l border-gov-border flex flex-col justify-center gap-3">
            {ultimoPublicado ? (
              <>
                <div className="flex flex-row flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-gov-xs font-bold uppercase tracking-wider text-gov-gray-70">Boletim vigente</span>
                    <div className="flex flex-row flex-wrap items-center gap-2">
                      <span className="font-heading font-bold text-gov-xl text-gov-background-dark">{ultimoPublicado.codigo}</span>
                      <BrTag variant="success" density="small">Versão {ultimoPublicado.revisaoNumero}</BrTag>
                    </div>
                  </div>
                  <BrButton variant="primary" density="small" icon="fas fa-file-pdf"
                    onClick={openBulletin}>
                    Baixar PDF
                  </BrButton>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-gov-sm">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-gov-gray-70">Tipo</dt>
                    <dd className="font-semibold text-gov-background-dark">{TIPO_BOLETIM_LABEL[ultimoPublicado.tipo] || "Boletim"}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-gov-gray-70">Período</dt>
                    <dd className="font-semibold text-gov-background-dark">{ultimoPublicado.periodo}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-gov-gray-70">Publicado em</dt>
                    <dd className="font-semibold text-gov-background-dark">{ultimoPublicado.dataPublicacao || "—"}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <GovMessage severity="info" title="Nenhum boletim publicado">
                Ainda não há boletim oficial publicado. As classificações aparecerão aqui após a primeira publicação.
              </GovMessage>
            )}
          </div>
        </div>

        <ul
          aria-label={`Resumo das classificações (${contagem.total} pontos)`}
          className="grid grid-cols-1 sm:grid-cols-3 border-t border-gov-border divide-y sm:divide-y-0 sm:divide-x divide-gov-border"
        >
          {kpis.map((k) => (
            <li key={k.titulo} className="px-6 lg:px-8 py-4 flex flex-row items-center gap-4">
              <i className={`${k.icone} text-2xl flex-shrink-0`} aria-hidden="true" />
              <span className={`text-gov-3xl font-heading font-bold leading-none ${k.corValor}`}>{k.valor}</span>
              <div className="flex flex-col min-w-0">
                <span className="text-gov-sm font-bold text-gov-background-dark">
                  {k.titulo} <span className="font-normal text-gov-gray-70">de {contagem.total}</span>
                </span>
                <span className="text-gov-xs text-gov-gray-70">{k.apoio}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6">
        {/* Consulta: filtros, mapa e lista */}
        <section id="consulta" tabIndex={-1} aria-labelledby="consulta-titulo" className="min-w-0 focus:outline-none 2xl:col-span-8 bg-gov-pure-0 border border-gov-border shadow-gov-sm">
          <div className="px-6 lg:px-8 py-5 border-b border-gov-border flex flex-col lg:flex-row lg:items-end gap-4">
            <div className="flex flex-col gap-1 lg:w-72 flex-shrink-0">
              <h2 id="consulta-titulo" className="text-gov-xl font-heading font-bold text-gov-background-dark">
                Consulte a sua praia
              </h2>
              <p className="text-gov-sm text-gov-text">Busque e selecione para localizar no mapa.</p>
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div className="md:col-span-2">
                <BrInput
                  label="Buscar praia, ponto ou município"
                  placeholder="Ex.: Gonzaga, Ubatuba, ST-001"
                  value={buscaTexto}
                  onChange={(e) => setBuscaTexto(e.target.value)}
                />
              </div>
              <BrSelect
                label="Município litorâneo"
                value={filtroMunicipio}
                onChange={(e) => setFiltroMunicipio(e.target.value)}
                options={[
                  { value: "TODOS", label: "Todos os municípios" },
                  ...municipiosLitoraneos.filter((m) => m.ativo).map((m) => ({ value: m.nome, label: m.nome })),
                ]}
              />
            </div>
          </div>

          <div className="px-6 lg:px-8 py-3 bg-gov-gray-5 border-b border-gov-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-gov-sm text-gov-background-dark" aria-live="polite">
              <strong>{pontosFiltrados.length}</strong> {pontosFiltrados.length === 1 ? "praia encontrada" : "praias encontradas"}
              {filtrosAtivos && (
                <>
                  {" · "}
                  <button type="button" onClick={limparFiltros} className="text-gov-interactive font-semibold hover:underline">
                    Limpar filtros
                  </button>
                </>
              )}
            </p>
            <ul className="flex flex-row flex-wrap items-center gap-x-4 gap-y-1 text-gov-xs text-gov-background-dark" aria-label="Legenda">
              {LEGENDA.map((l) => (
                <li key={l.chave} className="flex flex-row items-center gap-1.5">
                  <span className={`ac-manter-cor w-2.5 h-2.5 rounded-full ${l.dot}`} aria-hidden="true" />
                  {l.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5">
            <div className="lg:col-span-3 h-[360px] sm:h-[440px] lg:h-[560px] border-b lg:border-b-0 lg:border-r border-gov-border">
              <CoastalMap
                points={mapPoints}
                selectedPointId={selectedPointId}
                onSelectPoint={setSelectedPointId}
                mapLayer="balneabilidade"
                isExpanded={false}
                showReferenceBeachCounts={referenceMap}
              />
            </div>

            <div className="lg:col-span-2 max-h-[440px] lg:max-h-none lg:h-[560px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-gov-sm">
                <caption className="sr-only">Praias e classificação conforme o boletim publicado</caption>
                <thead className="bg-gov-pure-0 sticky top-0 z-10 shadow-[inset_0_-1px_0_#cccccc]">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold text-gov-xs uppercase text-gov-gray-70">Praia</th>
                    <th scope="col" className="px-4 py-3 font-bold text-gov-xs uppercase text-gov-gray-70 text-right">Classificação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gov-border">
                  {pontosFiltrados.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-4 py-10">
                        <div className="flex flex-col items-center gap-2 text-center text-gov-text">
                          <p>{pontosPublicos.length > 0
                            ? "Nenhuma praia encontrada para a busca informada."
                            : ultimoPublicado
                              ? "Nenhuma praia consta no boletim publicado."
                              : "A lista de praias será exibida após a publicação do primeiro boletim."}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {pontosFiltrados.map((p) => {
                    const selecionado = selectedPointId === p.codigo;
                    const c = classifPublica(p.classificacaoAtual);
                    return (
                      <tr
                        key={p.codigo}
                        tabIndex={0}
                        aria-selected={selecionado}
                        onClick={() => setSelectedPointId(p.codigo)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedPointId(p.codigo);
                          }
                        }}
                        className={`cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gov-focus ${
                          selecionado ? "bg-cetesb-pastel" : "hover:bg-gov-gray-5"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-gov-background-dark">{p.praia}</div>
                          <div className="text-gov-xs text-gov-text">
                            {[p.municipio, p.localReferenciaColeta].filter(Boolean).join(' · ')}
                          </div>
                          <div className="text-gov-xs text-gov-gray-70 mt-0.5">Ponto {p.codigo}</div>
                        </td>
                        <td className="px-4 py-3 text-right align-middle">
                          {c === "PROPRIA" && <StatusTag status="propria" size="sm" />}
                          {c === "IMPROPRIA" && <StatusTag status="impropria" size="sm" />}
                          {c === "INDETERMINADA" && <BrTag variant="neutral" density="small">Sem classificação</BrTag>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div className="min-w-0 2xl:col-span-4">{children}</div>
      </div>
    </div>
  );
}
