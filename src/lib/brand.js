export const T = {
  bone: '#F2EEE4',
  boneDeep: '#E8DCC5',
  ink: '#0F0D0B',
  blood: '#D93A2E',
  bloodDeep: '#8A2520',
  cobalt: '#1D4F91',
  cobaltDeep: '#142743',
  bronze: '#B8862F',
  muted: '#6B5F4D',
  display: `'Anton', Impact, sans-serif`,
  serif: `'Fraunces', Georgia, serif`,
  mono: `'JetBrains Mono', ui-monospace, monospace`,
}

export const sideColor = (side) => side === 'A' ? T.blood : T.cobalt
export const sideLabel = (side) => side === 'A' ? 'AFFIRMATIVE' : 'OPPOSITION'
