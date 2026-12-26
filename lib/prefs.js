import { cookies } from 'next/headers';

export const LANGS = ['ar', 'en'];
export const THEMES = ['dark', 'light'];

export async function getLang() {
  const jar = await cookies();
  const v = jar.get('lang')?.value;
  return LANGS.includes(v) ? v : 'ar';
}

export async function getTheme() {
  const jar = await cookies();
  const v = jar.get('theme')?.value;
  return THEMES.includes(v) ? v : 'dark';
}
