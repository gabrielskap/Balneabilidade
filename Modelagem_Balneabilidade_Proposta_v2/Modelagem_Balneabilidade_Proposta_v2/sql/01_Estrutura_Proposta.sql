-- CETESB x Hammer | Balneabilidade | Proposta 2.0 | 02/12/2026
-- Destino proposto: SQL Server 2025 conforme Arquitetura v2.1.
-- Aplicar somente após revisão em uma base NOVA de validação. Este arquivo não foi executado em SQL Server.
-- Apenas schema bal: estruturas próprias propostas. InfoÁguas é consumido via serviços a desenvolver.
-- Referências externas não geram CREATE TABLE nem FK de banco para o sistema de origem.
-- Não é script de migração sobre banco existente. Todas as decisões abertas estão em index.html.
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
SET XACT_ABORT ON;
BEGIN TRY
BEGIN TRANSACTION;
IF SCHEMA_ID(N'bal') IS NULL EXEC(N'CREATE SCHEMA [bal]');

-- Ponto de balneabilidade | Um complemento por número corporativo do ponto.
CREATE TABLE [bal].[TB_PontoBaln] (
    [NumPontoMontr] int NOT NULL,
    [NumPerddMontr] tinyint NOT NULL,
    [NumMuncp] int NOT NULL,
    [NumPraia] int NOT NULL,
    [NumZonaUtm] tinyint NULL,
    [DesLocalRefrn] varchar(100) NOT NULL,
    [ValDistExtNorte] decimal(12,3) NOT NULL,
    [NumSeqncPonto] int NOT NULL,
    [DatCadstPonto] date NOT NULL,
    CONSTRAINT [PK_bal_TB_PontoBaln] PRIMARY KEY ([NumPontoMontr])
);

-- Praia | Uma praia cadastrada.
CREATE TABLE [bal].[TB_DicnrPraia] (
    [DesPraia] varchar(50) NOT NULL,
    [SglPraia] varchar(10) NOT NULL,
    [ValExtPraia] decimal(12,3) NOT NULL,
    [SitRegistro] char(1) NOT NULL,
    [NumPraia] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_DicnrPraia] PRIMARY KEY ([NumPraia])
);

-- Abrangência municipal da praia | Uma associação praia e município.
CREATE TABLE [bal].[TB_PraiaMuncpBaln] (
    [NumPraia] int NOT NULL,
    [NumMuncp] int NOT NULL,
    CONSTRAINT [PK_bal_TB_PraiaMuncpBaln] PRIMARY KEY ([NumPraia], [NumMuncp])
);

-- Complemento litorâneo do município | Um complemento por município corporativo.
CREATE TABLE [bal].[TB_MuncpLitrBaln] (
    [SglMuncpLitr] varchar(10) NULL,
    [FlgConveniado] bit NULL,
    [SitRegistro] char(1) NULL,
    [NumMuncp] int NOT NULL,
    CONSTRAINT [PK_bal_TB_MuncpLitrBaln] PRIMARY KEY ([NumMuncp])
);

-- Grupo de pontos | Um grupo com sua vigência.
CREATE TABLE [bal].[TB_GrupoPontoBaln] (
    [DesGrupoPonto] varchar(50) NOT NULL,
    [FlgAprsBoletim] bit NOT NULL,
    [FlgConsResltUm] bit NOT NULL,
    [FlgGeraDomingo] bit NOT NULL,
    [FlgGrupoExcl] bit NOT NULL,
    [DesMotvoCriac] varchar(500) NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [NumGrupoPonto] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_GrupoPontoBaln] PRIMARY KEY ([NumGrupoPonto])
);

-- Vínculo do ponto ao grupo | Um intervalo de participação do ponto em um grupo.
CREATE TABLE [bal].[TB_PontoGrupoBaln] (
    [NumPontoMontr] int NOT NULL,
    [NumGrupoPonto] int NOT NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [DesMotvoVincl] varchar(500) NULL,
    [NumVinculo] bigint IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_PontoGrupoBaln] PRIMARY KEY ([NumVinculo])
);

-- Dia de coleta intensificada | Um dia da semana por vínculo.
CREATE TABLE [bal].[TB_DiaColetaVinclBaln] (
    [NumVinculo] bigint NOT NULL,
    [NumDiaSemana] tinyint NOT NULL,
    CONSTRAINT [PK_bal_TB_DiaColetaVinclBaln] PRIMARY KEY ([NumVinculo], [NumDiaSemana])
);

-- Laboratório conveniado | Um laboratório conveniado.
CREATE TABLE [bal].[TB_LabConvBaln] (
    [DesLabConv] varchar(150) NOT NULL,
    [NumMuncp] int NOT NULL,
    [DesEmail] varchar(254) NOT NULL,
    [NumTelefone] varchar(25) NULL,
    [DesConvenio] varchar(2000) NULL,
    [SitRegistro] char(1) NOT NULL,
    [NumLabConv] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_LabConvBaln] PRIMARY KEY ([NumLabConv])
);

-- Agenda do laboratório | Um dia da semana previsto por laboratório.
CREATE TABLE [bal].[TB_DiaColetaLabBaln] (
    [NumLabConv] int NOT NULL,
    [NumDiaSemana] tinyint NOT NULL,
    CONSTRAINT [PK_bal_TB_DiaColetaLabBaln] PRIMARY KEY ([NumLabConv], [NumDiaSemana])
);

-- Operadora de sinalização | Uma empresa operadora.
CREATE TABLE [bal].[TB_OperBandBaln] (
    [DesEmpresa] varchar(150) NOT NULL,
    [NumTelefone1] varchar(25) NULL,
    [NumTelefone2] varchar(25) NULL,
    [SitRegistro] char(1) NOT NULL,
    [NumOperador] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_OperBandBaln] PRIMARY KEY ([NumOperador])
);

-- Endereço da operadora | Um endereço de e-mail por operadora.
CREATE TABLE [bal].[TB_EmailOperBaln] (
    [NumOperador] int NOT NULL,
    [DesEmail] varchar(254) NOT NULL,
    CONSTRAINT [PK_bal_TB_EmailOperBaln] PRIMARY KEY ([NumOperador], [DesEmail])
);

-- Cidadão destinatário | Um cidadão inscrito; sem senha local.
CREATE TABLE [bal].[TB_CidadaoBaln] (
    [NomCidadao] varchar(150) NOT NULL,
    [DesEmail] varchar(254) NOT NULL,
    [NumMuncp] int NOT NULL,
    [SitRegistro] char(1) NOT NULL,
    [FlgRecebeBoletim] bit NOT NULL,
    [NumCidadao] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_CidadaoBaln] PRIMARY KEY ([NumCidadao])
);

-- Instituição destinatária | Uma instituição e seu responsável por registro.
CREATE TABLE [bal].[TB_InstitBaln] (
    [NomResponsavel] varchar(150) NOT NULL,
    [DesEmail] varchar(254) NOT NULL,
    [DesInstituicao] varchar(150) NOT NULL,
    [NumMuncp] int NOT NULL,
    [SitRegistro] char(1) NOT NULL,
    [NumInstit] int IDENTITY(1,1) NOT NULL,
    [FlgRecebeBoletim] bit NOT NULL,
    CONSTRAINT [PK_bal_TB_InstitBaln] PRIMARY KEY ([NumInstit])
);

-- Subcategoria de classificação | Uma classificação, com categoria referenciada e subcategoria opcional.
CREATE TABLE [bal].[TB_ClassifBaln] (
    [DesSubcatg] varchar(40) NULL,
    [SglSubcatg] varchar(2) NULL,
    [NumClassif] int IDENTITY(1,1) NOT NULL,
    [NumCategoria] int NOT NULL,
    CONSTRAINT [PK_bal_TB_ClassifBaln] PRIMARY KEY ([NumClassif])
);

-- Classificação OMS | Uma denominação da classificação OMS.
CREATE TABLE [bal].[TB_ClassifOmsBaln] (
    [DesClassifOms] varchar(40) NOT NULL,
    [NumClassifOms] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_ClassifOmsBaln] PRIMARY KEY ([NumClassifOms])
);

-- Classificação anual | Uma denominação da classificação anual.
CREATE TABLE [bal].[TB_ClassifAnualBaln] (
    [DesClassifAnual] varchar(40) NOT NULL,
    [NumClassifAnual] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_ClassifAnualBaln] PRIMARY KEY ([NumClassifAnual])
);

-- Padrão mensal | Uma versão de regra de padrão mensal.
CREATE TABLE [bal].[TB_PadroMensBaln] (
    [HexParmt] uniqueidentifier NOT NULL,
    [NumUniddMedda] int NOT NULL,
    [SglSinal] varchar(2) NULL,
    [ValReferencia] decimal(20,10) NULL,
    [NumClassif] int NOT NULL,
    [DesLegislacao] varchar(2000) NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [NumCritAplic] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_PadroMensBaln] PRIMARY KEY ([NumCritAplic])
);

-- Padrão semanal | Uma versão de regra de padrão semanal.
CREATE TABLE [bal].[TB_PadroSemBaln] (
    [HexParmt] uniqueidentifier NOT NULL,
    [NumUniddMedda] int NOT NULL,
    [SglSinal] varchar(2) NULL,
    [ValReferencia] decimal(20,10) NULL,
    [ValPercColetas] decimal(7,4) NULL,
    [FlgUltimaColeta] bit NULL,
    [NumClassif] int NOT NULL,
    [DesLegislacao] varchar(2000) NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [NumCritAplic] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_PadroSemBaln] PRIMARY KEY ([NumCritAplic])
);

-- Critério OMS | Uma versão de faixa para classificação OMS.
CREATE TABLE [bal].[TB_CritOmsBaln] (
    [DesCriterio] varchar(1000) NULL,
    [HexParmt] uniqueidentifier NOT NULL,
    [NumUniddMedda] int NOT NULL,
    [SglSinalInic] varchar(2) NULL,
    [ValInic] decimal(20,10) NULL,
    [SglSinalFim] varchar(2) NULL,
    [ValFim] decimal(20,10) NULL,
    [NumClassifOms] int NOT NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [NumCritAplic] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_CritOmsBaln] PRIMARY KEY ([NumCritAplic])
);

-- Critério anual mensal | Uma versão de regra anual para pontos mensais.
CREATE TABLE [bal].[TB_CritAnMensBaln] (
    [DesCriterio] varchar(1000) NULL,
    [HexParmt] uniqueidentifier NOT NULL,
    [NumUniddMedda] int NOT NULL,
    [SglSinal] varchar(2) NULL,
    [ValReferencia] decimal(20,10) NULL,
    [SglSinalInic] varchar(2) NULL,
    [ValPercInic] decimal(7,4) NULL,
    [SglSinalFim] varchar(2) NULL,
    [ValPercFim] decimal(7,4) NULL,
    [NumClassifAnual] int NOT NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [NumCritAplic] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_CritAnMensBaln] PRIMARY KEY ([NumCritAplic])
);

-- Critério anual semanal | Uma versão de regra anual para pontos semanais.
CREATE TABLE [bal].[TB_CritAnSemBaln] (
    [DesCriterio] varchar(1000) NULL,
    [NumClassif] int NOT NULL,
    [SglSinalInic] varchar(2) NULL,
    [ValPercInic] decimal(7,4) NULL,
    [SglSinalFim] varchar(2) NULL,
    [ValPercFim] decimal(7,4) NULL,
    [NumClassifAnual] int NOT NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [NumCritAplic] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_CritAnSemBaln] PRIMARY KEY ([NumCritAplic])
);

-- Conversão de unidade | Uma versão de conversão por parâmetro e par de unidades.
CREATE TABLE [bal].[TB_ConvrUnidBaln] (
    [NumUnidOrigem] int NOT NULL,
    [NumUnidDestino] int NOT NULL,
    [ValFator] decimal(20,10) NULL,
    [DesFormula] varchar(500) NULL,
    [DesConversao] varchar(200) NULL,
    [SitRegistro] char(1) NULL,
    [NumConversao] bigint IDENTITY(1,1) NOT NULL,
    [HexParmt] uniqueidentifier NOT NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    [DesVersaoRegra] varchar(50) NOT NULL,
    CONSTRAINT [PK_bal_TB_ConvrUnidBaln] PRIMARY KEY ([NumConversao])
);

