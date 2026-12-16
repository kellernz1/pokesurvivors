const PALETTE = {
  k: '#23374c',
  w: '#fffae4',
  b: '#477f9c',
  c: '#8dd9df',
  r: '#c7504e',
  o: '#ed9d60',
  y: '#ffe08c',
  g: '#579875',
} as const;

// Each character represents one pixel inside a 16 × 16 icon.
const PIXELS = {
  language: [
    '................',
    '..kkkkkkkkk.....',
    '.kwwwwwwwwwk....',
    '.kwkwwwkwwwk....',
    '.kwwwwwwwwwk....',
    '.kwwkwkwkwwwkkk.',
    '.kwwwwwwwkcccck.',
    '..kkkkkkkckccck.',
    '...kwk..kccccck.',
    '...kk...kckckck.',
    '........kccccck.',
    '........kccckk..',
    '.........kkck...',
    '...........kk...',
    '................',
    '................',
  ],
  sound: [
    '................',
    '................',
    '.......kk.......',
    '......kyk...b...',
    '.....koyk...b...',
    '.kkkkooyk....b..',
    '.kyyooyyk.c..b..',
    '.kyyooyyk..c..b.',
    '.kyyooyyk..c..b.',
    '.kyyooyyk.c..b..',
    '.kkkkooyk....b..',
    '.....koyk...b...',
    '......kyk..b....',
    '.......kk.......',
    '................',
    '................',
  ],
  shake: [
    '................',
    '....kkkkkkkk....',
    '...kbbbbbbbbk...',
    '.r.kbkkkkkkbk.r.',
    '..rkbkcccckbkr..',
    '.r.kbkccgckbk.r.',
    '..rkbkcggckbkr..',
    '.r.kbkgcgckbk.r.',
    '..rkbkkkkkkbkr..',
    '.r.kbbbbbbbbk.r.',
    '....kkkkkkkk....',
    '.......kk.......',
    '.....kkbbkk.....',
    '.....kkkkkk.....',
    '................',
    '................',
  ],
  vibration: [
    '................',
    '......kkkk......',
    '.....krrrrk.....',
    '.y...kokkkk...y.',
    '..y..krccck..y..',
    '.y...krccck...y.',
    '..y..krrrrk..y..',
    '.y...krkrrk...y.',
    '..y..kkkrok..y..',
    '.y...krkrrk...y.',
    '..y..krryrk..y..',
    '.y...krrrrk...y.',
    '......kkkk......',
    '................',
    '................',
    '................',
  ],
  exit: [
    '................',
    '...kkkkkkkk.....',
    '...kwyyyyyk.....',
    '...kwyyyyyk.....',
    '...kwyyyyyk.....',
    '...kwyyyyyk.k...',
    '...kwyyyyyk.kk..',
    '...kwykrrrrrrrr.',
    '...kwykrrrrrrrr.',
    '...kwyyyyyk.kk..',
    '...kwyyyyyk.k...',
    '...kwyyyyyk.....',
    '...kkkkkkkk.....',
    '..bbbbbbbbbb....',
    '................',
    '................',
  ],
} as const;

type MenuIcon = keyof typeof PIXELS;

function pixelShadows(rows: readonly string[]): string {
  return rows.flatMap((row, y) => [...row].flatMap((pixel, x) => {
    const color = PALETTE[pixel as keyof typeof PALETTE];
    return color ? [`${x * 2}px ${y * 2}px ${color}`] : [];
  })).join(',');
}

const ICON_SHADOWS = {
  language: pixelShadows(PIXELS.language),
  sound: pixelShadows(PIXELS.sound),
  shake: pixelShadows(PIXELS.shake),
  vibration: pixelShadows(PIXELS.vibration),
  exit: pixelShadows(PIXELS.exit),
};

export function menuIcon(icon: MenuIcon): string {
  return `<span class="pixel-menu-icon" aria-hidden="true"><span style="box-shadow:${ICON_SHADOWS[icon]}"></span></span>`;
}
