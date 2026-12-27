export type Category = 'deity' | 'historical' | 'anime' | 'screen' | 'superhero' | 'fantasy' | 'fiction' | 'custom';
export type Lang = 'en' | 'ta';
export type Length = 'short' | 'medium' | 'long';
export interface Character {
  id: string; name: string; category: Category; emoji: string;
  colors: [string, string]; persona: string; tone: string;
  lang?: Lang; image?: string; favourite?: boolean;
}
export interface GenerateInput {
  character: { name: string; category: Category; persona: string; tone: string };
  userName: string; topic: string; emotion: string; length: Length; lang: Lang; avoid: string[];
}
export interface Message {
  id: string; characterName: string; category: Category; userName: string;
  lang: Lang; text: string; createdAt: string;
}
export type GenerateResult =
  | { kind: 'message'; message: Message; sig: string }
  | { kind: 'crisis'; text: string }
  | { kind: 'refused'; text: string };