-- Tipo de coleta | Um código recebido do domínio AutoLab.
CREATE TABLE [bal].[TB_TipoColetaBaln] (
    [CodTipoColeta] tinyint NOT NULL,
    [DesTipoColeta] varchar(50) NOT NULL,
    CONSTRAINT [PK_bal_TB_TipoColetaBaln] PRIMARY KEY ([CodTipoColeta])
);

-- Tipo de boletim | Um dos quatro tipos documentados.
CREATE TABLE [bal].[TB_TipoBoletimBaln] (
    [NumTipoBoletim] tinyint IDENTITY(1,1) NOT NULL,
    [DesTipoBoletim] varchar(30) NOT NULL,
    [SitRegistro] char(1) NOT NULL,
    CONSTRAINT [PK_bal_TB_TipoBoletimBaln] PRIMARY KEY ([NumTipoBoletim])
);

-- Lote de importação | Uma execução solicitada ou programada.
CREATE TABLE [bal].[TB_LoteBaln] (
    [NumLote] bigint IDENTITY(1,1) NOT NULL,
    [DatSolicitacao] datetime2(0) NOT NULL,
    [CodOrigem] varchar(30) NOT NULL,
    [CodTipoExecucao] varchar(30) NOT NULL,
    [CodCorrelacao] uniqueidentifier NOT NULL,
    [DesContexto] nvarchar(max) NULL,
    CONSTRAINT [PK_bal_TB_LoteBaln] PRIMARY KEY ([NumLote])
);

-- Tentativa de etapa | Uma tentativa de processamento de uma etapa do lote.
CREATE TABLE [bal].[TB_LoteEtapaBaln] (
    [DatInicio] datetime2(0) NULL,
    [DatFim] datetime2(0) NULL,
    [CodEtapa] varchar(30) NULL,
    [SitEtapa] varchar(30) NULL,
    [NumLoteEtapa] bigint IDENTITY(1,1) NOT NULL,
    [NumLote] bigint NOT NULL,
    [NumTentativa] int NOT NULL,
    CONSTRAINT [PK_bal_TB_LoteEtapaBaln] PRIMARY KEY ([NumLoteEtapa])
);

-- Registro recebido | Um registro de origem por lote; conserva payload e valores recebidos mesmo inválidos.
CREATE TABLE [bal].[TB_StageBaln] (
    [CodAmost] varchar(9) NULL,
    [CodLaudo] varchar(18) NULL,
    [DatColta] datetime NULL,
    [NumParmt] uniqueidentifier NULL,
    [DesSinalResltParmt] char(1) NULL,
    [ValResltParmt] numeric(20,10) NULL,
    [NumUniddMedda] int NULL,
    [CodTipoColeta] tinyint NULL,
    [DatDomingo] date NULL,
    [HexOidLaudo] uniqueidentifier NULL,
    [HexOidLaudoAntrr] uniqueidentifier NULL,
    [HexOidLaudoAtual] uniqueidentifier NULL,
    [NumStage] bigint IDENTITY(1,1) NOT NULL,
    [NumLote] bigint NOT NULL,
    [NumPontoMontr] int NULL,
    [NumLabrt] int NULL,
    [CodRegistroOrigem] varchar(200) NULL,
    [DesPayload] nvarchar(max) NOT NULL,
    [DesHashPayload] char(64) NOT NULL,
    [DatRecepcao] datetime2(0) NOT NULL,
    [CodOrdemServc] nvarchar(100) NULL,
    [DesTipoColta] varchar(50) NULL,
    CONSTRAINT [PK_bal_TB_StageBaln] PRIMARY KEY ([NumStage])
);

-- Tipo de inconsistência | Um tipo técnico de inconsistência; manutenção fora da tela funcional.
CREATE TABLE [bal].[TB_DicnrInconsBaln] (
    [CodEtapa] varchar(30) NOT NULL,
    [DesIncons] varchar(500) NOT NULL,
    [CodReproc] varchar(50) NULL,
    [DesObservacao] varchar(1000) NULL,
    [NumIncons] int IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_DicnrInconsBaln] PRIMARY KEY ([NumIncons])
);

-- Ocorrência de inconsistência | Uma ocorrência em um registro e tentativa de etapa.
CREATE TABLE [bal].[TB_InconsBaln] (
    [NumOcorrencia] bigint IDENTITY(1,1) NOT NULL,
    [NumLote] bigint NOT NULL,
    [NumIncons] int NOT NULL,
    [NumStage] bigint NOT NULL,
    [NumLoteEtapa] bigint NOT NULL,
    [DatOcorrencia] datetime2(0) NULL,
    [DesDetalhe] nvarchar(2000) NULL,
    [SitTratamento] varchar(30) NULL,
    CONSTRAINT [PK_bal_TB_InconsBaln] PRIMARY KEY ([NumOcorrencia])
);

-- Amostra própria | Uma versão de amostra AutoLab ou manual CETESB; nunca sobrescrever versões anteriores.
CREATE TABLE [bal].[TB_AmostBaln] (
    [NumPontoMontr] int NOT NULL,
    [CodAmost] varchar(9) NOT NULL,
    [CodLaudo] varchar(18) NOT NULL,
    [DatColeta] date NOT NULL,
    [HorColeta] time(0) NULL,
    [CodTipoColeta] tinyint NOT NULL,
    [NumLabrt] int NOT NULL,
    [CodOrdemServc] nvarchar(100) NULL,
    [CodOrigem] varchar(30) NOT NULL,
    [DatInclusao] datetime2(0) NOT NULL,
    [NumAmost] bigint IDENTITY(1,1) NOT NULL,
    [DatDomingo] date NULL,
    [NumAmostAnterior] bigint NULL,
    [NumVersao] int NOT NULL,
    [FlgAtual] bit NOT NULL,
    [CodUsuario] varchar(100) NULL,
    [HexOidLaudo] uniqueidentifier NULL,
    [HexOidLaudoAntrr] uniqueidentifier NULL,
    [HexOidLaudoAtual] uniqueidentifier NULL,
    CONSTRAINT [PK_bal_TB_AmostBaln] PRIMARY KEY ([NumAmost])
);

-- Amostra conveniada | Uma versão de amostra de laboratório conveniado.
CREATE TABLE [bal].[TB_AmostConvBaln] (
    [NumPontoMontr] int NOT NULL,
    [DatColeta] date NOT NULL,
    [CodAmost] varchar(50) NOT NULL,
    [NumLabConv] int NOT NULL,
    [CodLaudo] varchar(50) NOT NULL,
    [NumAmostConv] bigint IDENTITY(1,1) NOT NULL,
    [NumAmostConvAnterior] bigint NULL,
    [NumVersao] int NOT NULL,
    [FlgAtual] bit NOT NULL,
    [DatInclusao] datetime2(0) NOT NULL,
    [CodUsuario] varchar(100) NULL,
    CONSTRAINT [PK_bal_TB_AmostConvBaln] PRIMARY KEY ([NumAmostConv])
);

-- Resultado próprio | Um resultado de parâmetro por versão de amostra; preserva original e convertido.
CREATE TABLE [bal].[TB_ResltBaln] (
    [HexParmt] uniqueidentifier NOT NULL,
    [NumUniddMedda] int NOT NULL,
    [SglSinal] varchar(2) NULL,
    [ValResultado] decimal(20,10) NULL,
    [NumResultado] bigint IDENTITY(1,1) NOT NULL,
    [DesResltOriginal] varchar(max) NULL,
    [NumAmost] bigint NOT NULL,
    [NumConversao] bigint NULL,
    [ValOriginal] decimal(20,10) NULL,
    [SglSinalOriginal] varchar(2) NULL,
    [SitResultado] varchar(30) NOT NULL,
    [NumUnidOriginal] int NOT NULL,
    [NumStage] bigint NULL,
    CONSTRAINT [PK_bal_TB_ResltBaln] PRIMARY KEY ([NumResultado])
);

-- Resultado conveniado | Um resultado por versão de amostra conveniada e parâmetro.
CREATE TABLE [bal].[TB_ResltConvBaln] (
    [HexParmt] uniqueidentifier NOT NULL,
    [NumUniddMedda] int NOT NULL,
    [SglSinal] varchar(2) NULL,
    [ValResultado] decimal(20,10) NULL,
    [NumResultadoConv] bigint IDENTITY(1,1) NOT NULL,
    [NumAmostConv] bigint NOT NULL,
    [NumConversao] bigint NULL,
    [ValOriginal] decimal(20,10) NULL,
    [SglSinalOriginal] varchar(2) NULL,
    [DesResltOriginal] varchar(max) NULL,
    [SitResultado] varchar(30) NOT NULL,
    [NumUnidOriginal] int NOT NULL,
    CONSTRAINT [PK_bal_TB_ResltConvBaln] PRIMARY KEY ([NumResultadoConv])
);

-- Arquivo | Metadados de um arquivo imutável em repositório externo.
CREATE TABLE [bal].[TB_ArquivoBaln] (
    [DesNome] varchar(255) NOT NULL,
    [NumArquivo] bigint IDENTITY(1,1) NOT NULL,
    [DesLocal] varchar(1024) NOT NULL,
    [QtdBytes] bigint NOT NULL,
    [DesHash] char(64) NOT NULL,
    [DesMime] varchar(100) NULL,
    [DatInclusao] datetime2(0) NOT NULL,
    CONSTRAINT [PK_bal_TB_ArquivoBaln] PRIMARY KEY ([NumArquivo])
);

-- Anexo do laudo conveniado | Uma associação de versão de amostra conveniada e arquivo.
CREATE TABLE [bal].[TB_LaudoAnexoBaln] (
    [NumAmostConv] bigint NOT NULL,
    [NumArquivo] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_LaudoAnexoBaln] PRIMARY KEY ([NumAmostConv], [NumArquivo])
);

-- Execução de cálculo | Uma tentativa de cálculo por ponto e versão de boletim.
CREATE TABLE [bal].[TB_ExecCalclBaln] (
    [NumExecCalcl] bigint IDENTITY(1,1) NOT NULL,
    [NumBoletim] bigint NOT NULL,
    [NumPontoMontr] int NOT NULL,
    [DatInicio] datetime2(0) NOT NULL,
    [DatFim] datetime2(0) NULL,
    [DesVersaoMotor] varchar(50) NOT NULL,
    [SitExecucao] varchar(30) NOT NULL,
    [DesContexto] nvarchar(max) NULL,
    CONSTRAINT [PK_bal_TB_ExecCalclBaln] PRIMARY KEY ([NumExecCalcl])
);

-- Resultado usado no cálculo | Um resultado ou substituição sintética por posição e parâmetro; não equivale a uma coleta.
CREATE TABLE [bal].[TB_MemCalclBaln] (
    [NumExecCalcl] bigint NOT NULL,
    [NumResultado] bigint NULL,
    [NumOrdem] tinyint NOT NULL,
    [NumCritAplic] bigint NOT NULL,
    [NumMemCalcl] bigint IDENTITY(1,1) NOT NULL,
    [NumResultadoConv] bigint NULL,
    [ValAplicado] decimal(20,10) NULL,
    [FlgSintetico] bit NOT NULL,
    [DesJustificativa] varchar(1000) NULL,
    [DatReferencia] date NOT NULL,
    [HexParmt] uniqueidentifier NOT NULL,
    CONSTRAINT [PK_bal_TB_MemCalclBaln] PRIMARY KEY ([NumMemCalcl])
);

