export function generateCode(prefix: string, seq: number, pad = 4): string {
  return `${prefix}-${String(seq).padStart(pad, '0')}`;
}

export function randomSuffix(len = 4): string {
  return Math.random().toString(36).substring(2, 2 + len).toUpperCase();
}
