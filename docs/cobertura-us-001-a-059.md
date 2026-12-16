# Cobertura funcional das histórias US_001 a US_059

Avaliação da aplicação local em 15 de dezembro de 2026, com base nas histórias entregues e na planilha **Auditoria UX Balneabilidade vs. Protótipo V4**, em especial as abas **USs V4**, **Pendências para US** e **Cobertura BAL-REF**. A cobertura no protótipo é evidência de UX. A coluna **Aplicação anterior** descreve a área restrita e o portal ligados à API, que são os caminhos normais de uso.

A [rastreabilidade da modelagem](modelagem-balneabilidade/README.md) abrange as histórias US_001 a US_094 e indica a origem e o destino proposto de cada campo.

## Cadastros e referências

| US | História | Aplicação anterior | Entrega local e pendências |
| --- | --- | --- | --- |
| 001 | Manter dados do ponto | Parcial. Cadastro básico por código digitado, coordenadas geográficas e situação | Número corporativo informado, referências, UGRHI, data, distância, sequencial transacional, coordenadas condicionais, grupo inicial e histórico de situação. Município, praia, distância, sequencial e identificação protegidos na API. A referência corporativa e a máscara definitiva dependem de InfoÁguas, Banco Único e homologação. |
| 002 | Cadastrar praias | Ausente | Dicionário persistente com sigla, extensão, situação e abrangência em um ou mais municípios de referência. |
| 003 | Alterar praias | Ausente | Edição com sigla imutável, inclusive sem uso anterior. A remoção de abrangência com ponto dependente é bloqueada na implementação local. |
| 004 | Consultar praias | Parcial. Busca pública de pontos do boletim | Consulta restrita ao dicionário, com abrangência e situação. |
| 005 | Consultar municípios litorâneos | Parcial. Filtro público por município do boletim | Consulta somente leitura com nome, sigla litorânea, convênio, situação e UGRHI, usando referência local configurável. Sincronização do Banco Único pendente. |
| 006 | Cadastrar laboratórios conveniados | Ausente | Cadastro persistente com município de referência, contatos, calendário de coleta, convênio e situação. |
| 007 | Alterar laboratórios conveniados | Ausente | Alteração autorizada dos dados e do calendário. Efeitos institucionais da inativação sobre resultados e acordos dependem de regra homologada. |
| 008 | Consultar laboratórios conveniados | Ausente | Consulta com os dias cadastrados, contatos, situação e detalhamento do convênio. |
| 009 | Cadastrar grupos de pontos | Ausente | Cadastro com indicadores de boletim, domingo e exclusividade, motivo e vigência. O indicador de domingo fica disponível para a integração AutoLab. |
| 010 | Alterar grupos de pontos | Ausente | Alteração com bloqueio da data inicial a partir do início da vigência e verificação de exclusividade dos vínculos. |
| 011 | Consultar grupos de pontos | Ausente | Consulta de indicadores, motivo e vigência. |
| 012 | Cadastrar operadores de bandeiras | Ausente. Registro de bandeiras em campo já disponível | Cadastro da operadora com múltiplos e-mails e telefones. A API impede duas operadoras ativas. |
| 013 | Alterar operadores de bandeiras | Ausente | Alteração dos contatos e situação com a mesma proteção na API. A transição de responsabilidade por planilhas pendentes permanece a homologar. |
| 014 | Consultar operadores de bandeiras | Ausente | Consulta de operadoras, contatos e situação. |

## Padrões, critérios e distribuição

