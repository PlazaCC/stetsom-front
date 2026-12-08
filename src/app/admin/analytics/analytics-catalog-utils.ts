import type { GetApiAnalyticsCatalog200EventsItem } from "@/api/stetsom/model";

export const analyticsDimensionLabels: Record<string, string> = {
  day: "Dia",
  event: "Interação",
  path: "Página",
  sequence: "Sequência de páginas",
  locale: "Idioma",
  pageType: "Tipo de página",
  sessionStart: "Início da visita",
  durationSeconds: "Duração da visita (segundos)",
  exitKind: "Tipo de saída",
  productId: "Produto",
  categoryId: "Categoria",
  lineId: "Linha",
  materialId: "Arquivo de material",
  materialType: "Tipo de material",
  materialLocale: "Idioma do material",
  term: "Termo de busca",
  context: "Contexto",
  section: "Seção",
  elementId: "Item de conteúdo",
  blockId: "Bloco",
  position: "Posição",
  filter: "Filtro aplicado",
  filterValue: "Valor do filtro",
  filterAction: "Ação do filtro",
  resultCount: "Quantidade de resultados",
  comparisonSize: "Itens comparados",
  productSet: "Conjunto de produtos",
  source: "Origem da ação",
  region: "Região pesquisada",
  unitRegion: "Região da unidade",
  unitId: "Unidade",
  searchMethod: "Método de busca",
  outcome: "Resultado da busca",
  referrerHost: "Domínio de origem",
  campaign: "Campanha",
  destination: "Destino",
  department: "Departamento",
  resultPosition: "Posição do resultado",
  errorCode: "Código do erro",
};

const REPORT_BASE_DIMENSIONS = ["path", "locale"];
const EXPORT_BASE_DIMENSIONS = ["day", "event", "path", "locale"];

export function getAnalyticsGroupingOptions(
  events: GetApiAnalyticsCatalog200EventsItem[],
  baseDimensions: string[],
) {
  if (events.length === 0) {
    return baseDimensions.map((value) => ({
      value,
      label: analyticsDimensionLabels[value] ?? value,
    }));
  }

  const sharedDimensions = events[0].dimensions.filter((dimension) =>
    events.every((event) => event.dimensions.includes(dimension)),
  );
  return [...baseDimensions, ...sharedDimensions]
    .filter((dimension, index, all) => all.indexOf(dimension) === index)
    .map((value) => ({
      value,
      label: analyticsDimensionLabels[value] ?? value,
    }));
}

export function getReportGroupingOptions(
  event: GetApiAnalyticsCatalog200EventsItem | undefined,
) {
  const options = getAnalyticsGroupingOptions(
    event ? [event] : [],
    REPORT_BASE_DIMENSIONS,
  );
  return event?.name === "page_view"
    ? [
        ...options,
        { value: "sequence", label: analyticsDimensionLabels.sequence },
      ]
    : options;
}

export function getExportGroupingOptions(
  events: GetApiAnalyticsCatalog200EventsItem[],
) {
  const options = getAnalyticsGroupingOptions(events, EXPORT_BASE_DIMENSIONS);
  return events.length === 1 && events[0]?.name === "page_view"
    ? [
        ...options,
        { value: "sequence", label: analyticsDimensionLabels.sequence },
      ]
    : options;
}
