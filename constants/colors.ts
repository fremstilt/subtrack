export const Colors = {
  background: '#0A0A0F',
  surface: '#13131A',
  surfaceElevated: '#1C1C26',

  accentPrimary: '#7B6EF6',
  accentSecondary: '#4ECDC4',
  danger: '#FF6B6B',

  textPrimary: '#F0F0FF',
  textSecondary: '#8888AA',

  border: 'rgba(255,255,255,0.06)',
} as const;

export type ColorKey = keyof typeof Colors;

/** Known brand colors for auto-suggest */
export const BrandColors: Record<string, { color: string; category: string }> = {
  netflix:   { color: '#E50914', category: 'Entertainment' },
  spotify:   { color: '#1DB954', category: 'Entertainment' },
  apple:     { color: '#555555', category: 'Productivity' },
  github:    { color: '#24292E', category: 'Productivity' },
  notion:    { color: '#000000', category: 'Productivity' },
  figma:     { color: '#F24E1E', category: 'Productivity' },
  adobe:     { color: '#FF0000', category: 'Productivity' },
  slack:     { color: '#4A154B', category: 'Productivity' },
  youtube:   { color: '#FF0000', category: 'Entertainment' },
  disney:    { color: '#113CCF', category: 'Entertainment' },
  hbo:       { color: '#5822C8', category: 'Entertainment' },
  dropbox:   { color: '#0061FF', category: 'Productivity' },
  duolingo:  { color: '#58CC02', category: 'Education' },
  headspace: { color: '#F47D31', category: 'Health' },
  calm:      { color: '#00AEEF', category: 'Health' },
  todoist:   { color: '#DB4035', category: 'Productivity' },
  linear:    { color: '#5E6AD2', category: 'Productivity' },
};

export function getBrandSuggestion(name: string) {
  const key = name.toLowerCase().trim();
  for (const [brand, data] of Object.entries(BrandColors)) {
    if (key.includes(brand)) return data;
  }
  return null;
}
