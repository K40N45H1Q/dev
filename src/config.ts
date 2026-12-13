// Адрес Supabase и публичный ключ проекта
export const SB = 'https://wmbhkrwmagwmpeuqrxxf.supabase.co';
export const KEY = 'sb_publishable_77O32YACaZ_u2WCCRjIDhg_rQWEwgOE';
// Короткий доступ к элементу по id
export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
// Формат сообщения чата и служебных broadcast-событий
export interface Msg { nick: string; hue: number; text: string; color?: string; amnesia?: boolean; syscol?: string }
