export interface ThemePalette {
  primary: string;
  primaryDark: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  lightBlue: string;
  paleBlue: string;
  subtle: string;
  chip: string;
  divider: string;
  green: string;
  orange: string;
  red: string;
  purple: string;
}

export const lightColors: ThemePalette = {
  primary: '#2864E8',
  primaryDark: '#174DBD',
  background: '#F7F9FF',
  surface: '#FFFFFF',
  text: '#17233B',
  muted: '#667085',
  border: '#D5DCEB',
  lightBlue: '#E7EFFF',
  paleBlue: '#D9E6FF',
  subtle: '#F3F5F9',
  chip: '#E9EDF5',
  divider: '#C9D8F3',
  green: '#20B957',
  orange: '#F4A62A',
  red: '#E85D68',
  purple: '#8066D9',
};

export const darkColors: ThemePalette = {
  primary: '#5B8EFF',
  primaryDark: '#2864E8',
  background: '#0F172A',
  surface: '#1E293B',
  text: '#F1F5F9',
  muted: '#94A3B8',
  border: '#334155',
  lightBlue: '#1D2D4F',
  paleBlue: '#243B6B',
  subtle: '#253249',
  chip: '#283548',
  divider: '#334155',
  green: '#34D399',
  orange: '#FBBF24',
  red: '#FB7185',
  purple: '#A78BFA',
};

const colors = lightColors;

export default colors;