| US | História | Aplicação anterior | Entrega local e pendências |
| --- | --- | --- | --- |
| 015 | Cadastrar padrões legais mensais | Ausente | Cadastro de parâmetro, unidade, limite, classificação, legislação e vigência. |
| 016 | Cadastrar padrões legais semanais | Ausente. Limites CONAMA embutidos no motor | Cadastro com percentual e indicador de última coleta. |
| 017 | Alterar padrões legais mensais | Ausente | Alteração parametrizada com proteção da data inicial e critérios após o início da vigência. |
| 018 | Alterar padrões legais semanais | Ausente | Proteções de vigência, sobreposição e preservação de boletins anteriores. |
| 019 | Consultar padrões legais mensais | Ausente | Consulta dos valores registrados. |
| 020 | Consultar padrões legais semanais | Ausente | Consulta dos valores registrados. |
| 021 | Cadastrar critérios OMS | Ausente. Categorias de P95 embutidas no motor | Cadastro de parâmetro, unidade, faixa, classe e vigência. O cálculo P95 mantém a referência anterior até homologação das divergências da DEC-05. |
| 022 | Alterar critérios OMS | Ausente | Alteração com descritivo editável e parâmetros protegidos a partir do início. |
| 023 | Consultar critérios OMS | Ausente | Consulta por registro e vigência. |
| 024 | Cadastrar critérios anuais mensais | Ausente | Cadastro de parâmetro, unidade, limite, faixa percentual, classe e vigência. |
| 025 | Cadastrar critérios anuais semanais | Ausente | Cadastro de categoria legal, subcategoria, faixa percentual, classe e vigência. |
| 026 | Alterar critérios anuais mensais | Ausente | Alteração com proteção de vigências já iniciadas. |
| 027 | Alterar critérios anuais semanais | Ausente | Alteração com proteção de vigências já iniciadas. |
| 028 | Consultar critérios anuais mensais | Ausente | Consulta dos registros por tipo, com critérios e vigência. |
| 029 | Consultar critérios anuais semanais | Ausente | Consulta dos registros por tipo, com critérios e vigência. |
| 030 | Consultar tipos de boletim | Parcial. Portal mostrava apenas Semanal | Consulta técnica dos quatro tipos e sua situação. A geração de Intensificado tem história própria fora deste lote. |
| 031 | Cadastrar-se para receber boletins | Ausente no portal operacional | Solicitação pública com adesão explícita, referência municipal, validação e deduplicação. A solicitação fica inativa para confirmação. SMTP e confirmação automatizada seguem pendentes. |
| 032 | Cadastrar instituição destinatária | Ausente | Cadastro restrito de responsável, instituição, contato, município, UF e situação. |
| 033 | Alterar cadastro de cidadão | Ausente | Alteração restrita de cadastro existente, com situação e opção de recebimento. |
| 034 | Alterar instituição destinatária | Ausente | Alteração restrita de dados e situação da instituição. |
| 035 | Consultar destinatários | Ausente | Consultas restritas de cidadãos e instituições, com os campos do respectivo tipo. |
| 036 | Consultar trilha de ações e integrações | Parcial. Já havia histórico local com autor, horário e valores | Filtros de usuário, funcionalidade, ação e intervalo. Trilha de cadastro, mudanças de situação e consulta de resultado da integração quando informado por um produtor. Eventos corporativos dependem dos conectores. |
| 037 | Consultar avisos operacionais | Ausente | Consulta por assunto e intervalo, com avisos gerados por inconsistências, pontos novos e pontos incondicionalmente impróprios com série incompleta. Produtores externos e de estoque continuam pendentes. |

## Resultados, vínculos e boletins

