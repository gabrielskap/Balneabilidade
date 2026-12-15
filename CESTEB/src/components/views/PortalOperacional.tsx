import { useMemo } from "react";
import { bulletinFile, dateLabel, timeLabel, type PortalData } from "../../api/balneabilidade";
import PortalLayout from "./PortalLayout";

export default function PortalOperacional({ data }: { data: PortalData }) {
  const bulletin = data.bulletin;
  const pontosPublicos = useMemo(() => (bulletin?.points || []).map((p) => ({
    codigo: p.code, praia: p.beach, municipio: p.municipality, coordenadas: { latitude: p.latitude, longitude: p.longitude },
    classificacaoAtual: p.status, ultimoIndicador: p.category || p.reason, localReferenciaColeta: p.category || '',
  })), [bulletin]);
  const municipios = [...new Set(pontosPublicos.map((p) => p.municipio))].sort().map((nome) => ({ nome, ativo: true }));
  const start = bulletin ? new Date(Date.parse(bulletin.end) - 34 * 86_400_000).toISOString() : "";
  return <PortalLayout pontosPublicos={pontosPublicos} municipiosLitoraneos={municipios} openBulletin={() => { if (bulletin) window.location.assign(bulletinFile(bulletin.id, 'pdf')); }}
    ultimoPublicado={bulletin ? { codigo: bulletin.code,
      periodo: dateLabel(bulletin.ownPeriod?.start ?? start) + " a " + dateLabel(bulletin.ownPeriod?.end ?? bulletin.end),
      tipo: bulletin.type === 'CONVENIADO' ? 'MUNICIPIO_CONVENIADO' : bulletin.type === 'EMERGENCIAL' ? 'EMERGENCIAL' : 'SEMANAL',
      revisaoNumero: bulletin.revision, dataPublicacao: timeLabel(bulletin.publishedAt) } : null}>
      <BulletinHistory history={data.history} />
    </PortalLayout>;
}

function BulletinHistory({ history }: { history: PortalData['history'] }) {
  return (
    <section aria-labelledby="historico-titulo" className="bg-gov-pure-0 border border-gov-border rounded-gov-md p-6 shadow-gov-sm self-start">
      <h2 id="historico-titulo" className="text-gov-xl font-heading font-bold text-gov-background-dark">Histórico de boletins</h2>
      {history.length === 0 ? <p className="mt-3 text-sm text-gov-text-muted">Os boletins publicados estarão disponíveis aqui.</p> : (
        <ul className="mt-3 divide-y divide-gov-border">
          {history.map((item) => <li key={item.id} className="py-3 flex flex-wrap justify-between gap-2">
            <span><strong>{dateLabel(item.end)}</strong><span className="block text-sm">{item.code} · Versão {item.revision}</span></span>
            <span className="flex gap-3">{(['pdf', 'xlsx', 'html'] as const).map((format) =>
              <a key={format} className="text-cetesb-darker underline" href={bulletinFile(item.id, format)}
                aria-label={format.toUpperCase() + ' de ' + dateLabel(item.end)}>{format.toUpperCase()}</a>)}</span>
          </li>)}
        </ul>
      )}
    </section>
  );
}
