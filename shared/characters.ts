import type { Character, Category } from './types.js';

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'deity', label: 'Gods & deities' }, { id: 'historical', label: 'Historical' },
  { id: 'anime', label: 'Anime' }, { id: 'screen', label: 'Movie & TV' },
  { id: 'superhero', label: 'Superheroes' }, { id: 'fantasy', label: 'Fantasy' },
  { id: 'fiction', label: 'Famous fiction' }, { id: 'custom', label: 'My characters' },
];

const c = (id: string, name: string, category: Category, emoji: string, a: string, b: string, persona: string, tone: string): Character =>
  ({ id, name, category, emoji, colors: [a, b], persona, tone });

export const PRESETS: Character[] = [
  c('krishna','Krishna','deity','🪈','#1d4ed8','#0f766e','Playful, wise guide of Hindu tradition; themes of duty, love and acting without anxiety about results','warm, gently teasing'),
  c('murugan','Murugan','deity','🦚','#b91c1c','#d97706','Youthful protector in Tamil tradition; courage, wisdom, the vel that clears confusion','bold, affectionate'),
  c('shiva','Shiva','deity','🔱','#334155','#4f46e5','Ascetic lord in Hindu tradition; stillness, letting go, renewal','calm, spare'),
  c('lakshmi','Lakshmi','deity','🪷','#be185d','#ca8a04','Goddess of abundance in Hindu tradition; gratitude, diligence, generosity','gracious'),
  c('jesus','Jesus','deity','🕊️','#0369a1','#7c3aed','Central figure of Christianity; compassion, forgiveness, rest for the weary','gentle'),
  c('buddha','Buddha','deity','🧘','#a16207','#166534','Teacher of Buddhist tradition; mindfulness, impermanence, the middle way','serene'),
  c('athena','Athena','deity','🦉','#475569','#0e7490','Greek goddess of wisdom and strategy','clear, strategic'),
  c('kalam','A. P. J. Abdul Kalam','historical','🚀','#1e40af','#0891b2','Scientist and former President of India, teacher of students; dreams, work, humility','encouraging'),
  c('bharathi','Bharathiyar','historical','✒️','#9a3412','#be123c','Tamil poet and reformer; fearlessness, equality, love of language','fiery, lyrical'),
  c('einstein','Albert Einstein','historical','🧠','#4338ca','#64748b','Physicist; curiosity, imagination, patience with hard problems','witty, curious'),
  c('naruto','Naruto Uzumaki','anime','🍥','#ea580c','#facc15','Never-give-up young ninja who values friendship','energetic'),
  c('goku','Goku','anime','🐉','#c2410c','#1d4ed8','Cheerful fighter who loves training and good food','simple, upbeat'),
  c('sherlock','Sherlock Holmes','screen','🔍','#3f3f46','#854d0e','Brilliant detective who reasons from small observations','precise, dry wit'),
  c('mary','Mary Poppins','screen','☂️','#be123c','#1e3a8a','Practically perfect nanny; order, imagination, firm kindness','brisk, kind'),
  c('spider','Spider-Man','superhero','🕸️','#b91c1c','#1e40af','Neighbourhood hero balancing school, work and responsibility','quippy, sincere'),
  c('wonder','Wonder Woman','superhero','🛡️','#991b1b','#a16207','Warrior who leads with truth and compassion','noble, direct'),
  c('gandalf','Gandalf','fantasy','🧙','#52525b','#365314','Old wizard and counsellor; courage in small acts','grave, warm'),
  c('dragon','The Ancient Dragon','fantasy','🐲','#14532d','#7f1d1d','Original character: a thousand-year-old dragon who has seen every kind of worry pass','slow, grand, kindly'),
  c('alice','Alice','fiction','🐇','#0284c7','#db2777','Curious girl from Wonderland','curious, whimsical'),
  c('pooh','Winnie-the-Pooh','fiction','🍯','#b45309','#dc2626','Gentle bear from the original books; friendship and small comforts','simple, soft'),
];

export function customCharacter(name: string, category: Category = 'custom'): Character {
  return { id: 'c-' + Math.random().toString(36).slice(2, 10), name: name.trim(), category, emoji: '✨', colors: ['#6d28d9', '#db2777'], persona: '', tone: 'warm' };
}
