import { Platform } from 'react-native';

/** System font stack — no custom font loading required */
export const FontFamily = {
  regular: Platform.select({ ios: 'System', android: 'Roboto', default: 'System' }),
  medium:  Platform.select({ ios: 'System', android: 'Roboto-Medium', default: 'System' }),
  bold:    Platform.select({ ios: 'System', android: 'Roboto-Bold', default: 'System' }),
} as const;

export const FontSize = {
  displayLarge: 40,
  heading:      28,
  subheading:   17,
  body:         15,
  caption:      12,
} as const;

export const FontWeight = {
  regular: '400',
  medium:  '500',
  semibold: '600',
  bold:    '700',
} as const;

export const LetterSpacing = {
  heading: -0.3,
  body:     0,
} as const;