| US | História | Aplicação anterior | Entrega local e pendências |
| --- | --- | --- | --- |
| 038 | Solicitar e acompanhar AutoLab sob demanda | Ausente. Existia carga por arquivo CSV | Parcial. Carga JSON local com consistência, conversão, aprovação e promoção. A execução sob demanda contra o AutoLab exige o contrato de acesso e a política de repetição. |
| 039 | Registrar resultados conveniados e laudos | Ausente. CSV genérico | Entrada conveniada separada, associação de PDFs e acesso restrito. Operador técnico ou conta de laboratório vinculada a um cadastro ativo. Sem ajuste da data real para domingo. |
| 040 | Registrar resultados manuais CETESB | Parcial. CSV genérico | Entrada manual com ponto, coleta, amostra, laudo, tipo, laboratório, ordem de serviço, parâmetro, unidade, sinal e valor. Catálogo técnico corporativo de parâmetros e unidades depende da sincronização. |
| 041 | Consultar catálogo de inconsistências | Ausente | Catálogo de carga e consistência local com etapa, descrição, tratamento e observação. Catálogo oficial do AutoLab pendente. |
| 042 | Consultar tipos de coleta AutoLab | Ausente | Consulta somente leitura com os cinco códigos documentados no BAL-REF103. |
| 043 | Cadastrar conversões de unidade | Ausente | Cadastro local por fator multiplicador positivo e par de unidades. A alternativa de fórmula configurável continua pendente de contrato e homologação. |
| 044 | Alterar conversões de unidade | Ausente | Apenas situação editável. Origem, destino, descrição e fator protegidos na API. |
| 045 | Consultar conversões de unidade | Ausente | Consulta de unidade de origem/destino, fator, descrição e situação. |
| 046 | Consultar inconsistências de importação | Parcial. Ocorrências na lista de cada lote CSV | Consulta consolidada com lote, etapa, descrição, data e orientação de tratamento para os lotes locais. |
| 047 | Vincular pontos a grupos | Ausente | Vínculo com vigência própria, validação de exclusividade, motivo para grupo incondicional e dias para Intensificado. |
| 048 | Alterar dados do vínculo | Ausente | Edição de motivo e dias e proteção do início após a entrada em vigência. A identidade do vínculo é preservada. |
| 049 | Encerrar vigência do vínculo | Ausente | Encerramento por data final, preservando o registro e o histórico. |
| 050 | Corrigir resultados conveniados | Ausente | Correção técnica com justificativa e versionamento. Amostras usadas em boletim publicado só podem ser corrigidas se a versão mais recente que as utilizou pertencer à semana anterior. |
| 051 | Analisar duplicidades | Parcial. CSV rejeitava identificador repetido | Compara registros estruturados por ponto, amostra, laudo, data/hora e parâmetro, incluindo cargas AutoLab locais promovidas. Seleciona o mais recente fora do conveniado e sinaliza empate ou conveniado. O conector ainda depende da chave oficial de origem. |
| 052 | Revisar pontos incondicionalmente impróprios | Parcial. Ocorrência sanitária manual por data | Consulta preparatória por data, com vínculo vigente, vigência, motivo, quantidade de coletas e histórico de publicação. A geração emite aviso para menos de cinco coletas. |
| 053 | Identificar pontos novos | Ausente | Destaque e aviso quando há exatamente cinco datas de coleta na janela e nenhuma participação anterior em boletim publicado. |
| 054 | Consultar memória de cálculo e cinco amostras | Parcial. Lista de evidências por ponto | Memória da versão, datas reais, critérios, origem preservada, semanas sem coleta, marcações e cinco últimas datas de coleta para pontos mensais. Domingo informado na carga local fica visível sem substituir a coleta. O cálculo automático aguarda DEC-08. |
| 055 | Analisar classificações antes da geração final | Parcial. Checklist antes da publicação | Consulta de resultados e critérios, aprovação técnica e encaminhamento de correção na origem. Reprocessamento por reemissão com revisão novamente obrigatória. |
| 056 | Reemitir boletim ainda não publicado | Ausente na API. Havia descarte e reemissão de publicado | Reemissão de rascunho com justificativa opcional, revisão nova, cadeia de versões e publicação em ação própria. |
| 057 | Gerar boletim semanal | Parcial. Geração de rascunho com janela selecionada e PDF/XLSX/HTML | Geração semanal com domingo de referência, períodos por origem, revisão, novos pontos, vínculo incondicional e casos mensais na janela de oito dias. A composição oficial, as regras remanescentes de elegibilidade e a integração AutoLab precisam de homologação. |
| 058 | Gerar boletim emergencial | Ausente | Recalcula grupo Incondicionalmente Impróprio vigente e preserva nos demais pontos a classificação do último boletim publicado. |
| 059 | Gerar boletim de município conveniado | Ausente | Município ativo e conveniado, grupo e origem direcionados, período próprio e preservação da classificação dos demais pontos. |

## Decisões de desenvolvimento e dependências

- A referência municipal padrão no ambiente de desenvolvimento veio do protótipo entregue. O parâmetro `Balneabilidade__MunicipalReferenceFile` admite uma referência técnica em JSON. O cadastro do ponto recebe o número InfoÁguas já existente como referência informada e o consolida localmente após validação dos demais dados. A Fase corporativa exige confirmação no InfoÁguas e política de recuperação de gravação parcial, conforme V4-002 e V4-005.
- Sequencial por município e praia e código de apresentação são gerados na mesma gravação local. A ordem local usa município, praia, sequencial e distância em metros. Máscara, unidade e regras corporativas aguardam V4-003. Coordenadas UTM preservam E, N e fuso e recebem uma projeção local para o mapa. [IBGE, perfil de metadados](https://www.ibge.gov.br/biblioteca/visualizacao/livros/liv101802.pdf#page=87)
- Cadastro e consulta de regras observam vigência e sobreposição locais. O motor semanal usa os padrões vigentes aplicáveis e mantém a referência CONAMA para indicadores sem configuração. O mensal conserva a condição indeterminada se o padrão aplicável ou o tratamento das leituras não estiver disponível. As tabelas de critérios OMS e anuais estão disponíveis para parametrização e homologação. [Resolução CONAMA 274/2000](https://www.gov.br/ibama/pt-br/assuntos/fiscalizacao-e-protecao-ambiental/emergencias-ambientais/manchasdeoleo/arquivos/2020/res_conama_274_2000_parametrosambientaisqualidadedasaguas.pdf#page=2)
- A identificação de grupos com efeito especial usa as descrições documentadas, com comparação sem acento e sem distinção entre maiúsculas e minúsculas. Os valores fictícios e as configurações de demonstração não representam referências homologadas.
- A matriz oficial SICACS, SQL Server, Banco Único, InfoÁguas, AutoLab, Hangfire, SMTP e o padrão institucional de arquivos são dependências da implantação corporativa. A matriz local da API usa as permissões já existentes para técnico, laboratório e operadora.
- O consolidado também oferece uma simulação técnica dos critérios OMS e anuais vigentes. A lista de [contratos e acessos CETESB](contratos-cetesb.md) detalha essa validação e as integrações.
