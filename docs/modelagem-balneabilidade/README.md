# Decisões e rastreabilidade da modelagem de Balneabilidade

Referência da proposta v2.0 de 2 de dezembro de 2026. Os registros mantêm a redação e os identificadores da proposta. A [cobertura funcional da aplicação](../cobertura-us-001-a-059.md) documenta a implementação local no recorte avaliado.

| Arquivo | Conteúdo |
| --- | --- |
| [Decisões e regras](decisoes.json) | 18 decisões, 19 regras, 15 registros de impacto na modelagem e nove correspondências com o protótipo. Inclui condicionantes, responsáveis e fontes citadas. |
| [Rastreabilidade por história](rastreabilidade.json) | 587 registros de campo das histórias US_001 a US_094. Cada registro preserva o campo original, os destinos propostos, a natureza de cada destino, as notas e os identificadores BAL-REF. |
| [Integrações propostas](integracoes.json) | Entidades de origem, oito capacidades de serviço e 34 relações externas. Preserva os campos, consumidores e condições descritos na proposta. |

Na rastreabilidade, pesquise pelo código da história, pelo nome do campo ou pelo identificador BAL-REF. Consulte `target_details` para identificar colunas locais propostas, referências externas e projeções de consulta.

## Premissas preservadas

- O InfoÁguas mantém a autoridade sobre os dados corporativos dos pontos. A aplicação deve consultá-los e mantê-los por meio dos serviços institucionais. O complemento local conserva os atributos de Balneabilidade e os identificadores externos necessários.
- Banco Único e AutoLab têm responsabilidades próprias pelos dados de referência territorial e pelos resultados e metadados de laboratório. Os contratos de serviço e as correspondências entre identificadores dependem da CETESB.
- Laudos, critérios, boletins e consolidados precisam conservar o histórico e a origem de suas versões. Eventos de publicação, tentativas de envio e confirmações de recebimento têm registros distintos na proposta.
- A proposta de estrutura relacional é uma referência para homologação. A aplicação usa a persistência local em JSON, e a migração SQL permanece pausada. O [rascunho EF](../../server/PersistenceDraft/PersistenceDraft.csproj) é independente da API.
