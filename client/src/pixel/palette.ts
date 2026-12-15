export const SFC_PALETTE = {
  bgVoid: '#15192e',
  roofExterior: '#222942',
  woodFloorA: '#c49664',
  woodFloorB: '#b58655',
  woodGrain: '#9f7245',
  tileFloorA: '#cfd6dc',
  tileFloorB: '#bfc8d0',
  wallTop: '#f3efe6',
  wallSide: '#5a4332',
  wallBorder: '#2c1e16',
  windowGlass: '#8bd3f5',
  windowFrame: '#4a3525',
  doorWood: '#8c5a32',
  doorTrim: '#4f2f17',
  stairBase: '#9c6e44',
  stairStep: '#744e2b',
  nfcGlow: '#facc15',
  privateFog: 'rgba(15, 23, 42, 0.82)',
  outline: '#16161e'
} as const;

export const EINK_PALETTE = {
  paper: '#f4f3ee',
  light: '#b8b7b0',
  mid: '#5a5a56',
  ink: '#18181b'
} as const;

export const JOB_COLORS: Record<string, { tunic: string; accent: string; hat: string }> = {
  apprentice: { tunic: '#3b82f6', accent: '#93c5fd', hat: '#1e3a8a' },
  warrior: { tunic: '#dc2626', accent: '#fbbf24', hat: '#991b1b' },
  monk: { tunic: '#ea580c', accent: '#fef08a', hat: '#7c2d12' },
  artisan: { tunic: '#16a34a', accent: '#fde047', hat: '#14532d' },
  mage: { tunic: '#7c3aed', accent: '#e9d5ff', hat: '#4c1d95' },
  sage: { tunic: '#d97706', accent: '#fef3c7', hat: '#1e3a8a' }
};
