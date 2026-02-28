export const CATEGORIES = [
  'Entertainment',
  'Productivity',
  'Health',
  'Education',
  'Finance',
  'Utilities',
  'Other',
] as const;

export type Category = typeof CATEGORIES[number];

export const CATEGORY_COLORS: Record<string, string> = {
  Entertainment: '#E50914',
  Productivity: '#7B6EF6',
  Health:        '#4ECDC4',
  Education:     '#58CC02',
  Finance:       '#F47D31',
  Utilities:     '#0061FF',
  Other:         '#8888AA',
};

export const PRESET_COLORS = [
  '#7B6EF6', '#4ECDC4', '#FF6B6B', '#E50914',
  '#1DB954', '#F24E1E', '#4A154B', '#113CCF',
  '#F47D31', '#58CC02', '#0061FF', '#24292E',
];
