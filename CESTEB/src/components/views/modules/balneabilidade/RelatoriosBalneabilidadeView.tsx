import React, { useState } from 'react';
import { BrButton } from '../../../common/dsgov';
import {
  dadosMoldePraiasPaulistas,
  dadosMoldeClassificacoesAnuais,
  type LinhaCincoSemanas,
} from '../../../../mocks/moldesBoletinsData';

type MoldeAtivo = 'boletim-semanal' | 'cinco-semanas' | 'classificacoes-anuais';

export const RelatoriosBalneabilidadeView: React.FC = () => {
  const [moldeAtivo, setMoldeAtivo] = useState<MoldeAtivo>('boletim-semanal');
  const [modoAnual, setModoAnual] = useState<'parcial' | 'fechado'>('parcial');
  const [municipioAnual, setMunicipioAnual] = useState('UBATUBA');

  const handleDownloadCsv = () => {
    let filename = 'boletim-balneabilidade.csv';
    let lines: string[] = [];

    if (moldeAtivo === 'classificacoes-anuais') {
      filename = `classificacoes-anuais-${municipioAnual.toLowerCase()}.csv`;
      lines = [
        ['Local amostragem', 'EXCELENTE (%)', 'MUITO BOA (%)', 'SATISFATÓRIA (%)', 'IMPRÓPRIA (%)', 'CLASSIFICAÇÃO ANUAL'].join(';'),
        ...dadosMoldeClassificacoesAnuais.map((r) =>
          r.sistematicamenteBoa
            ? [r.localAmostragem, 'Sistematicamente Boa', '', '', '', r.classificacaoAnual].join(';')
            : [r.localAmostragem, r.excelente, r.muitoBoa, r.satisfatoria, r.impropria, r.classificacaoAnual].join(';')
        ),
      ];
    } else if (moldeAtivo === 'cinco-semanas') {
      filename = 'relatorio-resultados-5-semanas.csv';
      lines = [
        ['Município', 'Praia/Local de Amostragem', 'Local', '11/10/2026', '18/10/2026', '25/10/2026', '01/11/2026', '08/11/2026', 'Subcategoria', 'Classificação'].join(';'),
        ...dadosMoldePraiasPaulistas.map((r) =>
          [r.municipio, r.praia, r.local, r.s1, r.s2, r.s3, r.s4, r.s5, r.subcategoria, r.classificacao].join(';')
        ),
      ];
    } else {
      lines = [
        ['Município', 'Praia/Local de Amostragem', 'Classificação'].join(';'),
        ...dadosMoldePraiasPaulistas.map((r) => [r.municipio, r.praia, r.classificacao].join(';')),
      ];
    }

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  // Divisão fiel às páginas e colunas de "Boletim balneabilidade.pdf"
  // Página 1: 156 primeiras linhas (78 na coluna esquerda, 78 na coluna direita); Página 2: 19 restantes
  const pag1Esquerda = dadosMoldePraiasPaulistas.slice(0, 78);
  const pag1Direita = dadosMoldePraiasPaulistas.slice(78, 156);
  const pag2Esquerda = dadosMoldePraiasPaulistas.slice(156);

  const agruparPorMunicipio = (linhas: LinhaCincoSemanas[]) => {
    const grupos: { municipio: string; itens: LinhaCincoSemanas[] }[] = [];
    for (const row of linhas) {
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.municipio === row.municipio) {
        ultimo.itens.push(row);
      } else {
        grupos.push({ municipio: row.municipio, itens: [row] });
      }
    }
    return grupos;
  };

  const renderTabelaDuasColunas = (linhas: LinhaCincoSemanas[]) => {
    const grupos = agruparPorMunicipio(linhas);
    return (
      <table className="w-full border-collapse text-[10px] leading-tight font-sans">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="py-1 px-1.5 text-left font-bold italic border-r border-black w-[28%]">Município</th>
            <th className="py-1 px-1.5 text-left font-bold italic border-r border-black w-[52%]">Praia/Local de Amostragem</th>
            <th className="py-1 px-1.5 text-center font-bold italic w-[20%]">Classificação</th>
          </tr>
        </thead>
        <tbody>
          {grupos.map((grupo, gIdx) =>
            grupo.itens.map((row, idx) => {
              const isFirst = idx === 0;
              const isLastInGroup = idx === grupo.itens.length - 1;
              const isLastOverall = gIdx === grupos.length - 1 && isLastInGroup;
              const isImpropria = row.classificacao === 'IMPRÓPRIA';
              return (
                <tr
                  key={`${row.municipio}-${row.praia}-${gIdx}-${idx}`}
                  className={isLastInGroup && !isLastOverall ? 'border-b border-black' : ''}
                >
                  {isFirst && (
                    <td
                      rowSpan={grupo.itens.length}
                      className={`py-0.5 px-1.5 font-bold border-r border-black align-top ${
                        !isLastOverall ? 'border-b border-black' : ''
                      }`}
                    >
                      {grupo.municipio}
                    </td>
                  )}
                  <td
                    className={`py-0.5 px-1.5 border-r border-black uppercase ${
                      isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-400'
                    }`}
                  >
                    {row.praia}
                  </td>
                  <td
                    className={`py-0.5 px-1.5 text-center font-bold uppercase ${
                      isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-400'
                    }`}
                    style={{
                      backgroundColor: isImpropria ? '#fde0db' : '#e3f5e1',
                      color: isImpropria ? '#8b0a03' : '#154c21',
                    }}
                  >
                    {row.classificacao}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    );
  };

  const renderCabecalhoPdf = () => (
    <div className="border-b-2 border-black pb-2 mb-2">
      <div className="flex items-start justify-between gap-4">
        <div className="w-24 flex-shrink-0">
          <img
            src="/cetesb-logo.png"
            alt="CETESB"
            className="h-12 w-auto object-contain"
          />
        </div>
        <div className="flex-1 text-center">
          <h2 className="text-sm font-bold tracking-wide text-black uppercase">
            BOLETIM DE BALNEABILIDADE DAS PRAIAS PAULISTAS
          </h2>
          <p className="text-xs font-semibold text-black uppercase mt-1">
            PRAIAS DO LITORAL DO ESTADO DE SÃO PAULO
          </p>
        </div>
        <div className="w-24 text-right flex flex-col justify-end self-end">
          <span className="text-xs font-semibold text-black">10/11/2026</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Barra de seleção fora do molde (para copiar apenas o molde no CopyToFigma) */}
      <div className="flex flex-col gap-3 bg-white p-4 border border-gov-border shadow-gov-sm print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-cetesb tracking-wider uppercase">
              MOLDES OFICIAIS PARA FIGMA (COPYTOFIGMA)
            </span>
            <h1 className="text-xl lg:text-2xl font-heading font-semibold text-gov-background-dark mt-0.5">
              Relatórios de Balneabilidade
            </h1>
            <p className="text-xs text-gov-text-muted mt-0.5">
              Réplicas fiéis dos 3 documentos da pasta <code>Arquivos/</code> com dados, colunas, cabeçalhos e rodapés originais.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <BrButton
              variant="secondary"
              density="small"
              icon="fas fa-file-csv"
              onClick={handleDownloadCsv}
            >
              Download CSV/Excel
            </BrButton>
            <BrButton
              variant="primary"
              density="small"
              icon="fas fa-download"
              onClick={handleDownloadPdf}
            >
              Download PDF
            </BrButton>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-gov-border/60">
          <BrButton
            variant={moldeAtivo === 'boletim-semanal' ? 'primary' : 'secondary'}
            density="small"
            onClick={() => setMoldeAtivo('boletim-semanal')}
          >
            1. Boletim Balneabilidade (PDF)
          </BrButton>
          <BrButton
            variant={moldeAtivo === 'cinco-semanas' ? 'primary' : 'secondary'}
            density="small"
            onClick={() => setMoldeAtivo('cinco-semanas')}
          >
            2. Resultados 5 Semanas (PDF)
          </BrButton>
          <BrButton
            variant={moldeAtivo === 'classificacoes-anuais' ? 'primary' : 'secondary'}
            density="small"
            onClick={() => setMoldeAtivo('classificacoes-anuais')}
          >
            3. Classificações Anuais (XLSX)
          </BrButton>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MOLDE 1: Boletim balneabilidade.pdf (2 páginas, 2 colunas por página) */}
      {/* ===================================================================== */}
      {moldeAtivo === 'boletim-semanal' && (
        <div id="molde-boletim-semanal" className="space-y-8">
          {/* Página 1 */}
          <div className="bg-white text-black border border-gray-400 shadow-md p-6 mx-auto max-w-[1050px]">
            {renderCabecalhoPdf()}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="border-2 border-black">{renderTabelaDuasColunas(pag1Esquerda)}</div>
              <div className="border-2 border-black">{renderTabelaDuasColunas(pag1Direita)}</div>
            </div>

            <div className="border-t-2 border-black mt-2 pt-1.5 text-[10px] space-y-1">
              <div className="flex flex-wrap justify-between gap-2 font-semibold">
                <span>
                  PERIODO DE AMOSTRAGEM: &nbsp;&nbsp; 11/10/2026 &nbsp;—&nbsp; 08/11/2026 &nbsp;:&nbsp; Praias amostradas aos finais de semana
                </span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span>
                  (*) Acordo com a Pref. Municipal de Santos &nbsp;&nbsp; <strong>28/10/2026 &nbsp;—&nbsp; 09/11/2026</strong>
                </span>
                <span className="text-[9px] font-semibold uppercase">
                  ELABORADO PELO SETOR DE ÁGUAS LITORÂNEAS - EQAL
                </span>
              </div>
            </div>
          </div>

          {/* Página 2 */}
          <div className="bg-white text-black border border-gray-400 shadow-md p-6 mx-auto max-w-[1050px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-h-[520px]">
              <div className="border-2 border-black">{renderTabelaDuasColunas(pag2Esquerda)}</div>
              <div className="border-2 border-black">
                <table className="w-full border-collapse text-[10px] leading-tight font-sans">
                  <thead>
                    <tr className="border-b-2 border-black bg-white">
                      <th className="py-1 px-1.5 text-left font-bold italic border-r border-black w-[28%]">Município</th>
                      <th className="py-1 px-1.5 text-left font-bold italic border-r border-black w-[52%]">Praia/Local de Amostragem</th>
                      <th className="py-1 px-1.5 text-center font-bold italic w-[20%]">Classificação</th>
                    </tr>
                  </thead>
                  <tbody />
                </table>
              </div>
            </div>

            <div className="border-t-2 border-black mt-2 pt-1.5 text-[10px] space-y-1">
              <div className="font-semibold">
                PERIODO DE AMOSTRAGEM: &nbsp;&nbsp; 11/10/2026 &nbsp;—&nbsp; 08/11/2026 &nbsp;:&nbsp; Praias amostradas aos finais de semana
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span>
                  (*) Acordo com a Pref. Municipal de Santos &nbsp;&nbsp; <strong>28/10/2026 &nbsp;—&nbsp; 09/11/2026</strong>
                </span>
                <span className="text-[9px] font-semibold uppercase">
                  ELABORADO PELO SETOR DE ÁGUAS LITORÂNEAS - EQAL
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MOLDE 2: Relatório resultados das 5 semanas.pdf                       */}
      {/* ===================================================================== */}
      {moldeAtivo === 'cinco-semanas' && (
        <div
          id="molde-cinco-semanas"
          className="bg-white text-black border border-gray-400 shadow-md p-4 sm:p-5 w-full"
        >
          {renderCabecalhoPdf()}

          <div className="border-2 border-black overflow-x-auto w-full">
            <table className="w-full border-collapse text-[9.5px] leading-tight font-sans">
              <thead>
                <tr className="border-b-2 border-black bg-white">
                  <th className="py-1.5 px-1 text-left font-bold italic border-r border-gray-300">Município</th>
                  <th className="py-1.5 px-1 text-left font-bold italic border-r border-gray-300">Praia/Local de Amostragem</th>
                  <th className="py-1.5 px-1 text-left font-bold italic border-r border-gray-300">Local</th>
                  <th className="py-1.5 px-1 text-center font-bold border-r border-gray-300 whitespace-nowrap">11/10/2026</th>
                  <th className="py-1.5 px-1 text-center font-bold border-r border-gray-300 whitespace-nowrap">18/10/2026</th>
                  <th className="py-1.5 px-1 text-center font-bold border-r border-gray-300 whitespace-nowrap">25/10/2026</th>
                  <th className="py-1.5 px-1 text-center font-bold border-r border-gray-300 whitespace-nowrap">01/11/2026</th>
                  <th className="py-1.5 px-1 text-center font-bold border-r border-gray-300 whitespace-nowrap">08/11/2026</th>
                  <th className="py-1.5 px-1 text-center font-bold italic border-r border-gray-300">Classificação</th>
                  <th className="py-1.5 px-1 text-center font-bold italic">Classificação</th>
                </tr>
              </thead>
              <tbody>
                {agruparPorMunicipio(dadosMoldePraiasPaulistas).map((grupo, gIdx, arr) =>
                  grupo.itens.map((row, idx) => {
                    const isFirst = idx === 0;
                    const isLastInGroup = idx === grupo.itens.length - 1;
                    const isLastOverall = gIdx === arr.length - 1 && isLastInGroup;
                    return (
                      <tr key={`${row.municipio}-${row.praia}-${gIdx}-${idx}`} className="hover:bg-gray-50">
                        {isFirst && (
                          <td
                            rowSpan={grupo.itens.length}
                            className={`py-0.5 px-1 font-bold border-r border-black align-top ${
                              !isLastOverall ? 'border-b border-black' : ''
                            }`}
                          >
                            {grupo.municipio}
                          </td>
                        )}
                        <td className={`py-0.5 px-1 border-r border-gray-300 ${isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-200'}`}>
                          {row.praia}
                        </td>
                        <td className={`py-0.5 px-1 border-r border-gray-300 ${isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-200'}`}>
                          {row.local}
                        </td>
                        <td className={`py-0.5 px-1 text-right font-mono border-r border-gray-300 ${isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-200'}`}>
                          {row.s1}
                        </td>
                        <td className={`py-0.5 px-1 text-right font-mono border-r border-gray-300 ${isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-200'}`}>
                          {row.s2}
                        </td>
                        <td className={`py-0.5 px-1 text-right font-mono border-r border-gray-300 ${isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-200'}`}>
                          {row.s3}
                        </td>
                        <td className={`py-0.5 px-1 text-right font-mono border-r border-gray-300 ${isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-200'}`}>
                          {row.s4}
                        </td>
                        <td className={`py-0.5 px-1 text-right font-mono border-r border-gray-300 ${isLastInGroup && !isLastOverall ? 'border-b border-black' : 'border-b border-gray-200'}`}>
                          {row.s5}
                        </td>
                        <td
                          className="py-0.5 px-1 text-center font-bold border-r border-gray-300 whitespace-nowrap"
                          style={{
                            borderBottom: isLastInGroup && !isLastOverall ? '1px solid #000' : '1px solid #e5e7eb',
                            backgroundColor: row.subcategoria === 'IMPRÓPRIA' ? '#fde0db' : '#e3f5e1',
                            color: row.subcategoria === 'IMPRÓPRIA' ? '#8b0a03' : '#154c21',
                          }}
                        >
                          {row.subcategoria}
                        </td>
                        <td
                          className="py-0.5 px-1 text-center font-bold whitespace-nowrap"
                          style={{
                            borderBottom: isLastInGroup && !isLastOverall ? '1px solid #000' : '1px solid #e5e7eb',
                            backgroundColor: row.classificacao === 'IMPRÓPRIA' ? '#fde0db' : '#e3f5e1',
                            color: row.classificacao === 'IMPRÓPRIA' ? '#8b0a03' : '#154c21',
                          }}
                        >
                          {row.classificacao}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t-2 border-black mt-2 pt-1.5 text-[10px] flex flex-wrap justify-between items-center gap-2">
            <span className="font-semibold">
              PERIODO DE AMOSTRAGEM: &nbsp;&nbsp; 11/10/2026 &nbsp;—&nbsp; 08/11/2026
            </span>
            <span className="text-[9px] font-semibold uppercase">
              ELABORADO PELO SETOR DE ÁGUAS LITORÂNEAS - EQAL
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MOLDE 3: Layout relatório de classificações anuais.xlsx               */}
      {/* ===================================================================== */}
      {moldeAtivo === 'classificacoes-anuais' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 bg-white p-3 border border-gov-border text-xs print:hidden">
            <span className="font-bold">Opções do molde anual:</span>
            <BrButton
              variant={modoAnual === 'parcial' ? 'primary' : 'secondary'}
              density="small"
              onClick={() => setModoAnual('parcial')}
            >
              Período parcial (01/01/2026 a 30/10/2026)
            </BrButton>
            <BrButton
              variant={modoAnual === 'fechado' ? 'primary' : 'secondary'}
              density="small"
              onClick={() => setModoAnual('fechado')}
            >
              Ano fechado (Ano: 2026)
            </BrButton>
            <input
              type="text"
              value={municipioAnual}
              onChange={(e) => setMunicipioAnual(e.target.value.toUpperCase())}
              className="border border-gov-border px-2 py-1 rounded text-xs font-bold"
              aria-label="Nome do município no cabeçalho"
            />
          </div>

          <div
            id="molde-classificacoes-anuais"
            className="bg-white text-black border border-gray-400 shadow-md p-6 mx-auto max-w-[960px]"
          >
            <div className="flex items-center gap-4 pb-3 border-b-2 border-black mb-3">
              <img src="/cetesb-logo.png" alt="CETESB" className="h-12 w-auto object-contain" />
              <div className="flex-1">
                <h2 className="text-sm font-bold uppercase">
                  RELATÓRIO DAS CLASSIFICAÇÕES ANUAIS DAS PRAIAS DO MUNICÍPIO: {municipioAnual}
                </h2>
                <p className="text-xs font-semibold mt-1">
                  {modoAnual === 'parcial'
                    ? 'Período consultado: 01/01/2026 a 30/10/2026'
                    : 'Ano: 2026'}
                </p>
              </div>
            </div>

            <div className="border-2 border-black overflow-x-auto">
              <table className="w-full border-collapse text-xs font-sans">
                <thead>
                  <tr className="border-b-2 border-black bg-gray-100">
                    <th className="py-2 px-2.5 text-left font-bold border-r border-black">Local amostragem</th>
                    <th className="py-2 px-2 text-center font-bold border-r border-black">EXCELENTE (%)</th>
                    <th className="py-2 px-2 text-center font-bold border-r border-black">MUITO BOA (%)</th>
                    <th className="py-2 px-2 text-center font-bold border-r border-black">SATISFATÓRIA (%)</th>
                    <th className="py-2 px-2 text-center font-bold border-r border-black">IMPRÓPRIA (%)</th>
                    <th className="py-2 px-2.5 text-center font-bold">CLASSIFICAÇÃO ANUAL</th>
                  </tr>
                </thead>
                <tbody>
                  {dadosMoldeClassificacoesAnuais.map((row, idx) => {
                    const isRuimOuPessima = row.classificacaoAnual === 'RUIM' || row.classificacaoAnual === 'PÉSSIMA';
                    return (
                      <tr key={`${row.localAmostragem}-${idx}`} className="border-b border-black bg-white">
                        <td className="py-1.5 px-2.5 border-r border-black font-semibold text-[#111827]">
                          {row.localAmostragem}
                        </td>
                        {row.sistematicamenteBoa ? (
                          <td
                            colSpan={4}
                            className="py-1.5 px-2 text-center font-bold border-r border-black"
                            style={{ backgroundColor: '#e3f5e1', color: '#154c21' }}
                          >
                            Sistematicamente Boa
                          </td>
                        ) : (
                          <>
                            <td className="py-1.5 px-2 text-center border-r border-black text-[#111827]">{row.excelente}</td>
                            <td className="py-1.5 px-2 text-center border-r border-black text-[#111827]">{row.muitoBoa}</td>
                            <td className="py-1.5 px-2 text-center border-r border-black text-[#111827]">{row.satisfatoria}</td>
                            <td className="py-1.5 px-2 text-center border-r border-black text-[#111827]">{row.impropria}</td>
                          </>
                        )}
                        <td
                          className="py-1.5 px-2.5 text-center font-bold"
                          style={{
                            backgroundColor: isRuimOuPessima ? '#fde0db' : '#e3f5e1',
                            color: isRuimOuPessima ? '#8b0a03' : '#154c21',
                          }}
                        >
                          {row.classificacaoAnual}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
