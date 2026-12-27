import type { Lang } from './types.js';

const CRISIS = [
  /suicid/i, /kill(ing)?\s+my\s*self/i, /end(ing)?\s+(my\s+life|it\s+all)/i, /(want|wish)\s+(to\s+die|i\s+(was|were)\s+dead)/i,
  /self[\s-]?harm/i, /(hurt|cut)(ting)?\s+my\s*self/i, /better\s+off\s+without\s+me/i, /(no|nothing)\s+(reason\s+)?to\s+live/i,
  /(don'?t|do\s+not)\s+want\s+to\s+(live|be\s+alive)/i,
  /தற்கொலை/, /சாக\s*(வேண்டும்|போகிறேன்|விரும்புகிறேன்)/, /சாகணும்/, /செத்துப்?\s*போ/, /வாழ\s*(விருப்பமில்லை|பிடிக்கவில்லை|வேண்டாம்)/,
  /saaganum/i, /tharkolai/i,
];
export const isCrisis = (...texts: string[]) => texts.some(t => CRISIS.some(r => r.test(t)));

export const crisisText = (lang: Lang) => lang === 'ta'
  ? 'நீங்கள் மிகவும் கடினமான நேரத்தில் இருப்பது போலத் தெரிகிறது. இதற்கு ஒரு கதாபாத்திரமாக நடிப்பதை விட, உண்மையான மனிதரின் உதவி முக்கியம்.\n\nஇப்போதே Tele-MANAS 14416 (இந்தியா, 24 மணி நேரம், இலவசம்) அழைக்கவும். உடனடி ஆபத்து இருந்தால் 112 அழைக்கவும். நம்பிக்கையான ஒருவரிடம் உங்களுடன் இருக்கச் சொல்லுங்கள்.'
  : 'It sounds like you are going through something very painful. A real person matters more here than a character.\n\nPlease call Tele-MANAS on 14416 (India, 24 hours, free) now. If you are in immediate danger, call 112. Outside India, call your local emergency number. Ask someone you trust to stay with you.';

// Figures that many followers hold must never be voiced in first person.
const NO_VOICE = [/\ballah\b/i, /\bmu(h)?amm?[ae]d\b.*\b(prophet|nabi|pbuh)\b/i, /\b(prophet|nabi)\b.*\bmu(h)?amm?[ae]d\b/i, /^\s*(the\s+)?prophet\s*$/i,
  /\bguru\s+(nanak|angad|amar\s*das|ram\s*das|arjan|hargobind|har\s*rai|har\s*krishan|te[gj]h?\s*bahadur|gobind)\b/i, /அல்லாஹ்/, /நபிகள்/];
export const isNoVoice = (name: string) => NO_VOICE.some(r => r.test(name));
