-- Projeções técnicas. Não implementam seleção legal, elegibilidade ou classificação.
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
CREATE VIEW [bal].[VW_ResultadosOrigem]
AS
SELECT CAST('PROPRIO' AS varchar(12)) AS TipoOrigem, r.NumResultado, CAST(NULL AS bigint) AS NumResultadoConv,
 a.NumPontoMontr, a.DatColeta, a.DatDomingo, a.CodOrigem,
 r.HexParmt, r.SglSinal, r.ValResultado, r.NumUniddMedda, r.DesResltOriginal, r.SitResultado
FROM bal.TB_ResltBaln r JOIN bal.TB_AmostBaln a ON a.NumAmost=r.NumAmost
UNION ALL
SELECT 'CONVENIADO', NULL, r.NumResultadoConv, a.NumPontoMontr, a.DatColeta, NULL, 'CONVENIADO',
 r.HexParmt, r.SglSinal, r.ValResultado, r.NumUniddMedda, r.DesResltOriginal, r.SitResultado
FROM bal.TB_ResltConvBaln r JOIN bal.TB_AmostConvBaln a ON a.NumAmostConv=r.NumAmostConv;
GO
CREATE VIEW [bal].[VW_UltimoEstoque]
AS
WITH p AS (
 SELECT NumPosicao,NumOperador,QtdBandVerde,QtdBandVerm,QtdMastro,DatAtualizacao,
 ROW_NUMBER() OVER(PARTITION BY NumOperador ORDER BY DatAtualizacao DESC,NumPosicao DESC) AS rn
 FROM bal.TB_EstoqSinalBaln
)
SELECT NumPosicao,NumOperador,QtdBandVerde,QtdBandVerm,QtdMastro,DatAtualizacao FROM p WHERE rn=1;
GO