-- Versão de boletim | Uma versão de boletim, com eventual referência à versão anterior.
CREATE TABLE [bal].[TB_BoletimBaln] (
    [DatPublicacao] datetime2(0) NULL,
    [NumBoletim] bigint IDENTITY(1,1) NOT NULL,
    [NumTipoBoletim] tinyint NOT NULL,
    [DesMotvoGerac] varchar(500) NULL,
    [DatGeracao] datetime2(0) NOT NULL,
    [CodUsuario] varchar(100) NOT NULL,
    [DatInicProprio] date NULL,
    [DatFimProprio] date NULL,
    [DatInicConv] date NULL,
    [DatFimConv] date NULL,
    [DatInicIntens] date NULL,
    [DatFimIntens] date NULL,
    [NumBoletimAnt] bigint NULL,
    [NumArquivoPdf] bigint NULL,
    [DesJustfReemis] varchar(1000) NULL,
    [SitBoletim] varchar(30) NOT NULL,
    [CodNumeroPublico] varchar(50) NULL,
    CONSTRAINT [PK_bal_TB_BoletimBaln] PRIMARY KEY ([NumBoletim])
);

-- Classificação do ponto no boletim | Um ponto por versão, com referência ao cálculo utilizado.
CREATE TABLE [bal].[TB_BoletimPontoBaln] (
    [NumPontoMontr] int NOT NULL,
    [NumBoletim] bigint NOT NULL,
    [NumClassif] int NULL,
    [NumExecCalcl] bigint NULL,
    [NumBoletimOrigem] bigint NULL,
    [DesMotivoAusencia] varchar(500) NULL,
    [NumPontoHist] bigint NULL,
    CONSTRAINT [PK_bal_TB_BoletimPontoBaln] PRIMARY KEY ([NumBoletim], [NumPontoMontr])
);

-- Revisão do boletim | Uma decisão técnica de revisão da versão.
CREATE TABLE [bal].[TB_RevBoletimBaln] (
    [SitRevisao] varchar(30) NOT NULL,
    [NumRevisao] bigint IDENTITY(1,1) NOT NULL,
    [NumBoletim] bigint NOT NULL,
    [CodUsuario] varchar(100) NOT NULL,
    [DatRevisao] datetime2(0) NOT NULL,
    [DesJustificativa] varchar(1000) NULL,
    CONSTRAINT [PK_bal_TB_RevBoletimBaln] PRIMARY KEY ([NumRevisao])
);

-- Ocorrência de sinalização | Uma informação adicional sobre um ponto.
CREATE TABLE [bal].[TB_InfoSinalBaln] (
    [NumPontoMontr] int NOT NULL,
    [DesInformacao] varchar(500) NULL,
    [DesOrigem] varchar(100) NULL,
    [DatInclusao] datetime2(0) NULL,
    [DesJustificativa] varchar(1000) NULL,
    [NumInfoSinal] bigint IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_InfoSinalBaln] PRIMARY KEY ([NumInfoSinal])
);

-- Posição de estoque | Uma posição informada por operadora em um instante; histórico preservado.
CREATE TABLE [bal].[TB_EstoqSinalBaln] (
    [QtdBandVerde] int NOT NULL,
    [QtdBandVerm] int NOT NULL,
    [QtdMastro] int NOT NULL,
    [DatAtualizacao] datetime2(0) NOT NULL,
    [NumPosicao] bigint IDENTITY(1,1) NOT NULL,
    [NumOperador] int NOT NULL,
    CONSTRAINT [PK_bal_TB_EstoqSinalBaln] PRIMARY KEY ([NumPosicao])
);

-- Limite de alerta de estoque | Um conjunto vigente de limites por operadora.
CREATE TABLE [bal].[TB_LimEstoqBaln] (
    [QtdMinVerde] int NOT NULL CONSTRAINT [DF_bal_TB_LimEstoqBaln_QtdMinVerde] DEFAULT (50),
    [QtdMinVerm] int NOT NULL CONSTRAINT [DF_bal_TB_LimEstoqBaln_QtdMinVerm] DEFAULT (50),
    [QtdMinMastro] int NOT NULL CONSTRAINT [DF_bal_TB_LimEstoqBaln_QtdMinMastro] DEFAULT (10),
    [NumLimite] bigint IDENTITY(1,1) NOT NULL,
    [NumOperador] int NOT NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    CONSTRAINT [PK_bal_TB_LimEstoqBaln] PRIMARY KEY ([NumLimite])
);

-- Planilha de trocas | Uma versão de planilha por boletim e operadora.
CREATE TABLE [bal].[TB_PlanTrocaBaln] (
    [NumBoletim] bigint NOT NULL,
    [NumOperador] int NOT NULL,
    [DatEnvio] datetime2(0) NULL,
    [DatAtualizacao] datetime2(0) NULL,
    [NumPlanilha] bigint IDENTITY(1,1) NOT NULL,
    [NumVersao] int NOT NULL,
    [DatRecebimento] datetime2(0) NULL,
    CONSTRAINT [PK_bal_TB_PlanTrocaBaln] PRIMARY KEY ([NumPlanilha])
);

-- Troca prevista por ponto | Um ponto por planilha; retorno informado não se confunde com previsão.
CREATE TABLE [bal].[TB_ItemTrocaBaln] (
    [NumPontoMontr] int NOT NULL,
    [CodCorPrev] varchar(10) NULL,
    [FlgBandTrocada] bit NULL,
    [FlgMastroSubst] bit NULL,
    [FlgMastroTrocado] bit NULL,
    [DesMotvoNaoTroca] varchar(500) NULL,
    [NumPlanilha] bigint NOT NULL,
    [DatRetorno] datetime2(0) NULL,
    [CodUsuario] varchar(100) NULL,
    CONSTRAINT [PK_bal_TB_ItemTrocaBaln] PRIMARY KEY ([NumPlanilha], [NumPontoMontr])
);

-- Atividade do checklist | Uma versão da definição de atividade.
CREATE TABLE [bal].[TB_CheckAtivBaln] (
    [NumAtividade] int IDENTITY(1,1) NOT NULL,
    [DesAtividade] varchar(200) NOT NULL,
    [NumOrdem] smallint NOT NULL,
    [FlgAntesPublic] bit NOT NULL,
    [DesVersaoDefinicao] varchar(50) NOT NULL,
    CONSTRAINT [PK_bal_TB_CheckAtivBaln] PRIMARY KEY ([NumAtividade])
);

-- Estado da atividade no boletim | Uma atividade por versão de boletim.
CREATE TABLE [bal].[TB_CheckExecBaln] (
    [NumBoletim] bigint NOT NULL,
    [NumAtividade] int NOT NULL,
    [FlgRealizada] bit NULL,
    [DatVerificacao] datetime2(0) NULL,
    [DesEvidencia] varchar(1024) NULL,
    CONSTRAINT [PK_bal_TB_CheckExecBaln] PRIMARY KEY ([NumBoletim], [NumAtividade])
);

-- Solicitação de publicação | Uma solicitação imediata ou programada por versão, com histórico.
CREATE TABLE [bal].[TB_PublicBaln] (
    [DatProgramada] datetime2(0) NULL,
    [CodUsuario] varchar(100) NOT NULL,
    [SitPublicacao] varchar(30) NOT NULL,
    [NumPublicacao] bigint IDENTITY(1,1) NOT NULL,
    [NumBoletim] bigint NOT NULL,
    [DatSolicitacao] datetime2(0) NOT NULL,
    [DatConclusao] datetime2(0) NULL,
    [CodCorrelacao] uniqueidentifier NOT NULL,
    CONSTRAINT [PK_bal_TB_PublicBaln] PRIMARY KEY ([NumPublicacao])
);

-- Canal de distribuição | Um canal de saída contratado.
CREATE TABLE [bal].[TB_CanalBaln] (
    [NumCanal] tinyint IDENTITY(1,1) NOT NULL,
    [DesCanal] varchar(50) NOT NULL,
    CONSTRAINT [PK_bal_TB_CanalBaln] PRIMARY KEY ([NumCanal])
);

-- Tentativa de envio por canal | Uma tentativa de envio por boletim e canal; novo envio cria nova tentativa.
CREATE TABLE [bal].[TB_EnvioCanalBaln] (
    [SitEnvio] varchar(30) NOT NULL,
    [DatTentativa] datetime2(0) NOT NULL,
    [DatConfirmacao] datetime2(0) NULL,
    [DesEvidencia] varchar(1024) NULL,
    [DesFalha] varchar(2000) NULL,
    [NumTentativa] int NOT NULL,
    [NumEnvio] bigint IDENTITY(1,1) NOT NULL,
    [NumBoletim] bigint NOT NULL,
    [NumCanal] tinyint NOT NULL,
    [CodIdempotencia] uniqueidentifier NOT NULL,
    CONSTRAINT [PK_bal_TB_EnvioCanalBaln] PRIMARY KEY ([NumEnvio])
);

-- Versão da consolidação anual | Uma versão de consolidação do ano, corrente ou histórica.
CREATE TABLE [bal].[TB_ConsolAnualBaln] (
    [NumAno] smallint NOT NULL,
    [DatConsolidacao] datetime2(0) NOT NULL,
    [CodUsuario] varchar(100) NOT NULL,
    [CodOrigem] varchar(30) NOT NULL,
    [DesChaveLegado] varchar(100) NULL,
    [NumConsol] bigint IDENTITY(1,1) NOT NULL,
    [NumVersao] int NOT NULL,
    [FlgAtual] bit NOT NULL,
    [DesVersaoMotor] varchar(50) NULL,
    [SitConsolidacao] varchar(30) NOT NULL,
    [NumConsolAnterior] bigint NULL,
    CONSTRAINT [PK_bal_TB_ConsolAnualBaln] PRIMARY KEY ([NumConsol])
);

-- Consolidado do ponto | Um ponto por versão de consolidação, com indicadores e referência cadastral histórica.
CREATE TABLE [bal].[TB_ConsolPontoBaln] (
    [NumPontoMontr] int NOT NULL,
    [QtdColetas] int NULL,
    [ValPercentil95] decimal(20,10) NULL,
    [NumClassifOms] int NULL,
    [ValMediaGeom] decimal(20,10) NULL,
    [NumClassifAnual] int NULL,
    [NumConsolPonto] bigint IDENTITY(1,1) NOT NULL,
    [NumConsol] bigint NOT NULL,
    [NumPontoHist] bigint NULL,
    CONSTRAINT [PK_bal_TB_ConsolPontoBaln] PRIMARY KEY ([NumConsolPonto])
);

-- Frequência de classificação | Uma classificação por consolidado de ponto; categorias obtidas por agregação.
CREATE TABLE [bal].[TB_ConsolClassifBaln] (
    [NumConsolPonto] bigint NOT NULL,
    [NumClassif] int NOT NULL,
    [QtdOcorrencias] int NULL,
    [ValPercentual] decimal(7,4) NULL,
    CONSTRAINT [PK_bal_TB_ConsolClassifBaln] PRIMARY KEY ([NumConsolPonto], [NumClassif])
);

-- Indicador por abrangência | Uma área de município, UGRHI ou litoral por consolidação.
CREATE TABLE [bal].[TB_ConsolAreaBaln] (
    [NumConsol] bigint NOT NULL,
    [CodAbrangencia] varchar(20) NOT NULL,
    [NumMuncp] int NULL,
    [NUGRHI] tinyint NULL,
    [ValMediaGeom] decimal(20,10) NULL,
    [NumConsolArea] bigint IDENTITY(1,1) NOT NULL,
    CONSTRAINT [PK_bal_TB_ConsolAreaBaln] PRIMARY KEY ([NumConsolArea])
);

-- Evento de auditoria | Um evento imutável de ação, job ou integração.
CREATE TABLE [bal].[TB_LogBaln] (
    [CodUsuario] varchar(100) NULL,
    [DesFuncao] varchar(150) NOT NULL,
    [CodAcao] varchar(40) NOT NULL,
    [DatEvento] datetime2(0) NOT NULL,
    [DesValorAnterior] varchar(max) NULL,
    [SitIntegracao] varchar(30) NULL,
    [NumEvento] bigint IDENTITY(1,1) NOT NULL,
    [CodCorrelacao] uniqueidentifier NOT NULL,
    [DesObjeto] varchar(200) NULL,
    [DesChaveObjeto] varchar(200) NULL,
    [DesValorPosterior] nvarchar(max) NULL,
    CONSTRAINT [PK_bal_TB_LogBaln] PRIMARY KEY ([NumEvento])
);

