/**
 * DANA analytics contracts and no-op stubs (no AWS cost).
 * Replace stubs with Lambda/Bedrock/SQS workers later.
 */

export interface SuggestReorderInput {
  businessId: string;
  storeId: string;
  productId: string;
  horizonDays?: number;
}

export interface SuggestReorderResult {
  suggestedOrderQty: number;
  confidence: number;
  rationale: string;
}

export async function suggestReorder(
  _input: SuggestReorderInput,
): Promise<SuggestReorderResult> {
  return {
    suggestedOrderQty: 0,
    confidence: 0,
    rationale: "Stub: analytics not wired yet.",
  };
}

export interface SalesForecastInput {
  businessId: string;
  storeId?: string;
  productId?: string;
  weeksAhead?: number;
}

export interface SalesForecastPoint {
  periodStart: string;
  expectedUnits: number;
}

export async function forecastSales(
  _input: SalesForecastInput,
): Promise<SalesForecastPoint[]> {
  return [];
}
