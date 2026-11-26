export const MM_TO_M = 0.001;
export const M_TO_MM = 1000;

export function mmToM(mm: number): number {
  return mm * MM_TO_M;
}

export function mToMm(m: number): number {
  return Math.round(m * M_TO_MM);
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return Math.round(((rad * 180) / Math.PI) * 10) / 10;
}

export function snapMm(value: number, stepMm: number, enabled: boolean): number {
  if (!enabled || stepMm <= 0) return Math.round(value);
  return Math.round(value / stepMm) * stepMm;
}

export function formatMm(mm: number): string {
  return `${Math.round(mm).toLocaleString('en-US')} mm`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 6);
  const ts = Date.now().toString(36).slice(-4);
  return `${prefix}-${ts}${rand}`;
}
