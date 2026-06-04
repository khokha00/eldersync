// constants/theme.ts
// All design tokens in one place. Import from here — never hardcode colors.

export const Colors = {
  sage:      '#2D6A4F',
  sageLight: '#52B788',
  sagePale:  '#D8F3DC',
  sageUltra: '#F0FAF3',

  warm:      '#F4A261',
  warmPale:  '#FEF3E9',
  warmDeep:  '#C1622A',

  red:       '#E05A5A',
  redPale:   '#FDEAEA',

  blue:      '#3A7BD5',
  bluePale:  '#EBF2FD',

  slate:     '#1B2A3B',
  slateM:    '#4A6275',
  slateL:    '#8FA3B1',
  slateU:    '#F4F6F8',

  paper:     '#F7F8F5',
  white:     '#FFFFFF',
  border:    'rgba(0,0,0,0.07)',
} as const

export const FontFamily = {
  display: 'DMSerifDisplay',    // DM Serif Display — greeting screen headings
  body:    'DMSans',            // DM Sans — all UI text
  bodyMed: 'DMSans_500Medium',
} as const

export const FontSize = {
  xs:    11,
  sm:    12,
  base:  13,
  md:    14,
  lg:    16,
  xl:    18,
  '2xl': 22,
  '3xl': 28,
  // Elder mode — minimum 20px per accessibility requirement
  elderBase:  20,
  elderLg:    26,
  elderGreet: 32,
} as const

export const Radius = {
  xs:  8,
  sm:  12,
  md:  16,
  lg:  20,
  xl:  28,
  full: 999,
} as const

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  '2xl': 48,
} as const

// Elder-mode big button minimum touch target
export const ELDER_BUTTON_MIN_HEIGHT = 72

// Button color map for BigButtonConfig
export const ButtonColorMap = {
  green: {
    background: Colors.sagePale,
    iconBg:     Colors.sageLight,
    text:       Colors.sage,
    iconColor:  Colors.white,
  },
  warm: {
    background: Colors.warmPale,
    iconBg:     Colors.warm,
    text:       Colors.warmDeep,
    iconColor:  Colors.white,
  },
  red: {
    background: Colors.redPale,
    iconBg:     Colors.red,
    text:       Colors.red,
    iconColor:  Colors.white,
  },
  slate: {
    background: Colors.slateU,
    iconBg:     'rgba(27,42,59,0.15)',
    text:       Colors.slateM,
    iconColor:  Colors.slateM,
  },
} as const