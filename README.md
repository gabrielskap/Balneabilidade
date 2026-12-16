# Balneabilidade

Aplicação de desenvolvimento do fluxo semanal de monitoramento de praias. O portal público usa as telas React do pacote CETESB como referência e consulta o mesmo conjunto de dados que a área restrita, por meio de uma API ASP.NET Core 8.

## Executar no Windows

Na raiz do repositório, abra um terminal PowerShell e configure uma senha local com pelo menos 12 caracteres para a conta de teste. As contas de laboratório e operadora são opcionais.

~~~powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ASPNETCORE_URLS = 'http://127.0.0.1:5080'
$env:Balneabilidade__Local__TecnicoPassword = 'defina-uma-senha-local'
# $env:Balneabilidade__Local__LaboratorioPassword = 'defina-outra-senha-local'
# $env:Balneabilidade__Local__OperadoraPassword = 'defina-outra-senha-local'
dotnet run --project server/Web.Api
~~~

Use o SDK .NET 8. No checkout em que o SDK foi baixado para a pasta .dotnet, use ./.dotnet/dotnet.exe no lugar de dotnet.

Em outro terminal, com Node.js 24:

~~~powershell
npm.cmd ci --prefix CESTEB
npm.cmd run dev --prefix CESTEB -- --host 127.0.0.1
~~~

