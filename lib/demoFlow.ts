import { loadDataset } from "./loadDataset";
import type { LeadRecord } from "./types";

export type FlowGroup = {
  label: string;
  total: number;
  booked: number;
  stalled: number;
  lost: number;
};

function summarize(label: string, rows: LeadRecord[]): FlowGroup {
  return {
    label, total: rows.length,
    booked: rows.filter(r => r.conversion_outcome === "booked_meeting").length,
    stalled: rows.filter(r => r.conversion_outcome === "stalled").length,
    lost: rows.filter(r => r.conversion_outcome === "lost").length,
  };
}

// The landing page ships aggregate counts only. The complete report uses
// the same sample file when opened from the demo.
export function demoFlow(): FlowGroup[] {
  const { records } = loadDataset();
  return [
    summarize("All leads", records),
    summarize("Within 4h", records.filter(r => r.first_response_hours <= 4)),
    summarize("4–24h", records.filter(r => r.first_response_hours > 4 && r.first_response_hours <= 24)),
    summarize("Over 24h", records.filter(r => r.first_response_hours > 24)),
  ];
}
