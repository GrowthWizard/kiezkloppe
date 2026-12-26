// Die drei Stilrichtungen: Farben, Proportionen, Detailgrad, Licht.
// Alles, was ein Stil an Figuren und Arenen verändert, steht hier.
export const STYLES = {
  kleister: {
    id: 'kleister', name: 'Kleister', claim: 'Berlin als wild plakatierte Wand',
    // Proportionen relativ zum gemeinsamen Skelett
    prop: { leg: .92, torso: 1, head: 1.24, hand: 1.4, foot: 1.3, girth: 1.06, arm: 1, scale: 1 },
    seg: [20, 14], limbSeg: 14, noise: 0, flat: false, outline: .02, fps: 0,
    fighters: {
      hotte: { main: '#2f63f0', second: '#ffc91f', accent: '#ff4f7d', dark: '#241a3d', skin: '#f5ab8c', hair: '#8c4327', metal: '#d9dfe6' },
      raya:  { main: '#33264f', second: '#ff3d8e', accent: '#d6ff4a', dark: '#1d1433', skin: '#9a5638', hair: '#ff3d8e', metal: '#dfe3f2' },
      kalle: { main: '#12b48d', second: '#ff6a1f', accent: '#ffe04a', dark: '#1f2a4a', skin: '#edb98f', hair: '#6b3a1e', metal: '#e6ecee' },
      moni:  { main: '#8b54f0', second: '#fff3dc', accent: '#ff4f4f', dark: '#33204f', skin: '#f0b48a', hair: '#ffb01f', metal: '#ffd84a' },
    },
    arena: {
      leo:    { sky: '#ffbe3b', sun: '#ff6a4d', ground: '#e9ded0', slab: '#cdbfd0', brick: '#f0744f', brick2: '#d9563f', stone: '#fff0d8', roof: '#4a3a86', leaf: '#16a57f', leaf2: '#0c7f72', trunk: '#5a3350', wood: '#b9683f', metal: '#3d4b8f', facA: '#ff94a8', facB: '#8fd8d2', facC: '#ffe28a', win: '#3b2b6b', winLit: '#fff6c9', far: '#ff9a4d', awnA: '#ff4f7d', awnB: '#fff3dc', dark: '#241a3d', crowd: ['#2f63f0', '#ff4f7d', '#12b48d', '#8b54f0', '#ff8a2a', '#ffe04a'] },
      bruecke:{ sky: '#6f55e8', sun: '#ff9ac2', ground: '#cfc5de', slab: '#b1a2cf', brick: '#e0607a', brick2: '#c04468', stone: '#ffe6cf', roof: '#2f2660', leaf: '#19b08f', leaf2: '#0f7f86', trunk: '#5a3350', wood: '#c97a45', metal: '#1fa38f', metal2: '#137a78', facA: '#ff8f77', facB: '#7fd6d8', facC: '#ffd873', win: '#33265f', winLit: '#ffe88a', far: '#8f74f5', awnA: '#ff4f7d', awnB: '#fff3dc', dark: '#241a3d', train: '#ffc91f', train2: '#ff4f7d', crowd: ['#2f63f0', '#ff4f7d', '#12b48d', '#ffc91f', '#ff8a2a', '#fff3dc'] },
    },
  },
  sperrstunde: {
    id: 'sperrstunde', name: 'Sperrstunde', claim: 'Nachts um vier, geschnitzt aus Beton und Laternenlicht',
    prop: { leg: 1.1, torso: 1.04, head: .95, hand: 1.08, foot: 1.05, girth: .95, arm: 1.05, scale: .93 },
    seg: [8, 6], limbSeg: 6, noise: 0, flat: true, outline: 0, fps: 0,
    fighters: {
      hotte: { main: '#3d5a86', second: '#c99a3c', accent: '#a8433a', dark: '#23242c', skin: '#c98f74', hair: '#8a8078', metal: '#c2b48c' },
      raya:  { main: '#2b2d38', second: '#d23f6d', accent: '#7ff0c8', dark: '#17181f', skin: '#80503a', hair: '#e8e2d6', metal: '#b9c2c9' },
      kalle: { main: '#3f7a68', second: '#e07a2c', accent: '#f2e6b8', dark: '#2a2f3a', skin: '#c79a78', hair: '#4a2f22', metal: '#c4cacc' },
      moni:  { main: '#7d3f63', second: '#d8c9a8', accent: '#d9a441', dark: '#2a2028', skin: '#d0a07e', hair: '#c4622d', metal: '#d9b45a' },
    },
    arena: {
      leo:    { sky: '#13233a', sun: '#e8d9a8', ground: '#4c525c', slab: '#3c424c', brick: '#8a4a38', brick2: '#6d382c', stone: '#a39a86', roof: '#2f3a44', leaf: '#3f5a48', leaf2: '#2c4438', trunk: '#3a2f2a', wood: '#6e4f38', metal: '#39463f', facA: '#5d5a62', facB: '#4f5a60', facC: '#6b6253', win: '#161d28', winLit: '#ff9a35', far: '#1d2f49', awnA: '#8f3a34', awnB: '#b8ac90', dark: '#16181e', crowd: ['#3a4150', '#4d3f45', '#37484a', '#5a4a3c', '#43405a', '#2f3640'] },
      bruecke:{ sky: '#101c2c', sun: '#c9d6d6', ground: '#474a50', slab: '#383b42', brick: '#7d4334', brick2: '#5f3329', stone: '#8d877a', roof: '#26303a', leaf: '#3f5a48', leaf2: '#2c4438', trunk: '#3a2f2a', wood: '#6e4f38', metal: '#41685a', metal2: '#2e4c43', facA: '#4c4f58', facB: '#454f57', facC: '#5a5449', win: '#141b26', winLit: '#ff9a35', far: '#192a40', awnA: '#8f3a34', awnB: '#b8ac90', dark: '#14161c', train: '#a9a08a', train2: '#7a2f35', crowd: ['#3a4150', '#4d3f45', '#37484a', '#5a4a3c', '#43405a', '#2f3640'] },
    },
  },
  knete: {
    id: 'knete', name: 'Knete', claim: 'Trickfilm vom Küchentisch, alles von Hand geknetet',
    prop: { leg: .56, torso: .84, head: 1.72, hand: 1.42, foot: 1.35, girth: 1.28, arm: .78, scale: 1.18 },
    seg: [26, 18], limbSeg: 16, noise: 1, flat: false, outline: 0, fps: 12,
    fighters: {
      hotte: { main: '#4f86c6', second: '#f0b429', accent: '#d8452e', dark: '#4a3b3a', skin: '#f3b79a', hair: '#9a5a34', metal: '#c9ccd1' },
      raya:  { main: '#57506b', second: '#ef6f9a', accent: '#a9d94f', dark: '#3a3446', skin: '#9c6246', hair: '#ef6f9a', metal: '#d6d3e0' },
      kalle: { main: '#6fae5a', second: '#ee8434', accent: '#f6dc6a', dark: '#4b5a78', skin: '#f0c49c', hair: '#8a5230', metal: '#d3d6d8' },
      moni:  { main: '#a978c9', second: '#fbeed7', accent: '#d8452e', dark: '#5a4262', skin: '#f4c2a0', hair: '#e8973a', metal: '#f0c94a' },
    },
    arena: {
      leo:    { sky: '#a9d8e6', sun: '#f7d65a', ground: '#dccbb0', slab: '#c7b496', brick: '#d9795a', brick2: '#c4624a', stone: '#f3e4c8', roof: '#8a6a78', leaf: '#7db356', leaf2: '#5f9a4c', trunk: '#8a5f45', wood: '#c08a58', metal: '#6f8f8a', facA: '#f0b7a6', facB: '#b4d3b8', facC: '#f3d58e', win: '#6d86a0', winLit: '#fbf0b8', far: '#bfe0dc', awnA: '#d8452e', awnB: '#fbeed7', dark: '#5a4a48', crowd: ['#4f86c6', '#d8452e', '#6fae5a', '#a978c9', '#ee8434', '#f0b429'] },
      bruecke:{ sky: '#f2c3a2', sun: '#f58f6a', ground: '#cdbfae', slab: '#b8a893', brick: '#c96f56', brick2: '#b05a47', stone: '#efdcc0', roof: '#7d6472', leaf: '#7db356', leaf2: '#5f9a4c', trunk: '#8a5f45', wood: '#c08a58', metal: '#79a896', metal2: '#5d8c7c', facA: '#e9a898', facB: '#a9c9bd', facC: '#eccb84', win: '#5f7690', winLit: '#fbeaa6', far: '#e8a992', awnA: '#d8452e', awnB: '#fbeed7', dark: '#5a4a48', train: '#f0b429', train2: '#4f86c6', crowd: ['#4f86c6', '#d8452e', '#6fae5a', '#a978c9', '#ee8434', '#fbeed7'] },
    },
  },
};
export const STYLE_IDS = Object.keys(STYLES);
// Spielerfarbe plus Form, damit sie auch ohne Farbensehen unterscheidbar sind
export const PLAYERS = [
  { n: 'P1', color: '#ffd21f', shape: 'kreis' },
  { n: 'P2', color: '#27c7f5', shape: 'raute' },
  { n: 'P3', color: '#ff5a4a', shape: 'dreieck' },
  { n: 'P4', color: '#7be04b', shape: 'quadrat' },
];
