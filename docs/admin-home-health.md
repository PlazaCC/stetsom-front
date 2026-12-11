# Admin Home: saúde do sistema e primeiros passos

## Objetivo

A Home deve resumir a operação e orientar a configuração inicial sem competir com o conteúdo principal. O indicador no cabeçalho é compacto; os detalhes ficam em um modal com cartões curtos, estados claros e links diretos para cada área.

## Saúde operacional e configuração inicial

São assuntos relacionados, mas independentes:

- **Saúde do sistema** mede dependências e configurações operacionais da API, como banco, armazenamento, e-mail, autenticação, origens, proxy e monitoramento.
- **Primeiros passos** verifica conteúdo/configuração do CMS: dados básicos da empresa, categorias, existência de produtos e redes sociais.

Não inferir configuração inicial a partir do resumo de saúde, nem apresentar uma pendência de conteúdo como falha de infraestrutura.

## Fontes de dados

| Item | Fonte | Regra de estado |
|---|---|---|
| Saúde resumida | `/api/bff/health/summary` | `attentionCount > 0` indica atenção; erro de consulta indica indisponibilidade de verificação. |
| Detalhes de saúde | `/api/bff/health/details` | Exibir sugestões retornadas pela API; atualizar sob demanda na tela de Saúde. |
| Dados da empresa e redes sociais | Configuração administrativa (`useGetApiConfig`) | Nome + e-mail de contato são dados básicos; qualquer rede social preenchida atende à recomendação social. |
| Categorias | Listagem administrativa de categorias (`useGetApiCategoriesAdmin`) | Uma ou mais categorias indicam configuração inicial concluída. |
| Primeiro produto | Listagem administrativa de produtos sem filtro de status (`useGetApiProductsAdmin`, `pageSize: 1`, campo `total`) | Qualquer produto cadastrado conta. Não usar KPI de produtos ativos do Dashboard. |

Quando uma consulta falhar, o estado deve ser “Não foi possível verificar”. Nunca converter erro ou ausência de resposta em “Falta configurar”. Redes sociais são recomendação, não bloqueio essencial.

## Padrão de interação

- Manter o badge compacto no cabeçalho da Home; abrir o modal sem deslocar o grid do Dashboard.
- Priorizar pendências operacionais e etapas essenciais antes das recomendações.
- Cada cartão explica brevemente por que o item importa e oferece um link direto para a tela relacionada.
- Usar estados acessíveis e distintos para verificando, configurado, atenção, recomendado e indisponível.
- Não bloquear navegação ou o uso da Home enquanto as verificações carregam.

## Analytics da Home

- Exibir sempre os últimos 12 meses em um único gráfico compacto, sem seletor de datas, filtro por clique ou KPIs duplicados.
- Mostrar acessos e produtos vistos no mesmo gráfico mensal, com legenda, valores destacados no mês mais recente e tooltip com os valores do mês.
- A exploração detalhada e os filtros permanecem em `/{ADMIN_SLUG}/analytics`
  (por padrão, `/painel-web/analytics`).
- Datas da API são instantes UTC; rótulos devem ser formatados em pt-BR sem deslocar o dia por conversão de fuso.
