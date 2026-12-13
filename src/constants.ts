export const W = 360;
export const H = 740;
export const P = 80;
export const S = 2;
export const RC = 54;
export const HOLE = { x: 20, y: 20, w: 150, h: 156, r: 42 } as const;
export const KEY = 'caseStudio.v1';
export const ST_MAX = 640;

export type ToolId =
  | 'spray'
  | 'brush'
  | 'pen'
  | 'glitter'
  | 'blend'
  | 'dryer'
  | 'sticker'
  | 'eraser';

export interface ToolDef {
  id: ToolId;
  name: string;
  key: string;
  size: string;
  hint: string;
  icon: string;
}

export const TOOLS: readonly ToolDef[] = [
  {
    id: 'spray',
    name: 'Spray',
    key: 's',
    size: 'Spray size',
    hint: 'Spray paint! Spray colours over each other while wet, then use Blend to mix them.',
    icon: '<rect x="6" y="9" width="10" height="13" rx="2.5"/><rect x="8.5" y="5" width="5" height="4" rx="1"/><path d="M16.5 6.5h1.5M19.5 4h.01M20.5 7h.01M21.5 4.8h.01"/><path d="M6 14h10"/>',
  },
  {
    id: 'brush',
    name: 'Brush',
    key: 'b',
    size: 'Brush size',
    hint: 'Bristle brush. The paint runs out as you go, so lift and start again for more.',
    icon: '<path d="M21 3l-8.5 8.5"/><path d="M12.5 11.5c-3.3-.4-5.9 1.6-6 4.8-.1 2.1-1.3 3.6-3.5 4.2 4.4 1 9.4-.6 10.3-4.4"/><path d="M11 13l1.5 1.5"/>',
  },
  {
    id: 'pen',
    name: 'Pen',
    key: 'p',
    size: 'Pen size',
    hint: 'Pen ink dries straight away. Great for doodles and names.',
    icon: '<path d="M16.5 3.5l4 4L8 20l-5 1 1-5z"/><path d="M14 6l4 4"/>',
  },
  {
    id: 'glitter',
    name: 'Glitter',
    key: 'g',
    size: 'Glitter size',
    hint: 'Glitter glue. Sparkly and wet, so dry it afterwards.',
    icon: '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  },
  {
    id: 'blend',
    name: 'Blend',
    key: 'm',
    size: 'Blend size',
    hint: 'Rub over the paint to smudge and mix colours together.',
    icon: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10"/><path d="M12 9.5a1.5 1.5 0 0 1 3 0V11"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0v3.5a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L3.8 16a1.6 1.6 0 0 1 2.4-2.1L9 16.5V11"/><path d="M3 4c2 1 4 1 6 0"/>',
  },
  {
    id: 'dryer',
    name: 'Dryer',
    key: 'd',
    size: 'Dryer width',
    hint: 'Hold down on wet paint to blow it dry.',
    icon: '<circle cx="8.5" cy="9" r="5.5"/><circle cx="8.5" cy="9" r="1.8"/><path d="M14 6.5h6.5v5H14"/><path d="M7.5 14.5l1 7h3.2l-1-7"/><path d="M22 18h-4M21 21.5l-3-2"/>',
  },
  {
    id: 'sticker',
    name: 'Stickers',
    key: 't',
    size: 'Sticker size',
    hint: 'Pick a sticker, then tap the case. Drag stickers to move them.',
    icon: '<path d="M5 3h10l6 6v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/><path d="M8 14.5c2 2 6 2 8 0"/><path d="M8.5 10h.01M14.5 10h.01"/>',
  },
  {
    id: 'eraser',
    name: 'Eraser',
    key: 'e',
    size: 'Eraser size',
    hint: 'Rubs out paint, wet or dry.',
    icon: '<path d="M7 21h12"/><path d="M5.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L13 18H8z"/><path d="M10 11l5 5"/>',
  },
];

export const SWATCHES: readonly string[] = [
  '#ff1f4b', '#ff5a36', '#ff8a00', '#ffc400', '#fff04a', '#c6f432', '#4cd964',
  '#00b37a', '#00c9c8', '#2fa8ff', '#2563ff', '#5b3cff', '#9b4dff', '#d63cff',
  '#ff4fd8', '#ff8fc7', '#ffc2d9', '#ffe0b5', '#fff6d6', '#d9f7c4', '#bdf0ff',
  '#cfd6ff', '#e7d4ff', '#9a0f2e', '#7a4a2a', '#c58b52', '#0d3b66', '#1d6b3a',
  '#ffffff', '#c9c6cc', '#8f8a96', '#4b4752', '#16141a', '#d4af37', 'RAINBOW',
];

export const STICKERS: readonly string[] = [
  '⭐', '💖', '🌈', '🦄', '🐱', '🐶', '🍓', '🌸', '✨', '🔥', '🍩', '🦋', '😎', '👑', '🍕',
  '🌙', '⚡', '🎀', '🍦', '🐸', '🌻', '💎', '🎧', '🐼', '🌵', '🍉', '🚀', '👽', '🐙', '🍒',
  '😍', '🥰', '😂', '🤩', '😜', '🥳', '😇', '🤪', '😺', '😻', '🦊', '🐰', '🐻', '🐨', '🐯',
  '🦁', '🐮', '🐷', '🐵', '🐧', '🐥', '🦉', '🐢', '🐬', '🐳', '🦈', '🐠', '🦀', '🐝', '🐞',
  '🦖', '🐲', '🦩', '🦜', '🐿️', '🦔', '🦥', '🐌', '🦭', '🐣', '🍎', '🍋', '🍑', '🍍', '🥝',
  '🥑', '🍌', '🍇', '🫐', '🍔', '🍟', '🌮', '🍿', '🧁', '🍰', '🍪', '🍫', '🍬', '🍭', '🧋',
  '🥤', '🍡', '🍙', '🌷', '🌹', '🌺', '🍀', '🍄', '🌴', '🌊', '☀️', '⛅', '❄️', '🌟', '💫',
  '🪐', '🌍', '☁️', '🎈', '🎁', '🎉', '🎮', '🎨', '🎸', '🎤', '📷', '💌', '💡', '🏀', '⚽',
  '🛹', '🏆', '🎯', '🧸', '🪩', '💅', '👟', '🕶️', '🧿', '🔮',
];

export const BASES = {
  lilac: ['Lilac', '#e3d6ff'],
  blush: ['Blush', '#ffd3df'],
  mint: ['Mint', '#c9f2df'],
  sky: ['Sky', '#cfe8ff'],
  lemon: ['Lemon', '#fff3b0'],
  white: ['White', '#fbfbfa'],
  black: ['Black', '#1f2025'],
  clear: ['Clear', '#dfe5ea'],
} as const satisfies Record<string, readonly [string, string]>;

export type BaseKey = keyof typeof BASES;
