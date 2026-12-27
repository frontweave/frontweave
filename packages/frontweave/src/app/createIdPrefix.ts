const RADIX = 36;
const FRACTION_START = 2;

export const createIdPrefix = (): string => `mfe-${Math.random().toString(RADIX).slice(FRACTION_START)}-`;
