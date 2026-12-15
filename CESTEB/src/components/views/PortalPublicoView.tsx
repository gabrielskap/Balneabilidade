import { useState, type FormEvent } from "react";
import { useBalneabilidade } from "../../context/BalneabilidadeContext";
import { BrButton, BrInput, BrSelect, BrModal } from "../common/dsgov";
import GovMessage from "../common/GovMessage";
import PortalLayout from "./PortalLayout";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OPCOES_RECEBIMENTO = [
  { value: "Todos os tipos", label: "Todos os tipos" },
  { value: "Semanal", label: "Boletim semanal" },
  { value: "Emergencial", label: "Boletim emergencial" },
  { value: "Município conveniado", label: "Boletim de município conveniado" },
  { value: "Intensificado", label: "Boletim intensificado" },
];

const UF_OPCOES = ["SP", "RJ", "PR", "MG", "Outro"].map((uf) => ({ value: uf, label: uf }));

export default function PortalPublicoView() {
  const { pontos, boletins, municipiosLitoraneos } = useBalneabilidade();
  const [showPdfModal, setShowPdfModal] = useState(false);
  const pontosPublicos = pontos.filter((p) => p.ativo && !p.grupos.includes("Especial"));
  const ultimoPublicado = boletins.find((b) => b.status === "PUBLICADO") || null;
  return <>
    <PortalLayout pontosPublicos={pontosPublicos} ultimoPublicado={ultimoPublicado}
      municipiosLitoraneos={municipiosLitoraneos} referenceMap openBulletin={() => setShowPdfModal(true)}>
      <DemoSubscription />
    </PortalLayout>
    <BrModal
      isOpen={showPdfModal}
      onClose={() => setShowPdfModal(false)}
      title={`PDF oficial publicado — ${ultimoPublicado?.codigo || ""}`}
      subtitle={`Arquivo: ${ultimoPublicado?.pdfOficialArquivo || "boletim-oficial.pdf"} · Publicado em ${ultimoPublicado?.dataPublicacao || "-"}`}
      size="large"
      footer={
        <BrButton variant="primary" onClick={() => setShowPdfModal(false)}>
          Fechar visualização
        </BrButton>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="p-4 bg-gov-background-alternative border border-gov-border rounded-gov-sm">
          <p className="font-bold text-gov-background-dark">CETESB — Companhia Ambiental do Estado de São Paulo</p>
          <p className="text-xs text-gov-text-muted mt-1">
            Boletim oficial: {ultimoPublicado?.codigo} (versão {ultimoPublicado?.revisaoNumero}) · Período: {ultimoPublicado?.periodo}
          </p>
        </div>
        <p className="text-xs text-gov-text-muted">
          Pré-visualização simulada do PDF oficial arquivado para a versão publicada. Inclui {pontosPublicos.length} pontos públicos ordenados por região, município e distância ao extremo norte.
        </p>
      </div>
    </BrModal>
  </>;
}

function DemoSubscription() {
  const { municipiosLitoraneos, adicionarCidadao, cidadaosInscritos } = useBalneabilidade();
  // Inscrição pública para recebimento do boletim por e-mail
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [municipioInsc, setMunicipioInsc] = useState("Santos");
  const [ufInsc, setUfInsc] = useState("SP");
  const [tipoBoletimInsc, setTipoBoletimInsc] = useState("Todos os tipos");
  const [erroInscricao, setErroInscricao] = useState<string | null>(null);
  const [sucessoInscricao, setSucessoInscricao] = useState<string | null>(null);

  const handleInscricaoSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErroInscricao(null);
    setSucessoInscricao(null);

    if (!nome.trim() || !EMAIL_RE.test(email.trim())) {
      setErroInscricao("Informe o nome completo e um endereço de e-mail válido.");
      return;
    }
    if (cidadaosInscritos.some((c) => c.email.toLowerCase() === email.trim().toLowerCase())) {
      setErroInscricao("Este e-mail já está inscrito. Para alterar a inscrição, entre em contato com a CETESB.");
      return;
    }

    adicionarCidadao({
      nome: nome.trim(),
      email: email.trim(),
      municipio: municipioInsc,
      uf: ufInsc,
      municipioPraia: `${municipioInsc} (Todas as praias)`,
      boletimSolicitado: tipoBoletimInsc,
      situacao: "Ativo",
    });

    setSucessoInscricao(
      `Inscrição registrada (simulação) para ${email.trim()}. Alterações posteriores na inscrição são feitas pela CETESB.`
    );
    setNome("");
    setEmail("");
  };

  return (
    <section
      aria-labelledby="inscricao-titulo"
      className="2xl:col-span-4 bg-gov-pure-0 border border-gov-border shadow-gov-sm grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-1 2xl:content-start"
    >
      <div className="px-6 lg:px-8 py-5 border-b lg:border-b-0 lg:border-r 2xl:border-r-0 2xl:border-b border-gov-border flex flex-col gap-3">
        <div className="flex flex-row items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-cetesb-pastel text-cetesb-darker flex items-center justify-center flex-shrink-0">
            <i className="fas fa-envelope-open-text" aria-hidden="true" />
          </span>
          <h2 id="inscricao-titulo" className="text-gov-xl font-heading font-bold text-gov-background-dark">
            Receba o boletim por e-mail
          </h2>
        </div>
        <p className="text-gov-sm text-gov-text">
          Cadastre-se gratuitamente para receber os boletins oficiais publicados pela CETESB.
        </p>
        <ul className="flex flex-col gap-1.5 text-gov-sm text-gov-text">
          {["Somente boletins oficialmente publicados", "Escolha o município e o tipo de boletim", "Alterações na inscrição são feitas pela CETESB"].map((item) => (
            <li key={item} className="flex flex-row items-start gap-2">
              <i className="fas fa-check text-gov-status-propria mt-1" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="lg:col-span-2 2xl:col-span-1 px-6 lg:px-8 py-5 flex flex-col gap-4">
        {erroInscricao && (
          <GovMessage severity="danger" title="Verifique os dados informados" onClose={() => setErroInscricao(null)}>
            {erroInscricao}
          </GovMessage>
        )}
        {sucessoInscricao && (
          <GovMessage severity="success" title="Inscrição registrada" onClose={() => setSucessoInscricao(null)}>
            {sucessoInscricao}
          </GovMessage>
        )}

        <form onSubmit={handleInscricaoSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <BrInput
              label="Nome completo *"
              placeholder="Ex.: Maria da Silva"
              autoComplete="name"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <BrInput
              label="E-mail *"
              type="email"
              placeholder="nome@exemplo.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <BrSelect
            label="Município de interesse"
            value={municipioInsc}
            onChange={(e) => setMunicipioInsc(e.target.value)}
            options={municipiosLitoraneos.map((m) => ({ value: m.nome, label: m.nome }))}
          />
          <BrSelect label="UF" value={ufInsc} onChange={(e) => setUfInsc(e.target.value)} options={UF_OPCOES} />
          <div className="sm:col-span-2">
            <BrSelect
              label="Opção de recebimento"
              value={tipoBoletimInsc}
              onChange={(e) => setTipoBoletimInsc(e.target.value)}
              options={OPCOES_RECEBIMENTO}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col gap-2 pt-1">
            <BrButton type="submit" variant="primary" icon="fas fa-envelope-open-text" block>
              Solicitar recebimento de boletins
            </BrButton>
            <p className="text-gov-xs text-gov-gray-70">
              Campos com * são obrigatórios. Nesta demonstração nenhum e-mail real é enviado.
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
