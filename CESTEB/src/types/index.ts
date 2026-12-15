import type { BalneabilidadeStatus } from "../components/common/StatusTag";

export interface BeachPoint {
  id: string;
  code: string;
  name: string;
  municipality: string;
  status: BalneabilidadeStatus;
  result: string;
  lastCollection: string;
  historicalGoodPercentage: number;
  latitude: number;
  longitude: number;
}

export interface InconsistencyItem {
  id: string;
  module: string;
  issue: string;
  target: string;
  priority: "Alta" | "Média" | "Baixa";
  status: "Novo" | "Em análise" | "Atribuído";
}

export interface IntegrationService {
  id: string;
  name: string;
  purpose: string;
  status: "Concluída" | "Concluída com alertas" | "Aguardando" | "Falha";
  lastRun: string;
  records: number;
  inconsistencies: number;
}