-- Aviso operacional | Um aviso associado ao evento ou processamento que o originou.
CREATE TABLE [bal].[TB_AvisoBaln] (
    [DatAviso] datetime2(0) NOT NULL,
    [DesTipoAviso] varchar(100) NOT NULL,
    [DesMensagem] varchar(2000) NOT NULL,
    [NumAviso] bigint IDENTITY(1,1) NOT NULL,
    [NumEvento] bigint NULL,
    [NumLote] bigint NULL,
    CONSTRAINT [PK_bal_TB_AvisoBaln] PRIMARY KEY ([NumAviso])
);

-- Correspondência município UGRHI | Uma correspondência homologada e vigente entre identificadores distintos.
CREATE TABLE [bal].[TB_MuncpUgrhiBaln] (
    [NumCorrespondencia] bigint IDENTITY(1,1) NOT NULL,
    [NumMuncp] int NOT NULL,
    [NUGRHI] tinyint NOT NULL,
    [NumMuncpLegado] smallint NULL,
    [DatInicVignc] date NOT NULL,
    [DatFimVignc] date NULL,
    CONSTRAINT [PK_bal_TB_MuncpUgrhiBaln] PRIMARY KEY ([NumCorrespondencia])
);

-- Categoria de classificação | Uma categoria de qualidade e sua sigla.
CREATE TABLE [bal].[TB_CatgBaln] (
    [NumCategoria] int IDENTITY(1,1) NOT NULL,
    [DesCatg] varchar(40) NOT NULL,
    [SglCatg] varchar(2) NOT NULL,
    CONSTRAINT [PK_bal_TB_CatgBaln] PRIMARY KEY ([NumCategoria])
);

-- Versão do critério | Uma versão imutável de regra; um subtipo obrigatório por discriminador.
CREATE TABLE [bal].[TB_CritAplicBaln] (
    [NumCritAplic] bigint IDENTITY(1,1) NOT NULL,
    [CodTipoCriterio] varchar(20) NOT NULL,
    [DesVersaoRegra] varchar(50) NOT NULL,
    [DatRegistro] datetime2(0) NOT NULL,
    CONSTRAINT [PK_bal_TB_CritAplicBaln] PRIMARY KEY ([NumCritAplic])
);

-- Versão cadastral do ponto | Uma fotografia cadastral do ponto vigente em um intervalo; exceção histórica documentada.
CREATE TABLE [bal].[TB_PontoHistBaln] (
    [NumPontoHist] bigint IDENTITY(1,1) NOT NULL,
    [NumPontoMontr] int NOT NULL,
    [DesPontoMontr] varchar(100) NOT NULL,
    [GeoPontoMontr] geography NULL,
    [NumSitcoPontoMontr] tinyint NULL,
    [DatInicVignc] datetime2(0) NOT NULL,
    [DatFimVignc] datetime2(0) NULL,
    [DesEvidenciaOrigem] varchar(500) NULL,
    [NumPraia] int NOT NULL,
    [NumMuncp] int NOT NULL,
    [NUGRHI] tinyint NULL,
    [NumPerddMontr] tinyint NOT NULL,
    CONSTRAINT [PK_bal_TB_PontoHistBaln] PRIMARY KEY ([NumPontoHist])
);

-- Ocorrência incluída na planilha | Uma ocorrência incluída em uma versão de planilha.
CREATE TABLE [bal].[TB_PlanInfoSinalBaln] (
    [NumPlanilha] bigint NOT NULL,
    [NumInfoSinal] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_PlanInfoSinalBaln] PRIMARY KEY ([NumPlanilha], [NumInfoSinal])
);

-- Dependência de atividades | Uma atividade que depende de outra; ciclos proibidos na aplicação.
CREATE TABLE [bal].[TB_CheckDependBaln] (
    [NumAtividade] int NOT NULL,
    [NumAntecessora] int NOT NULL,
    CONSTRAINT [PK_bal_TB_CheckDependBaln] PRIMARY KEY ([NumAtividade], [NumAntecessora])
);

-- Entrega ao destinatário | Um destinatário por tentativa de envio de e-mail.
CREATE TABLE [bal].[TB_EnvioDestBaln] (
    [NumEntrega] bigint IDENTITY(1,1) NOT NULL,
    [NumEnvio] bigint NOT NULL,
    [NumCidadao] int NULL,
    [NumInstit] int NULL,
    [DesEmailEnviado] varchar(254) NOT NULL,
    [SitEntrega] varchar(30) NOT NULL,
    [DatConfirmacao] datetime2(0) NULL,
    [DesEvidencia] varchar(1024) NULL,
    CONSTRAINT [PK_bal_TB_EnvioDestBaln] PRIMARY KEY ([NumEntrega])
);

-- Fonte da consolidação | Um resultado ou classificação publicada usada em um consolidado de ponto.
CREATE TABLE [bal].[TB_ConsolFonteBaln] (
    [NumFonteConsol] bigint IDENTITY(1,1) NOT NULL,
    [NumConsolPonto] bigint NOT NULL,
    [NumResultado] bigint NULL,
    [NumResultadoConv] bigint NULL,
    [NumBoletim] bigint NULL,
    [NumPontoMontr] int NULL,
    CONSTRAINT [PK_bal_TB_ConsolFonteBaln] PRIMARY KEY ([NumFonteConsol])
);

