import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';
import { FontSize, FontWeight, LetterSpacing } from '../../constants/fonts';

type Variant = 'displayLarge' | 'heading' | 'subheading' | 'body' | 'caption';
type ColorVariant = 'primary' | 'secondary' | 'accent' | 'danger' | 'teal';

interface Props extends TextProps {
  variant?: Variant;
  color?: ColorVariant;
}

export function Text({ variant = 'body', color = 'primary', style, ...props }: Props) {
  return (
    <RNText
      style={[styles.base, styles[variant], colorStyles[color], style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    color: Colors.textPrimary,
  },
  displayLarge: {
    fontSize: FontSize.displayLarge,
    fontWeight: FontWeight.bold,
    letterSpacing: LetterSpacing.heading,
  },
  heading: {
    fontSize: FontSize.heading,
    fontWeight: FontWeight.bold,
    letterSpacing: LetterSpacing.heading,
  },
  subheading: {
    fontSize: FontSize.subheading,
    fontWeight: FontWeight.semibold,
  },
  body: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.regular,
  },
  caption: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.regular,
  },
});

const colorStyles = StyleSheet.create({
  primary:   { color: Colors.textPrimary },
  secondary: { color: Colors.textSecondary },
  accent:    { color: Colors.accentPrimary },
  danger:    { color: Colors.danger },
  teal:      { color: Colors.accentSecondary },
});