- [Portal público](http://127.0.0.1:5173/)
- [Área restrita](http://127.0.0.1:5173/area-restrita), com os usuários locais **tecnico**, **laboratorio** e **operadora**, conforme as senhas configuradas.
- [Telas de referência](http://127.0.0.1:5173/?prototipo), com os dados simulados originais do ZIP. Esse modo existe apenas no servidor de desenvolvimento do Vite.

Para executar com Docker, copie .env.example para .env, defina as senhas e execute docker compose up --build. Abra [o portal no Docker](http://127.0.0.1:8080/). A composição é de desenvolvimento e publica o portal apenas na interface local da máquina.

## OpenAPI e consultas

O [Swagger UI local](http://127.0.0.1:5173/api/swagger/index.html) e o [documento OpenAPI](http://127.0.0.1:5173/api/openapi/v1.json) ficam disponíveis em `Development`, `Staging` e `Homologacao`. No Docker, use a porta publicada pelo Compose. A interface obtém o token CSRF da sessão para requisições de escrita na mesma origem. O login de demonstração permanece disponível em `Development`.

Em homologação e produção, publique a aplicação via HTTPS. Quando o proxy termina o TLS, configure o IP do proxy imediatamente à frente da API em `Balneabilidade__Proxy__KnownProxies__0`. Para cada proxy confiável adicional, use um índice diferente. A API usa `X-Forwarded-Proto` e `X-Forwarded-For` apenas das origens configuradas. [Cabeçalhos encaminhados no ASP.NET Core](https://learn.microsoft.com/aspnet/core/host-and-deploy/proxy-load-balancer?view=aspnetcore-8.0)

As consultas paginadas retornam `page`, `pageSize`, `hasNext` e `items`. O padrão é página 1 com 25 itens. Use `pageSize` entre 1 e 100. Clientes que consumiam listas diretas de cadastros, resultados, preparação, tipos de coleta e consolidados devem ler `items` e seguir `hasNext`. A aplicação web já usa esse formato.

| Consulta | Filtros |
| --- | --- |
| Pontos, bandeiras e consolidados anuais | `municipio` por nome ou ID, `praia` por nome ou ID, `ponto` por código. Pontos também aceitam `busca`. Consolidados usam o ano indicado na rota. |
| Resultados e duplicidades | Município, praia, ponto e datas de coleta em `de` e `ate`. Resultados também aceitam `origem`. |
| Lotes e inconsistências | Município, praia, ponto e datas de entrada do lote em `de` e `ate`, no horário de São Paulo. A localização em inconsistências seleciona os lotes relacionados. |
| Boletins internos e histórico público em `/publico/boletins` | Município, praia, ponto, `tipo` e datas de referência em `de` e `ate`. O histórico público inclui somente boletins publicados. |
| Cadastros | `busca` pelos campos principais. Praias, laboratórios e destinatários aceitam o ID em `municipio`. Grupos e critérios aceitam datas de vigência em `de` e `ate`. |
| Auditoria e avisos | Filtros de usuário, funcionalidade, ação ou assunto conforme a consulta, com `de` e `ate` como data, hora e fuso. |

Datas sem hora usam o formato `AAAA-MM-DD` e incluem os dois extremos. Por exemplo, `GET /api/v1/balneabilidade/publico/boletins?municipio=Santos&de=2026-01-01&ate=2026-12-31&page=1&pageSize=10`.

## Fluxo semanal

1. Em **Cadastros**, registre a praia e o grupo inicial. Depois cadastre o ponto ativo, com número InfoÁguas, município, praia, coordenadas e vigência do vínculo.
2. Carregue o CSV na área de importação. Há um modelo para download na tela. Use um identificador único por resultado e um dos indicadores ENTEROCOCOS, ECOLI ou COLIFORMES, com unidade NMP/100ML ou UFC/100ML. Os dados recebidos e as inconsistências ficam registrados no lote.
3. Como técnico, aprove um lote sem inconsistências. Só resultados aprovados entram no cálculo.
4. Em **Boletins e publicação**, selecione a data final da janela de coleta. Se aplicável, registre uma ocorrência sanitária para a mesma data antes de gerar o boletim. Confira a memória de cálculo e os itens de revisão, aprove e publique.
5. O portal apresenta a versão publicada, filtros por praia, município ou código, mapa e arquivos PDF, XLSX e HTML. Uma reemissão aprovada só substitui a versão anterior quando é publicada.
6. Em **Bandeiras**, registre a cor instalada a partir da previsão do boletim vigente. A comparação sinaliza divergências. **Consolidado anual** consulta o P95 de enterococos e **Auditoria** apresenta o histórico das operações.

O armazenamento local usa App_Data/balneabilidade.json a partir do diretório de conteúdo da API, ou o caminho configurado em Balneabilidade__DataFile. No Docker ele fica em um volume. A sessão de desenvolvimento é invalidada quando a API reinicia. Use Balneabilidade__Local__LaboratorioId para vincular a conta de laboratório local ao identificador de um laboratório conveniado ativo.

A [matriz de cobertura das US_001 a US_059](docs/cobertura-us-001-a-059.md) documenta o que existia, as entregas locais e as pendências de homologação.

A [auditoria técnica da arquitetura v2.1](docs/auditoria-arquitetura-v2-1.md) registra a conformidade por área, a reorganização do código e os resultados da validação local. A migração está pausada e o [rascunho do Entity Framework](server/PersistenceDraft/) está isolado da aplicação.

## Validação

Com a API em desenvolvimento e um arquivo de dados vazio dedicado ao teste, configure as três contas locais e rode:

~~~powershell
$env:BalDemoTecnico = 'senha-local-do-tecnico'
$env:BalDemoLaboratorio = 'senha-local-do-laboratorio'
$env:BalDemoOperadora = 'senha-local-da-operadora'
node scripts/verificar-fluxo.mjs
~~~

O teste grava pontos, amostras e boletins fictícios. BAL_API_URL pode indicar outro endereço da API de teste, incluindo o prefixo /api/v1/balneabilidade. Para validar os builds, execute dotnet build server/Web.Api e npm.cmd run build --prefix CESTEB.

Use `dotnet test server/Domain.Tests` para verificar o motor de classificação. Para validar a composição Linux, execute `pwsh -File scripts/verificar-docker.ps1` com um Docker Engine ativo e Node.js 24. O script valida a configuração, constrói as imagens, verifica o proxy e o OpenAPI, executa os fluxos de teste e confirma que o boletim permanece disponível após reiniciar a API. Usa projeto e volume temporários e libera os recursos ao terminar. Se a porta 18080 estiver em uso, informe outra com `-Porta`.

## Referências e pendências de homologação

O Figma disponibilizou a prancha em modo de leitura. O modo de apresentação solicitou login. A implementação reutiliza a interface DS Gov e o mapa Leaflet entregues no ZIP. A área de operações usa a mesma identidade visual e liga os formulários e tabelas à API. [Prancha CETESB no Figma](https://www.figma.com/design/77LS3zp2YT1IOfXpK5xr78/Prot%C3%B3tipo-Naveg%C3%A1vel----CETESB?node-id=603-2)

O motor semanal cobre a janela de cinco semanas, faixas por indicador, coletas válidas no denominador, limite da última amostragem e ocorrências sanitárias. A classificação mensal aplica padrões cadastrados à janela de oito dias. Leituras censuradas são preservadas e, quando impedem o cálculo, a série fica indeterminada. O P95 utiliza interpolação linear. Elegibilidade, critérios institucionais e formatos oficiais precisam de validação técnica. [Resolução CONAMA 274/2000](https://www.gov.br/ibama/pt-br/assuntos/fiscalizacao-e-protecao-ambiental/emergencias-ambientais/manchasdeoleo/arquivos/2020/res_conama_274_2000_parametrosambientaisqualidadedasaguas.pdf#page=2) · [Diretriz OMS para águas recreativas](https://www.who.int/publications/i/item/9789240031302)

Para a implantação CETESB, seguem pendentes os contratos SOAP e o ambiente institucional do Autenticador, AutoLab, InfoÁguas e Banco Único, a conexão com o ArcGIS Server, o SMTP e os canais externos, a migração da persistência para SQL Server/EF e a execução programada por Hangfire. As decisões e a rastreabilidade da proposta de 2 de dezembro de 2026 estão em [Modelagem de Balneabilidade](docs/modelagem-balneabilidade/README.md). A migração permanece pausada. O acesso restrito fora do ambiente de desenvolvimento depende da implementação do Autenticador.

A área restrita reúne cadastros, padrões e critérios, resultados e laudos, consultas de importação, destinatários, auditoria, avisos e geração de boletins semanal, emergencial e de município conveniado. O portal recebe solicitações de inscrição. A confirmação automatizada e o envio de e-mail dependem do serviço corporativo.