-- Critério usado na consolidação | Uma versão de critério utilizada por consolidado de ponto.
CREATE TABLE [bal].[TB_ConsolCritBaln] (
    [NumConsolPonto] bigint NOT NULL,
    [NumCritAplic] bigint NOT NULL,
    CONSTRAINT [PK_bal_TB_ConsolCritBaln] PRIMARY KEY ([NumConsolPonto], [NumCritAplic])
);
CREATE UNIQUE INDEX [IX_001_bal_TB_PontoBaln] ON [bal].[TB_PontoBaln] ([NumPraia], [NumMuncp], [NumSeqncPonto]);
CREATE UNIQUE INDEX [IX_002_bal_TB_PontoGrupoBaln] ON [bal].[TB_PontoGrupoBaln] ([NumPontoMontr], [NumGrupoPonto]) WHERE [DatFimVignc] IS NULL;
CREATE UNIQUE INDEX [IX_003_bal_TB_MuncpUgrhiBaln] ON [bal].[TB_MuncpUgrhiBaln] ([NumMuncp]) WHERE [DatFimVignc] IS NULL;
CREATE UNIQUE INDEX [IX_004_bal_TB_LoteBaln] ON [bal].[TB_LoteBaln] ([CodCorrelacao]);
CREATE UNIQUE INDEX [IX_005_bal_TB_StageBaln] ON [bal].[TB_StageBaln] ([NumLote], [CodRegistroOrigem]) WHERE [CodRegistroOrigem] IS NOT NULL;
CREATE UNIQUE INDEX [IX_006_bal_TB_ResltBaln] ON [bal].[TB_ResltBaln] ([NumAmost], [HexParmt]);
CREATE UNIQUE INDEX [IX_007_bal_TB_ResltConvBaln] ON [bal].[TB_ResltConvBaln] ([NumAmostConv], [HexParmt]);
CREATE UNIQUE INDEX [IX_008_bal_TB_MemCalclBaln] ON [bal].[TB_MemCalclBaln] ([NumExecCalcl], [HexParmt], [NumOrdem]);
CREATE UNIQUE INDEX [IX_009_bal_TB_PontoHistBaln] ON [bal].[TB_PontoHistBaln] ([NumPontoMontr]) WHERE [DatFimVignc] IS NULL;
CREATE UNIQUE INDEX [IX_010_bal_TB_PlanTrocaBaln] ON [bal].[TB_PlanTrocaBaln] ([NumBoletim], [NumOperador], [NumVersao]);
CREATE UNIQUE INDEX [IX_011_bal_TB_PublicBaln] ON [bal].[TB_PublicBaln] ([CodCorrelacao]);
CREATE UNIQUE INDEX [IX_012_bal_TB_EnvioCanalBaln] ON [bal].[TB_EnvioCanalBaln] ([NumBoletim], [NumCanal], [NumTentativa]);
CREATE UNIQUE INDEX [IX_013_bal_TB_EnvioCanalBaln] ON [bal].[TB_EnvioCanalBaln] ([CodIdempotencia]);
CREATE UNIQUE INDEX [IX_014_bal_TB_ConsolAnualBaln] ON [bal].[TB_ConsolAnualBaln] ([NumAno], [NumVersao]);
CREATE UNIQUE INDEX [IX_015_bal_TB_ConsolAnualBaln] ON [bal].[TB_ConsolAnualBaln] ([NumAno]) WHERE [FlgAtual] = 1;
CREATE UNIQUE INDEX [IX_016_bal_TB_ConsolPontoBaln] ON [bal].[TB_ConsolPontoBaln] ([NumConsol], [NumPontoMontr]);
CREATE UNIQUE INDEX [IX_017_bal_TB_ConsolAreaBaln] ON [bal].[TB_ConsolAreaBaln] ([NumConsol], [CodAbrangencia], [NumMuncp], [NUGRHI]);
CREATE INDEX [IX_018_bal_TB_LogBaln] ON [bal].[TB_LogBaln] ([DatEvento]);
CREATE INDEX [IX_019_bal_TB_LogBaln] ON [bal].[TB_LogBaln] ([CodCorrelacao]);
CREATE INDEX [IX_020_bal_TB_AvisoBaln] ON [bal].[TB_AvisoBaln] ([DatAviso]);
CREATE UNIQUE INDEX [IX_021_bal_TB_StageBaln] ON [bal].[TB_StageBaln] ([NumStage], [NumLote]);
CREATE UNIQUE INDEX [IX_022_bal_TB_LoteEtapaBaln] ON [bal].[TB_LoteEtapaBaln] ([NumLoteEtapa], [NumLote]);
CREATE UNIQUE INDEX [IX_023_bal_TB_ExecCalclBaln] ON [bal].[TB_ExecCalclBaln] ([NumExecCalcl], [NumBoletim], [NumPontoMontr]);
CREATE INDEX [IX_024_bal_TB_AmostBaln] ON [bal].[TB_AmostBaln] ([NumPontoMontr], [DatColeta]);
CREATE INDEX [IX_025_bal_TB_AmostConvBaln] ON [bal].[TB_AmostConvBaln] ([NumPontoMontr], [DatColeta]);
CREATE INDEX [IX_026_bal_TB_BoletimBaln] ON [bal].[TB_BoletimBaln] ([DatPublicacao], [NumTipoBoletim]);
CREATE INDEX [IX_027_bal_TB_PublicBaln] ON [bal].[TB_PublicBaln] ([SitPublicacao], [DatProgramada]);
CREATE INDEX [IX_028_bal_TB_EstoqSinalBaln] ON [bal].[TB_EstoqSinalBaln] ([NumOperador], [DatAtualizacao]);
CREATE INDEX [IX_029_bal_TB_StageBaln] ON [bal].[TB_StageBaln] ([NumLote]);
CREATE INDEX [IX_030_bal_TB_InconsBaln] ON [bal].[TB_InconsBaln] ([NumLote], [NumStage]);
CREATE INDEX [IX_031_bal_TB_MuncpUgrhiBaln] ON [bal].[TB_MuncpUgrhiBaln] ([NUGRHI]);
CREATE INDEX [IX_032_bal_TB_PontoBaln] ON [bal].[TB_PontoBaln] ([NumPerddMontr]);
CREATE INDEX [IX_033_bal_TB_PraiaMuncpBaln] ON [bal].[TB_PraiaMuncpBaln] ([NumMuncp]);
CREATE INDEX [IX_034_bal_TB_PontoGrupoBaln] ON [bal].[TB_PontoGrupoBaln] ([NumGrupoPonto]);
CREATE INDEX [IX_035_bal_TB_LabConvBaln] ON [bal].[TB_LabConvBaln] ([NumMuncp]);
CREATE INDEX [IX_036_bal_TB_CidadaoBaln] ON [bal].[TB_CidadaoBaln] ([NumMuncp]);
CREATE INDEX [IX_037_bal_TB_InstitBaln] ON [bal].[TB_InstitBaln] ([NumMuncp]);
CREATE INDEX [IX_038_bal_TB_ClassifBaln] ON [bal].[TB_ClassifBaln] ([NumCategoria]);
CREATE INDEX [IX_039_bal_TB_PadroMensBaln] ON [bal].[TB_PadroMensBaln] ([HexParmt]);
CREATE INDEX [IX_040_bal_TB_PadroMensBaln] ON [bal].[TB_PadroMensBaln] ([NumUniddMedda]);
CREATE INDEX [IX_041_bal_TB_PadroMensBaln] ON [bal].[TB_PadroMensBaln] ([NumClassif]);
CREATE INDEX [IX_042_bal_TB_PadroSemBaln] ON [bal].[TB_PadroSemBaln] ([HexParmt]);
CREATE INDEX [IX_043_bal_TB_PadroSemBaln] ON [bal].[TB_PadroSemBaln] ([NumUniddMedda]);
CREATE INDEX [IX_044_bal_TB_PadroSemBaln] ON [bal].[TB_PadroSemBaln] ([NumClassif]);
CREATE INDEX [IX_045_bal_TB_CritOmsBaln] ON [bal].[TB_CritOmsBaln] ([HexParmt]);
CREATE INDEX [IX_046_bal_TB_CritOmsBaln] ON [bal].[TB_CritOmsBaln] ([NumUniddMedda]);
CREATE INDEX [IX_047_bal_TB_CritOmsBaln] ON [bal].[TB_CritOmsBaln] ([NumClassifOms]);
CREATE INDEX [IX_048_bal_TB_CritAnMensBaln] ON [bal].[TB_CritAnMensBaln] ([HexParmt]);
CREATE INDEX [IX_049_bal_TB_CritAnMensBaln] ON [bal].[TB_CritAnMensBaln] ([NumUniddMedda]);
CREATE INDEX [IX_050_bal_TB_CritAnMensBaln] ON [bal].[TB_CritAnMensBaln] ([NumClassifAnual]);
CREATE INDEX [IX_051_bal_TB_CritAnSemBaln] ON [bal].[TB_CritAnSemBaln] ([NumClassif]);
CREATE INDEX [IX_052_bal_TB_CritAnSemBaln] ON [bal].[TB_CritAnSemBaln] ([NumClassifAnual]);
CREATE INDEX [IX_053_bal_TB_ConvrUnidBaln] ON [bal].[TB_ConvrUnidBaln] ([HexParmt]);
CREATE INDEX [IX_054_bal_TB_ConvrUnidBaln] ON [bal].[TB_ConvrUnidBaln] ([NumUnidOrigem]);
CREATE INDEX [IX_055_bal_TB_ConvrUnidBaln] ON [bal].[TB_ConvrUnidBaln] ([NumUnidDestino]);
CREATE INDEX [IX_056_bal_TB_LoteEtapaBaln] ON [bal].[TB_LoteEtapaBaln] ([NumLote]);
CREATE INDEX [IX_057_bal_TB_InconsBaln] ON [bal].[TB_InconsBaln] ([NumIncons]);
CREATE INDEX [IX_058_bal_TB_AmostBaln] ON [bal].[TB_AmostBaln] ([NumAmostAnterior]);
CREATE INDEX [IX_059_bal_TB_AmostConvBaln] ON [bal].[TB_AmostConvBaln] ([NumAmostConvAnterior]);
CREATE INDEX [IX_060_bal_TB_AmostBaln] ON [bal].[TB_AmostBaln] ([NumLabrt]);
CREATE INDEX [IX_061_bal_TB_AmostBaln] ON [bal].[TB_AmostBaln] ([CodTipoColeta]);
CREATE INDEX [IX_062_bal_TB_AmostConvBaln] ON [bal].[TB_AmostConvBaln] ([NumLabConv]);
CREATE INDEX [IX_063_bal_TB_ResltBaln] ON [bal].[TB_ResltBaln] ([HexParmt]);
CREATE INDEX [IX_064_bal_TB_ResltBaln] ON [bal].[TB_ResltBaln] ([NumUniddMedda]);
CREATE INDEX [IX_065_bal_TB_ResltBaln] ON [bal].[TB_ResltBaln] ([NumConversao]);
CREATE INDEX [IX_066_bal_TB_ResltBaln] ON [bal].[TB_ResltBaln] ([NumUnidOriginal]);
CREATE INDEX [IX_067_bal_TB_ResltConvBaln] ON [bal].[TB_ResltConvBaln] ([HexParmt]);
CREATE INDEX [IX_068_bal_TB_ResltConvBaln] ON [bal].[TB_ResltConvBaln] ([NumUniddMedda]);
CREATE INDEX [IX_069_bal_TB_ResltConvBaln] ON [bal].[TB_ResltConvBaln] ([NumConversao]);
CREATE INDEX [IX_070_bal_TB_ResltConvBaln] ON [bal].[TB_ResltConvBaln] ([NumUnidOriginal]);
CREATE INDEX [IX_071_bal_TB_ResltBaln] ON [bal].[TB_ResltBaln] ([NumStage]);
CREATE INDEX [IX_072_bal_TB_LaudoAnexoBaln] ON [bal].[TB_LaudoAnexoBaln] ([NumArquivo]);
CREATE INDEX [IX_073_bal_TB_BoletimBaln] ON [bal].[TB_BoletimBaln] ([NumTipoBoletim]);
CREATE INDEX [IX_074_bal_TB_BoletimBaln] ON [bal].[TB_BoletimBaln] ([NumBoletimAnt]);
CREATE INDEX [IX_075_bal_TB_BoletimBaln] ON [bal].[TB_BoletimBaln] ([NumArquivoPdf]);
CREATE INDEX [IX_076_bal_TB_ExecCalclBaln] ON [bal].[TB_ExecCalclBaln] ([NumBoletim]);
CREATE INDEX [IX_077_bal_TB_ExecCalclBaln] ON [bal].[TB_ExecCalclBaln] ([NumPontoMontr]);
CREATE INDEX [IX_078_bal_TB_MemCalclBaln] ON [bal].[TB_MemCalclBaln] ([NumResultado]);
CREATE INDEX [IX_079_bal_TB_MemCalclBaln] ON [bal].[TB_MemCalclBaln] ([NumResultadoConv]);
CREATE INDEX [IX_080_bal_TB_MemCalclBaln] ON [bal].[TB_MemCalclBaln] ([NumCritAplic]);
CREATE INDEX [IX_081_bal_TB_MemCalclBaln] ON [bal].[TB_MemCalclBaln] ([HexParmt]);
CREATE INDEX [IX_082_bal_TB_BoletimPontoBaln] ON [bal].[TB_BoletimPontoBaln] ([NumPontoMontr]);
CREATE INDEX [IX_083_bal_TB_BoletimPontoBaln] ON [bal].[TB_BoletimPontoBaln] ([NumClassif]);
CREATE INDEX [IX_084_bal_TB_BoletimPontoBaln] ON [bal].[TB_BoletimPontoBaln] ([NumBoletimOrigem]);
CREATE INDEX [IX_085_bal_TB_RevBoletimBaln] ON [bal].[TB_RevBoletimBaln] ([NumBoletim]);
CREATE INDEX [IX_086_bal_TB_PontoHistBaln] ON [bal].[TB_PontoHistBaln] ([NumPraia]);
CREATE INDEX [IX_087_bal_TB_PontoHistBaln] ON [bal].[TB_PontoHistBaln] ([NumMuncp]);
CREATE INDEX [IX_088_bal_TB_PontoHistBaln] ON [bal].[TB_PontoHistBaln] ([NUGRHI]);
CREATE INDEX [IX_089_bal_TB_PontoHistBaln] ON [bal].[TB_PontoHistBaln] ([NumPerddMontr]);
CREATE INDEX [IX_090_bal_TB_BoletimPontoBaln] ON [bal].[TB_BoletimPontoBaln] ([NumPontoHist]);
CREATE INDEX [IX_091_bal_TB_LimEstoqBaln] ON [bal].[TB_LimEstoqBaln] ([NumOperador]);
CREATE INDEX [IX_092_bal_TB_PlanTrocaBaln] ON [bal].[TB_PlanTrocaBaln] ([NumOperador]);
CREATE INDEX [IX_093_bal_TB_InfoSinalBaln] ON [bal].[TB_InfoSinalBaln] ([NumPontoMontr]);
CREATE INDEX [IX_094_bal_TB_ItemTrocaBaln] ON [bal].[TB_ItemTrocaBaln] ([NumPontoMontr]);
CREATE INDEX [IX_095_bal_TB_PlanInfoSinalBaln] ON [bal].[TB_PlanInfoSinalBaln] ([NumInfoSinal]);
CREATE INDEX [IX_096_bal_TB_CheckExecBaln] ON [bal].[TB_CheckExecBaln] ([NumAtividade]);
CREATE INDEX [IX_097_bal_TB_CheckDependBaln] ON [bal].[TB_CheckDependBaln] ([NumAntecessora]);
CREATE INDEX [IX_098_bal_TB_PublicBaln] ON [bal].[TB_PublicBaln] ([NumBoletim]);
CREATE INDEX [IX_099_bal_TB_EnvioCanalBaln] ON [bal].[TB_EnvioCanalBaln] ([NumCanal]);
CREATE INDEX [IX_100_bal_TB_EnvioDestBaln] ON [bal].[TB_EnvioDestBaln] ([NumEnvio]);
CREATE INDEX [IX_101_bal_TB_EnvioDestBaln] ON [bal].[TB_EnvioDestBaln] ([NumCidadao]);
CREATE INDEX [IX_102_bal_TB_EnvioDestBaln] ON [bal].[TB_EnvioDestBaln] ([NumInstit]);
CREATE INDEX [IX_103_bal_TB_ConsolAnualBaln] ON [bal].[TB_ConsolAnualBaln] ([NumConsolAnterior]);
CREATE INDEX [IX_104_bal_TB_ConsolPontoBaln] ON [bal].[TB_ConsolPontoBaln] ([NumPontoMontr]);
CREATE INDEX [IX_105_bal_TB_ConsolPontoBaln] ON [bal].[TB_ConsolPontoBaln] ([NumPontoHist]);
CREATE INDEX [IX_106_bal_TB_ConsolPontoBaln] ON [bal].[TB_ConsolPontoBaln] ([NumClassifOms]);
CREATE INDEX [IX_107_bal_TB_ConsolPontoBaln] ON [bal].[TB_ConsolPontoBaln] ([NumClassifAnual]);
CREATE INDEX [IX_108_bal_TB_ConsolClassifBaln] ON [bal].[TB_ConsolClassifBaln] ([NumClassif]);
CREATE INDEX [IX_109_bal_TB_ConsolAreaBaln] ON [bal].[TB_ConsolAreaBaln] ([NumMuncp]);
CREATE INDEX [IX_110_bal_TB_ConsolAreaBaln] ON [bal].[TB_ConsolAreaBaln] ([NUGRHI]);
CREATE INDEX [IX_111_bal_TB_ConsolFonteBaln] ON [bal].[TB_ConsolFonteBaln] ([NumConsolPonto]);
CREATE INDEX [IX_112_bal_TB_ConsolFonteBaln] ON [bal].[TB_ConsolFonteBaln] ([NumResultado]);
CREATE INDEX [IX_113_bal_TB_ConsolFonteBaln] ON [bal].[TB_ConsolFonteBaln] ([NumResultadoConv]);
CREATE INDEX [IX_114_bal_TB_ConsolFonteBaln] ON [bal].[TB_ConsolFonteBaln] ([NumBoletim], [NumPontoMontr]);
CREATE INDEX [IX_115_bal_TB_ConsolCritBaln] ON [bal].[TB_ConsolCritBaln] ([NumCritAplic]);
CREATE INDEX [IX_116_bal_TB_AvisoBaln] ON [bal].[TB_AvisoBaln] ([NumEvento]);
CREATE INDEX [IX_117_bal_TB_AvisoBaln] ON [bal].[TB_AvisoBaln] ([NumLote]);
CREATE INDEX [IX_118_bal_TB_InconsBaln] ON [bal].[TB_InconsBaln] ([NumStage], [NumLote]);
CREATE INDEX [IX_119_bal_TB_InconsBaln] ON [bal].[TB_InconsBaln] ([NumLoteEtapa], [NumLote]);
CREATE INDEX [IX_120_bal_TB_BoletimPontoBaln] ON [bal].[TB_BoletimPontoBaln] ([NumExecCalcl], [NumBoletim], [NumPontoMontr]);
ALTER TABLE [bal].[TB_PraiaMuncpBaln] ADD CONSTRAINT [FK_001_bal_TB_PraiaMuncpBaln] FOREIGN KEY ([NumPraia]) REFERENCES [bal].[TB_DicnrPraia] ([NumPraia]);
ALTER TABLE [bal].[TB_PontoBaln] ADD CONSTRAINT [FK_002_bal_TB_PontoBaln] FOREIGN KEY ([NumPraia], [NumMuncp]) REFERENCES [bal].[TB_PraiaMuncpBaln] ([NumPraia], [NumMuncp]);
ALTER TABLE [bal].[TB_PontoGrupoBaln] ADD CONSTRAINT [FK_003_bal_TB_PontoGrupoBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_PontoGrupoBaln] ADD CONSTRAINT [FK_004_bal_TB_PontoGrupoBaln] FOREIGN KEY ([NumGrupoPonto]) REFERENCES [bal].[TB_GrupoPontoBaln] ([NumGrupoPonto]);
ALTER TABLE [bal].[TB_DiaColetaVinclBaln] ADD CONSTRAINT [FK_005_bal_TB_DiaColetaVinclBaln] FOREIGN KEY ([NumVinculo]) REFERENCES [bal].[TB_PontoGrupoBaln] ([NumVinculo]);
ALTER TABLE [bal].[TB_DiaColetaLabBaln] ADD CONSTRAINT [FK_006_bal_TB_DiaColetaLabBaln] FOREIGN KEY ([NumLabConv]) REFERENCES [bal].[TB_LabConvBaln] ([NumLabConv]);
ALTER TABLE [bal].[TB_EmailOperBaln] ADD CONSTRAINT [FK_007_bal_TB_EmailOperBaln] FOREIGN KEY ([NumOperador]) REFERENCES [bal].[TB_OperBandBaln] ([NumOperador]);
ALTER TABLE [bal].[TB_ClassifBaln] ADD CONSTRAINT [FK_008_bal_TB_ClassifBaln] FOREIGN KEY ([NumCategoria]) REFERENCES [bal].[TB_CatgBaln] ([NumCategoria]);
ALTER TABLE [bal].[TB_PadroMensBaln] ADD CONSTRAINT [FK_009_bal_TB_PadroMensBaln] FOREIGN KEY ([NumCritAplic]) REFERENCES [bal].[TB_CritAplicBaln] ([NumCritAplic]);
ALTER TABLE [bal].[TB_PadroMensBaln] ADD CONSTRAINT [FK_010_bal_TB_PadroMensBaln] FOREIGN KEY ([NumClassif]) REFERENCES [bal].[TB_ClassifBaln] ([NumClassif]);
ALTER TABLE [bal].[TB_PadroSemBaln] ADD CONSTRAINT [FK_011_bal_TB_PadroSemBaln] FOREIGN KEY ([NumCritAplic]) REFERENCES [bal].[TB_CritAplicBaln] ([NumCritAplic]);
ALTER TABLE [bal].[TB_PadroSemBaln] ADD CONSTRAINT [FK_012_bal_TB_PadroSemBaln] FOREIGN KEY ([NumClassif]) REFERENCES [bal].[TB_ClassifBaln] ([NumClassif]);
ALTER TABLE [bal].[TB_CritOmsBaln] ADD CONSTRAINT [FK_013_bal_TB_CritOmsBaln] FOREIGN KEY ([NumCritAplic]) REFERENCES [bal].[TB_CritAplicBaln] ([NumCritAplic]);
ALTER TABLE [bal].[TB_CritOmsBaln] ADD CONSTRAINT [FK_014_bal_TB_CritOmsBaln] FOREIGN KEY ([NumClassifOms]) REFERENCES [bal].[TB_ClassifOmsBaln] ([NumClassifOms]);
ALTER TABLE [bal].[TB_CritAnMensBaln] ADD CONSTRAINT [FK_015_bal_TB_CritAnMensBaln] FOREIGN KEY ([NumCritAplic]) REFERENCES [bal].[TB_CritAplicBaln] ([NumCritAplic]);
ALTER TABLE [bal].[TB_CritAnMensBaln] ADD CONSTRAINT [FK_016_bal_TB_CritAnMensBaln] FOREIGN KEY ([NumClassifAnual]) REFERENCES [bal].[TB_ClassifAnualBaln] ([NumClassifAnual]);
ALTER TABLE [bal].[TB_CritAnSemBaln] ADD CONSTRAINT [FK_017_bal_TB_CritAnSemBaln] FOREIGN KEY ([NumCritAplic]) REFERENCES [bal].[TB_CritAplicBaln] ([NumCritAplic]);
ALTER TABLE [bal].[TB_CritAnSemBaln] ADD CONSTRAINT [FK_018_bal_TB_CritAnSemBaln] FOREIGN KEY ([NumClassif]) REFERENCES [bal].[TB_ClassifBaln] ([NumClassif]);
ALTER TABLE [bal].[TB_CritAnSemBaln] ADD CONSTRAINT [FK_019_bal_TB_CritAnSemBaln] FOREIGN KEY ([NumClassifAnual]) REFERENCES [bal].[TB_ClassifAnualBaln] ([NumClassifAnual]);
ALTER TABLE [bal].[TB_LoteEtapaBaln] ADD CONSTRAINT [FK_020_bal_TB_LoteEtapaBaln] FOREIGN KEY ([NumLote]) REFERENCES [bal].[TB_LoteBaln] ([NumLote]);
ALTER TABLE [bal].[TB_StageBaln] ADD CONSTRAINT [FK_021_bal_TB_StageBaln] FOREIGN KEY ([NumLote]) REFERENCES [bal].[TB_LoteBaln] ([NumLote]);
ALTER TABLE [bal].[TB_InconsBaln] ADD CONSTRAINT [FK_022_bal_TB_InconsBaln] FOREIGN KEY ([NumLote]) REFERENCES [bal].[TB_LoteBaln] ([NumLote]);
ALTER TABLE [bal].[TB_InconsBaln] ADD CONSTRAINT [FK_023_bal_TB_InconsBaln] FOREIGN KEY ([NumIncons]) REFERENCES [bal].[TB_DicnrInconsBaln] ([NumIncons]);
ALTER TABLE [bal].[TB_AmostBaln] ADD CONSTRAINT [FK_024_bal_TB_AmostBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_AmostBaln] ADD CONSTRAINT [FK_025_bal_TB_AmostBaln] FOREIGN KEY ([NumAmostAnterior]) REFERENCES [bal].[TB_AmostBaln] ([NumAmost]);
ALTER TABLE [bal].[TB_AmostConvBaln] ADD CONSTRAINT [FK_026_bal_TB_AmostConvBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_AmostConvBaln] ADD CONSTRAINT [FK_027_bal_TB_AmostConvBaln] FOREIGN KEY ([NumAmostConvAnterior]) REFERENCES [bal].[TB_AmostConvBaln] ([NumAmostConv]);
ALTER TABLE [bal].[TB_AmostBaln] ADD CONSTRAINT [FK_028_bal_TB_AmostBaln] FOREIGN KEY ([CodTipoColeta]) REFERENCES [bal].[TB_TipoColetaBaln] ([CodTipoColeta]);
ALTER TABLE [bal].[TB_AmostConvBaln] ADD CONSTRAINT [FK_029_bal_TB_AmostConvBaln] FOREIGN KEY ([NumLabConv]) REFERENCES [bal].[TB_LabConvBaln] ([NumLabConv]);
ALTER TABLE [bal].[TB_ResltBaln] ADD CONSTRAINT [FK_030_bal_TB_ResltBaln] FOREIGN KEY ([NumAmost]) REFERENCES [bal].[TB_AmostBaln] ([NumAmost]);
ALTER TABLE [bal].[TB_ResltBaln] ADD CONSTRAINT [FK_031_bal_TB_ResltBaln] FOREIGN KEY ([NumConversao]) REFERENCES [bal].[TB_ConvrUnidBaln] ([NumConversao]);
ALTER TABLE [bal].[TB_ResltConvBaln] ADD CONSTRAINT [FK_032_bal_TB_ResltConvBaln] FOREIGN KEY ([NumAmostConv]) REFERENCES [bal].[TB_AmostConvBaln] ([NumAmostConv]);
ALTER TABLE [bal].[TB_ResltConvBaln] ADD CONSTRAINT [FK_033_bal_TB_ResltConvBaln] FOREIGN KEY ([NumConversao]) REFERENCES [bal].[TB_ConvrUnidBaln] ([NumConversao]);
ALTER TABLE [bal].[TB_ResltBaln] ADD CONSTRAINT [FK_034_bal_TB_ResltBaln] FOREIGN KEY ([NumStage]) REFERENCES [bal].[TB_StageBaln] ([NumStage]);
ALTER TABLE [bal].[TB_LaudoAnexoBaln] ADD CONSTRAINT [FK_035_bal_TB_LaudoAnexoBaln] FOREIGN KEY ([NumAmostConv]) REFERENCES [bal].[TB_AmostConvBaln] ([NumAmostConv]);
ALTER TABLE [bal].[TB_LaudoAnexoBaln] ADD CONSTRAINT [FK_036_bal_TB_LaudoAnexoBaln] FOREIGN KEY ([NumArquivo]) REFERENCES [bal].[TB_ArquivoBaln] ([NumArquivo]);
ALTER TABLE [bal].[TB_BoletimBaln] ADD CONSTRAINT [FK_037_bal_TB_BoletimBaln] FOREIGN KEY ([NumTipoBoletim]) REFERENCES [bal].[TB_TipoBoletimBaln] ([NumTipoBoletim]);
ALTER TABLE [bal].[TB_BoletimBaln] ADD CONSTRAINT [FK_038_bal_TB_BoletimBaln] FOREIGN KEY ([NumBoletimAnt]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_BoletimBaln] ADD CONSTRAINT [FK_039_bal_TB_BoletimBaln] FOREIGN KEY ([NumArquivoPdf]) REFERENCES [bal].[TB_ArquivoBaln] ([NumArquivo]);
ALTER TABLE [bal].[TB_ExecCalclBaln] ADD CONSTRAINT [FK_040_bal_TB_ExecCalclBaln] FOREIGN KEY ([NumBoletim]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_ExecCalclBaln] ADD CONSTRAINT [FK_041_bal_TB_ExecCalclBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_MemCalclBaln] ADD CONSTRAINT [FK_042_bal_TB_MemCalclBaln] FOREIGN KEY ([NumExecCalcl]) REFERENCES [bal].[TB_ExecCalclBaln] ([NumExecCalcl]);
ALTER TABLE [bal].[TB_MemCalclBaln] ADD CONSTRAINT [FK_043_bal_TB_MemCalclBaln] FOREIGN KEY ([NumResultado]) REFERENCES [bal].[TB_ResltBaln] ([NumResultado]);
ALTER TABLE [bal].[TB_MemCalclBaln] ADD CONSTRAINT [FK_044_bal_TB_MemCalclBaln] FOREIGN KEY ([NumResultadoConv]) REFERENCES [bal].[TB_ResltConvBaln] ([NumResultadoConv]);
ALTER TABLE [bal].[TB_MemCalclBaln] ADD CONSTRAINT [FK_045_bal_TB_MemCalclBaln] FOREIGN KEY ([NumCritAplic]) REFERENCES [bal].[TB_CritAplicBaln] ([NumCritAplic]);
ALTER TABLE [bal].[TB_BoletimPontoBaln] ADD CONSTRAINT [FK_046_bal_TB_BoletimPontoBaln] FOREIGN KEY ([NumBoletim]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_BoletimPontoBaln] ADD CONSTRAINT [FK_047_bal_TB_BoletimPontoBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_BoletimPontoBaln] ADD CONSTRAINT [FK_048_bal_TB_BoletimPontoBaln] FOREIGN KEY ([NumClassif]) REFERENCES [bal].[TB_ClassifBaln] ([NumClassif]);
ALTER TABLE [bal].[TB_BoletimPontoBaln] ADD CONSTRAINT [FK_049_bal_TB_BoletimPontoBaln] FOREIGN KEY ([NumBoletimOrigem]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_RevBoletimBaln] ADD CONSTRAINT [FK_050_bal_TB_RevBoletimBaln] FOREIGN KEY ([NumBoletim]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_PontoHistBaln] ADD CONSTRAINT [FK_051_bal_TB_PontoHistBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_PontoHistBaln] ADD CONSTRAINT [FK_052_bal_TB_PontoHistBaln] FOREIGN KEY ([NumPraia]) REFERENCES [bal].[TB_DicnrPraia] ([NumPraia]);
ALTER TABLE [bal].[TB_BoletimPontoBaln] ADD CONSTRAINT [FK_053_bal_TB_BoletimPontoBaln] FOREIGN KEY ([NumPontoHist]) REFERENCES [bal].[TB_PontoHistBaln] ([NumPontoHist]);
ALTER TABLE [bal].[TB_EstoqSinalBaln] ADD CONSTRAINT [FK_054_bal_TB_EstoqSinalBaln] FOREIGN KEY ([NumOperador]) REFERENCES [bal].[TB_OperBandBaln] ([NumOperador]);
ALTER TABLE [bal].[TB_LimEstoqBaln] ADD CONSTRAINT [FK_055_bal_TB_LimEstoqBaln] FOREIGN KEY ([NumOperador]) REFERENCES [bal].[TB_OperBandBaln] ([NumOperador]);
ALTER TABLE [bal].[TB_PlanTrocaBaln] ADD CONSTRAINT [FK_056_bal_TB_PlanTrocaBaln] FOREIGN KEY ([NumOperador]) REFERENCES [bal].[TB_OperBandBaln] ([NumOperador]);
ALTER TABLE [bal].[TB_InfoSinalBaln] ADD CONSTRAINT [FK_057_bal_TB_InfoSinalBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_PlanTrocaBaln] ADD CONSTRAINT [FK_058_bal_TB_PlanTrocaBaln] FOREIGN KEY ([NumBoletim]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_ItemTrocaBaln] ADD CONSTRAINT [FK_059_bal_TB_ItemTrocaBaln] FOREIGN KEY ([NumPlanilha]) REFERENCES [bal].[TB_PlanTrocaBaln] ([NumPlanilha]);
ALTER TABLE [bal].[TB_ItemTrocaBaln] ADD CONSTRAINT [FK_060_bal_TB_ItemTrocaBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_PlanInfoSinalBaln] ADD CONSTRAINT [FK_061_bal_TB_PlanInfoSinalBaln] FOREIGN KEY ([NumPlanilha]) REFERENCES [bal].[TB_PlanTrocaBaln] ([NumPlanilha]);
ALTER TABLE [bal].[TB_PlanInfoSinalBaln] ADD CONSTRAINT [FK_062_bal_TB_PlanInfoSinalBaln] FOREIGN KEY ([NumInfoSinal]) REFERENCES [bal].[TB_InfoSinalBaln] ([NumInfoSinal]);
ALTER TABLE [bal].[TB_CheckExecBaln] ADD CONSTRAINT [FK_063_bal_TB_CheckExecBaln] FOREIGN KEY ([NumBoletim]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_CheckExecBaln] ADD CONSTRAINT [FK_064_bal_TB_CheckExecBaln] FOREIGN KEY ([NumAtividade]) REFERENCES [bal].[TB_CheckAtivBaln] ([NumAtividade]);
ALTER TABLE [bal].[TB_CheckDependBaln] ADD CONSTRAINT [FK_065_bal_TB_CheckDependBaln] FOREIGN KEY ([NumAtividade]) REFERENCES [bal].[TB_CheckAtivBaln] ([NumAtividade]);
ALTER TABLE [bal].[TB_CheckDependBaln] ADD CONSTRAINT [FK_066_bal_TB_CheckDependBaln] FOREIGN KEY ([NumAntecessora]) REFERENCES [bal].[TB_CheckAtivBaln] ([NumAtividade]);
ALTER TABLE [bal].[TB_PublicBaln] ADD CONSTRAINT [FK_067_bal_TB_PublicBaln] FOREIGN KEY ([NumBoletim]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_EnvioCanalBaln] ADD CONSTRAINT [FK_068_bal_TB_EnvioCanalBaln] FOREIGN KEY ([NumBoletim]) REFERENCES [bal].[TB_BoletimBaln] ([NumBoletim]);
ALTER TABLE [bal].[TB_EnvioCanalBaln] ADD CONSTRAINT [FK_069_bal_TB_EnvioCanalBaln] FOREIGN KEY ([NumCanal]) REFERENCES [bal].[TB_CanalBaln] ([NumCanal]);
ALTER TABLE [bal].[TB_EnvioDestBaln] ADD CONSTRAINT [FK_070_bal_TB_EnvioDestBaln] FOREIGN KEY ([NumEnvio]) REFERENCES [bal].[TB_EnvioCanalBaln] ([NumEnvio]);
ALTER TABLE [bal].[TB_EnvioDestBaln] ADD CONSTRAINT [FK_071_bal_TB_EnvioDestBaln] FOREIGN KEY ([NumCidadao]) REFERENCES [bal].[TB_CidadaoBaln] ([NumCidadao]);
ALTER TABLE [bal].[TB_EnvioDestBaln] ADD CONSTRAINT [FK_072_bal_TB_EnvioDestBaln] FOREIGN KEY ([NumInstit]) REFERENCES [bal].[TB_InstitBaln] ([NumInstit]);
ALTER TABLE [bal].[TB_ConsolAnualBaln] ADD CONSTRAINT [FK_073_bal_TB_ConsolAnualBaln] FOREIGN KEY ([NumConsolAnterior]) REFERENCES [bal].[TB_ConsolAnualBaln] ([NumConsol]);
ALTER TABLE [bal].[TB_ConsolPontoBaln] ADD CONSTRAINT [FK_074_bal_TB_ConsolPontoBaln] FOREIGN KEY ([NumConsol]) REFERENCES [bal].[TB_ConsolAnualBaln] ([NumConsol]);
ALTER TABLE [bal].[TB_ConsolPontoBaln] ADD CONSTRAINT [FK_075_bal_TB_ConsolPontoBaln] FOREIGN KEY ([NumPontoMontr]) REFERENCES [bal].[TB_PontoBaln] ([NumPontoMontr]);
ALTER TABLE [bal].[TB_ConsolPontoBaln] ADD CONSTRAINT [FK_076_bal_TB_ConsolPontoBaln] FOREIGN KEY ([NumPontoHist]) REFERENCES [bal].[TB_PontoHistBaln] ([NumPontoHist]);
ALTER TABLE [bal].[TB_ConsolPontoBaln] ADD CONSTRAINT [FK_077_bal_TB_ConsolPontoBaln] FOREIGN KEY ([NumClassifOms]) REFERENCES [bal].[TB_ClassifOmsBaln] ([NumClassifOms]);
ALTER TABLE [bal].[TB_ConsolPontoBaln] ADD CONSTRAINT [FK_078_bal_TB_ConsolPontoBaln] FOREIGN KEY ([NumClassifAnual]) REFERENCES [bal].[TB_ClassifAnualBaln] ([NumClassifAnual]);
ALTER TABLE [bal].[TB_ConsolClassifBaln] ADD CONSTRAINT [FK_079_bal_TB_ConsolClassifBaln] FOREIGN KEY ([NumConsolPonto]) REFERENCES [bal].[TB_ConsolPontoBaln] ([NumConsolPonto]);
ALTER TABLE [bal].[TB_ConsolClassifBaln] ADD CONSTRAINT [FK_080_bal_TB_ConsolClassifBaln] FOREIGN KEY ([NumClassif]) REFERENCES [bal].[TB_ClassifBaln] ([NumClassif]);
ALTER TABLE [bal].[TB_ConsolAreaBaln] ADD CONSTRAINT [FK_081_bal_TB_ConsolAreaBaln] FOREIGN KEY ([NumConsol]) REFERENCES [bal].[TB_ConsolAnualBaln] ([NumConsol]);
ALTER TABLE [bal].[TB_ConsolFonteBaln] ADD CONSTRAINT [FK_082_bal_TB_ConsolFonteBaln] FOREIGN KEY ([NumConsolPonto]) REFERENCES [bal].[TB_ConsolPontoBaln] ([NumConsolPonto]);
ALTER TABLE [bal].[TB_ConsolFonteBaln] ADD CONSTRAINT [FK_083_bal_TB_ConsolFonteBaln] FOREIGN KEY ([NumResultado]) REFERENCES [bal].[TB_ResltBaln] ([NumResultado]);
ALTER TABLE [bal].[TB_ConsolFonteBaln] ADD CONSTRAINT [FK_084_bal_TB_ConsolFonteBaln] FOREIGN KEY ([NumResultadoConv]) REFERENCES [bal].[TB_ResltConvBaln] ([NumResultadoConv]);
ALTER TABLE [bal].[TB_ConsolFonteBaln] ADD CONSTRAINT [FK_085_bal_TB_ConsolFonteBaln] FOREIGN KEY ([NumBoletim], [NumPontoMontr]) REFERENCES [bal].[TB_BoletimPontoBaln] ([NumBoletim], [NumPontoMontr]);
ALTER TABLE [bal].[TB_ConsolCritBaln] ADD CONSTRAINT [FK_086_bal_TB_ConsolCritBaln] FOREIGN KEY ([NumConsolPonto]) REFERENCES [bal].[TB_ConsolPontoBaln] ([NumConsolPonto]);
ALTER TABLE [bal].[TB_ConsolCritBaln] ADD CONSTRAINT [FK_087_bal_TB_ConsolCritBaln] FOREIGN KEY ([NumCritAplic]) REFERENCES [bal].[TB_CritAplicBaln] ([NumCritAplic]);
ALTER TABLE [bal].[TB_AvisoBaln] ADD CONSTRAINT [FK_088_bal_TB_AvisoBaln] FOREIGN KEY ([NumEvento]) REFERENCES [bal].[TB_LogBaln] ([NumEvento]);
ALTER TABLE [bal].[TB_AvisoBaln] ADD CONSTRAINT [FK_089_bal_TB_AvisoBaln] FOREIGN KEY ([NumLote]) REFERENCES [bal].[TB_LoteBaln] ([NumLote]);
ALTER TABLE [bal].[TB_InconsBaln] ADD CONSTRAINT [FK_090_bal_TB_InconsBaln] FOREIGN KEY ([NumStage], [NumLote]) REFERENCES [bal].[TB_StageBaln] ([NumStage], [NumLote]);
ALTER TABLE [bal].[TB_InconsBaln] ADD CONSTRAINT [FK_091_bal_TB_InconsBaln] FOREIGN KEY ([NumLoteEtapa], [NumLote]) REFERENCES [bal].[TB_LoteEtapaBaln] ([NumLoteEtapa], [NumLote]);
ALTER TABLE [bal].[TB_BoletimPontoBaln] ADD CONSTRAINT [FK_092_bal_TB_BoletimPontoBaln] FOREIGN KEY ([NumExecCalcl], [NumBoletim], [NumPontoMontr]) REFERENCES [bal].[TB_ExecCalclBaln] ([NumExecCalcl], [NumBoletim], [NumPontoMontr]);
ALTER TABLE [bal].[TB_ResltBaln] ADD CONSTRAINT [CK_001_bal_TB_ResltBaln] CHECK ([ValOriginal] IS NOT NULL OR [DesResltOriginal] IS NOT NULL);
ALTER TABLE [bal].[TB_ResltConvBaln] ADD CONSTRAINT [CK_002_bal_TB_ResltConvBaln] CHECK ([ValOriginal] IS NOT NULL OR [DesResltOriginal] IS NOT NULL);
ALTER TABLE [bal].[TB_MemCalclBaln] ADD CONSTRAINT [CK_003_bal_TB_MemCalclBaln] CHECK (([FlgSintetico]=0 AND (([NumResultado] IS NOT NULL AND [NumResultadoConv] IS NULL) OR ([NumResultado] IS NULL AND [NumResultadoConv] IS NOT NULL))) OR ([FlgSintetico]=1 AND [NumResultado] IS NULL AND [NumResultadoConv] IS NULL AND [DesJustificativa] IS NOT NULL));
ALTER TABLE [bal].[TB_CheckDependBaln] ADD CONSTRAINT [CK_004_bal_TB_CheckDependBaln] CHECK ([NumAtividade] <> [NumAntecessora]);
ALTER TABLE [bal].[TB_EnvioDestBaln] ADD CONSTRAINT [CK_005_bal_TB_EnvioDestBaln] CHECK (([NumCidadao] IS NOT NULL AND [NumInstit] IS NULL) OR ([NumCidadao] IS NULL AND [NumInstit] IS NOT NULL));
ALTER TABLE [bal].[TB_ConsolAreaBaln] ADD CONSTRAINT [CK_006_bal_TB_ConsolAreaBaln] CHECK (([CodAbrangencia]='MUNICIPIO' AND [NumMuncp] IS NOT NULL AND [NUGRHI] IS NULL) OR ([CodAbrangencia]='UGRHI' AND [NumMuncp] IS NULL AND [NUGRHI] IS NOT NULL) OR ([CodAbrangencia]='LITORAL' AND [NumMuncp] IS NULL AND [NUGRHI] IS NULL));
ALTER TABLE [bal].[TB_ConsolFonteBaln] ADD CONSTRAINT [CK_007_bal_TB_ConsolFonteBaln] CHECK (([NumResultado] IS NOT NULL AND [NumResultadoConv] IS NULL AND [NumBoletim] IS NULL AND [NumPontoMontr] IS NULL) OR ([NumResultado] IS NULL AND [NumResultadoConv] IS NOT NULL AND [NumBoletim] IS NULL AND [NumPontoMontr] IS NULL) OR ([NumResultado] IS NULL AND [NumResultadoConv] IS NULL AND [NumBoletim] IS NOT NULL AND [NumPontoMontr] IS NOT NULL));
ALTER TABLE [bal].[TB_PontoBaln] ADD CONSTRAINT [CK_008_bal_TB_PontoBaln] CHECK ([ValDistExtNorte] >= 0);
ALTER TABLE [bal].[TB_PontoBaln] ADD CONSTRAINT [CK_009_bal_TB_PontoBaln] CHECK ([NumSeqncPonto] > 0);
ALTER TABLE [bal].[TB_DicnrPraia] ADD CONSTRAINT [CK_010_bal_TB_DicnrPraia] CHECK ([ValExtPraia] >= 0);
ALTER TABLE [bal].[TB_DicnrPraia] ADD CONSTRAINT [CK_011_bal_TB_DicnrPraia] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_MuncpLitrBaln] ADD CONSTRAINT [CK_012_bal_TB_MuncpLitrBaln] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_GrupoPontoBaln] ADD CONSTRAINT [CK_013_bal_TB_GrupoPontoBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_PontoGrupoBaln] ADD CONSTRAINT [CK_014_bal_TB_PontoGrupoBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_DiaColetaVinclBaln] ADD CONSTRAINT [CK_015_bal_TB_DiaColetaVinclBaln] CHECK ([NumDiaSemana] BETWEEN 1 AND 7);
ALTER TABLE [bal].[TB_LabConvBaln] ADD CONSTRAINT [CK_016_bal_TB_LabConvBaln] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_DiaColetaLabBaln] ADD CONSTRAINT [CK_017_bal_TB_DiaColetaLabBaln] CHECK ([NumDiaSemana] BETWEEN 1 AND 7);
ALTER TABLE [bal].[TB_OperBandBaln] ADD CONSTRAINT [CK_018_bal_TB_OperBandBaln] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_CidadaoBaln] ADD CONSTRAINT [CK_019_bal_TB_CidadaoBaln] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_InstitBaln] ADD CONSTRAINT [CK_020_bal_TB_InstitBaln] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_PadroMensBaln] ADD CONSTRAINT [CK_021_bal_TB_PadroMensBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_PadroSemBaln] ADD CONSTRAINT [CK_022_bal_TB_PadroSemBaln] CHECK ([ValPercColetas] BETWEEN 0 AND 100);
ALTER TABLE [bal].[TB_PadroSemBaln] ADD CONSTRAINT [CK_023_bal_TB_PadroSemBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_CritOmsBaln] ADD CONSTRAINT [CK_024_bal_TB_CritOmsBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_CritAnMensBaln] ADD CONSTRAINT [CK_025_bal_TB_CritAnMensBaln] CHECK ([ValPercInic] BETWEEN 0 AND 100);
ALTER TABLE [bal].[TB_CritAnMensBaln] ADD CONSTRAINT [CK_026_bal_TB_CritAnMensBaln] CHECK ([ValPercFim] BETWEEN 0 AND 100);
ALTER TABLE [bal].[TB_CritAnMensBaln] ADD CONSTRAINT [CK_027_bal_TB_CritAnMensBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_CritAnSemBaln] ADD CONSTRAINT [CK_028_bal_TB_CritAnSemBaln] CHECK ([ValPercInic] BETWEEN 0 AND 100);
ALTER TABLE [bal].[TB_CritAnSemBaln] ADD CONSTRAINT [CK_029_bal_TB_CritAnSemBaln] CHECK ([ValPercFim] BETWEEN 0 AND 100);
ALTER TABLE [bal].[TB_CritAnSemBaln] ADD CONSTRAINT [CK_030_bal_TB_CritAnSemBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_ConvrUnidBaln] ADD CONSTRAINT [CK_031_bal_TB_ConvrUnidBaln] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_ConvrUnidBaln] ADD CONSTRAINT [CK_032_bal_TB_ConvrUnidBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_TipoBoletimBaln] ADD CONSTRAINT [CK_033_bal_TB_TipoBoletimBaln] CHECK ([SitRegistro] IN ('A','I'));
ALTER TABLE [bal].[TB_LoteEtapaBaln] ADD CONSTRAINT [CK_034_bal_TB_LoteEtapaBaln] CHECK ([NumTentativa] > 0);
ALTER TABLE [bal].[TB_LoteEtapaBaln] ADD CONSTRAINT [CK_035_bal_TB_LoteEtapaBaln] CHECK ([DatFim] IS NULL OR [DatFim] >= [DatInicio]);
ALTER TABLE [bal].[TB_AmostBaln] ADD CONSTRAINT [CK_036_bal_TB_AmostBaln] CHECK ([NumVersao] > 0);
ALTER TABLE [bal].[TB_AmostConvBaln] ADD CONSTRAINT [CK_037_bal_TB_AmostConvBaln] CHECK ([NumVersao] > 0);
ALTER TABLE [bal].[TB_ArquivoBaln] ADD CONSTRAINT [CK_038_bal_TB_ArquivoBaln] CHECK ([QtdBytes] >= 0);
ALTER TABLE [bal].[TB_ExecCalclBaln] ADD CONSTRAINT [CK_039_bal_TB_ExecCalclBaln] CHECK ([DatFim] IS NULL OR [DatFim] >= [DatInicio]);
ALTER TABLE [bal].[TB_MemCalclBaln] ADD CONSTRAINT [CK_040_bal_TB_MemCalclBaln] CHECK ([NumOrdem] > 0);
ALTER TABLE [bal].[TB_EstoqSinalBaln] ADD CONSTRAINT [CK_041_bal_TB_EstoqSinalBaln] CHECK ([QtdBandVerde] >= 0);
ALTER TABLE [bal].[TB_EstoqSinalBaln] ADD CONSTRAINT [CK_042_bal_TB_EstoqSinalBaln] CHECK ([QtdBandVerm] >= 0);
ALTER TABLE [bal].[TB_EstoqSinalBaln] ADD CONSTRAINT [CK_043_bal_TB_EstoqSinalBaln] CHECK ([QtdMastro] >= 0);
ALTER TABLE [bal].[TB_LimEstoqBaln] ADD CONSTRAINT [CK_044_bal_TB_LimEstoqBaln] CHECK ([QtdMinVerde] >= 0);
ALTER TABLE [bal].[TB_LimEstoqBaln] ADD CONSTRAINT [CK_045_bal_TB_LimEstoqBaln] CHECK ([QtdMinVerm] >= 0);
ALTER TABLE [bal].[TB_LimEstoqBaln] ADD CONSTRAINT [CK_046_bal_TB_LimEstoqBaln] CHECK ([QtdMinMastro] >= 0);
ALTER TABLE [bal].[TB_LimEstoqBaln] ADD CONSTRAINT [CK_047_bal_TB_LimEstoqBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_PlanTrocaBaln] ADD CONSTRAINT [CK_048_bal_TB_PlanTrocaBaln] CHECK ([NumVersao] > 0);
ALTER TABLE [bal].[TB_CheckAtivBaln] ADD CONSTRAINT [CK_049_bal_TB_CheckAtivBaln] CHECK ([NumOrdem] > 0);
ALTER TABLE [bal].[TB_EnvioCanalBaln] ADD CONSTRAINT [CK_050_bal_TB_EnvioCanalBaln] CHECK ([NumTentativa] > 0);
ALTER TABLE [bal].[TB_ConsolAnualBaln] ADD CONSTRAINT [CK_051_bal_TB_ConsolAnualBaln] CHECK ([NumVersao] > 0);
ALTER TABLE [bal].[TB_ConsolPontoBaln] ADD CONSTRAINT [CK_052_bal_TB_ConsolPontoBaln] CHECK ([QtdColetas] >= 0);
ALTER TABLE [bal].[TB_ConsolClassifBaln] ADD CONSTRAINT [CK_053_bal_TB_ConsolClassifBaln] CHECK ([QtdOcorrencias] >= 0);
ALTER TABLE [bal].[TB_ConsolClassifBaln] ADD CONSTRAINT [CK_054_bal_TB_ConsolClassifBaln] CHECK ([ValPercentual] BETWEEN 0 AND 100);
ALTER TABLE [bal].[TB_MuncpUgrhiBaln] ADD CONSTRAINT [CK_055_bal_TB_MuncpUgrhiBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_PontoHistBaln] ADD CONSTRAINT [CK_056_bal_TB_PontoHistBaln] CHECK ([DatFimVignc] IS NULL OR [DatFimVignc] >= [DatInicVignc]);
ALTER TABLE [bal].[TB_PontoBaln] ADD CONSTRAINT [CK_057_bal_TB_PontoBaln] CHECK ([NumZonaUtm] IN (22,23));
ALTER TABLE [bal].[TB_TipoColetaBaln] ADD CONSTRAINT [CK_058_bal_TB_TipoColetaBaln] CHECK ([CodTipoColeta] BETWEEN 0 AND 4);
ALTER TABLE [bal].[TB_BoletimBaln] ADD CONSTRAINT [CK_059_bal_TB_BoletimBaln] CHECK ([NumBoletimAnt] IS NULL OR [NumBoletimAnt] <> [NumBoletim]);
ALTER TABLE [bal].[TB_BoletimBaln] ADD CONSTRAINT [CK_060_bal_TB_BoletimBaln] CHECK ([DatPublicacao] IS NULL OR [DatPublicacao] >= [DatGeracao]);
ALTER TABLE [bal].[TB_ConvrUnidBaln] ADD CONSTRAINT [CK_061_bal_TB_ConvrUnidBaln] CHECK ([ValFator] IS NOT NULL OR [DesFormula] IS NOT NULL);
ALTER TABLE [bal].[TB_ItemTrocaBaln] ADD CONSTRAINT [CK_062_bal_TB_ItemTrocaBaln] CHECK ([FlgBandTrocada] IS NULL OR [FlgBandTrocada] = 1 OR [DesMotvoNaoTroca] IS NOT NULL);
COMMIT TRANSACTION;
END TRY
BEGIN CATCH
IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
THROW;
END CATCH;