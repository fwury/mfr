// Real shops on the streets the game shows, and how their signs are lettered and hung: [look, changes to the front]. See signs.js for what a look holds.
// Looks marked * follow a photograph of the shop. The others have a real name and a sign of our own, because we haven't seen theirs. No logos are drawn, and nobody here has anything to do with the game.
// Shops not listed (a pharmacy, a launderette, a few made-up ones) get a look of their own from lookFor().
const plain = { awning: null, stripe: null }, han = { fa: 'han', ka: 0.62 };
export const STORES = {
  /* ---- Queen Street West ---- */
  'Steve’s': [{ at: ['vee'], f: 'seventies', c: '#e3c35a', g: '#101b3e', l2: 'MUSIC STORE', f2: 'roman', ribbon: '#f2c51b', fx: 'deep' }, { front: '#1b4a55' }], // *
  'Cameron House': [{ at: ['board'], f: 'black', c: '#f2c230', g: '#14224a', fx: 'edge', eg: '#1f6b3a', h: 0.62, w: 1, u: true }, { front: '#14224a', wall: 'paint', tint: '#1f6a70', ...plain }], // *
  'Rotate This': [{ at: ['board'], f: 'anton', c: '#e9e4d6', g: '#1b1b1d', h: 1.15, w: 1, u: true, fx: 'deep', space: 0.03 }, { front: '#2a2a2c', wall: 'paint', tint: '#8d8d8a', ...plain }], // *
  'Peter Pan': [{ at: ['neon', 'blade'], f: 'kaushan', c: '#ffffff', cn: '#ff4a36', g: '#b3261e', gb: '#b3261e', cb: '#ffffff', slim: true }, { front: '#1b2a30', ...plain }], // *
  'Terroni': [{ at: ['board', 'window'], f: 'rokkitt', c: '#f2f0ea', g: '#3a2e28', h: 0.72, w: 1, u: true, fx: 'deep', space: 0.05 }, { front: '#3a2e28', ...plain }], // *
  'Sud Forno': [{ at: ['awning', 'tall', 'neon'], f: 'geo', c: '#f4f4f4', g: '#15120f', up: 'SUD', cn: '#ff7ab8', u: true, w: 0.5 }, { front: '#1d1a17' }], // *
  'Toy Terminal': [{ at: ['board'], f: 'round', c: '#b4322b', g: '#f5c400', h: 1.25, w: 0.6, u: true, edge: '#b4322b', fx: 'edge' }, { front: '#2b2d30' }], // *
  'Tom’s Family Restaurant': [{ at: ['box'], f: 'black', c: '#b3231b', g: '#fbf8ee', l2: 'ALL DAY BREAKFAST', h: 0.8, w: 0.9, u: true, c2: '#1d3f7a' }, { front: '#6b2f2a', ...plain }], // *
  'Frankie’s': [{ at: ['awning'], f: 'western', c: '#f1ead8', g: '#2b2422', u: true, l2: 'RESTAURANT', stripe: '#3a322f' }, { front: '#3a2a22' }], // *
  'Kam Mun Supermarket': [{ at: ['board'], f: 'black', c: '#1f6b3a', g: '#f6f3e8', h: 0.95, w: 1, u: true, l2: '超級市場   GROCERIES  •  PRODUCE', f2: 'hansans', c2: '#b3231b' }, { front: '#2f5a3c' }], // *
  'William’s Shoe Store': [{ at: ['board'], f: 'righteous', c: '#ff8a5a', g: '#123a2c', h: 0.72, w: 0.7, glow: true, edge: '#d8e6d2' }, { front: '#1f5f45', wall: 'paint', tint: '#2f7a5a', ...plain }], // described in the news
  'Horseshoe Tavern': [{ at: ['box', 'blade'], f: 'western', c: '#1b1b1b', g: '#fbf6e4', l2: 'LIVE MUSIC', c2: '#b3231b', h: 0.95, w: 1, u: true, say: 'The Horseshoe', gb: '#b3231b', cb: '#ffe7a8', glow: true, bulbs: true }, plain],
  'Type Books': [{ at: ['window', 'blade'], f: 'typed', c: '#f7f3e6', g: '#1b1d1e', say: 'TYPE', round: true }, { front: '#2f5068', ...plain }],
  'Dufflet': [{ at: ['letters', 'blade'], f: 'playfair', c: '#f4d9e0', g: '#5a2a3a', w: 0.45, left: true, round: true, gb: '#f4d9e0', cb: '#5a2a3a', l2: null }, { front: '#5a2a3a' }],
  'Prague Deli': [{ at: ['board'], f: 'gothic', c: '#f1cf7a', g: '#4a1a1c', h: 0.72, w: 0.8, l2: 'FINE FOOD', f2: 'roman' }, { front: '#4a1a1c' }],
  'Vienna Home Bakery': [{ at: ['awning', 'window'], f: 'brush', c: '#5a2a1c', g: '#f1e3c2', cw: '#fff3d8', w: 0.8, stripe: '#f8f1de' }, { front: '#7a4a2a' }],
  'Kops Records': [{ at: ['board', 'tall'], f: 'bungee', c: '#1a1a1a', g: '#ffd21f', h: 0.9, w: 1, u: true, up: 'RECORDS' }, { front: '#1d1d1f' }],
  'Black Market': [{ at: ['letters', 'wall'], f: 'marker', c: '#ffffff', g: '#111', w: 0.7, u: true, cp: '#f0ece0', l2: null }, { front: '#131517' }],
  'The Rivoli': [{ at: ['tall', 'board'], f: 'deco', c: '#ffe08a', g: '#16233f', up: 'RIVOLI', h: 0.58, w: 0.6, u: true, bulbs: true }, { front: '#16233f', ...plain }],
  'The Rex': [{ at: ['box'], f: 'fatslab', c: '#ffffff', g: '#a3231b', l2: 'HOTEL  •  JAZZ & BLUES BAR', h: 0.9, w: 1, u: true, bulbs: true }, { front: '#3a2422', floors: 2 }],
  'Café Crêpe': [{ at: ['neon', 'awning'], f: 'kaushan', c: '#ffffff', g: '#a3231b', cn: '#ff5a48' }, {}],

  /* ---- Kensington Market ---- */
  'Sanagan’s': [{ at: ['board'], f: 'brush', c: '#c8283a', g: '#5b3b26', h: 0.78, w: 1, plank: true, right: 'MEAT LOCKER', fr: 'josefin', cr: '#f5f1e6' }, { front: '#5b3b26', awning: '#c8283a', stripe: '#ffffff' }], // *
  'Good Luck Shop': [{ at: ['board'], f: 'black', c: '#c4262e', g: '#4b5bb5', h: 0.95, w: 1, u: true, fx: 'edge', edge: '#ffffff', l2: 'Gifts, Toys, Souvenirs, Hats, Cassette Tapes, Film, Kitchenware, Etc.', c2: '#ffffff' }, { awning: '#3f6fa8', stripe: '#3f6fa8' }], // *
  'Heartbreak Chef': [{ at: ['board'], f: 'kaushan', c: '#f4f0ec', g: '#17171a', h: 0.8, w: 0.7, l2: 'COMFORT FOOD', c2: '#e23b3b', left: true }, { front: '#2a2a2d', awning: '#a8232b', stripe: '#a8232b' }], // *
  'Casa Acoreana': [{ at: ['blade', 'wall'], f: 'roman', c: '#2b3a38', g: '#f4f4ee', gb: '#f4f4ee', cb: '#2b3a38', round: true, say: 'CASA', cp: '#f4f4ee', l2: 'COFFEE STOP' }, { awning: '#1f8a5f', stripe: '#ffffff' }], // *
  'Off The Truck': [{ at: ['board'], f: 'seventies', c: '#f4e92a', g: '#f08a1c', g2: '#ffd94a', h: 1.05, w: 1, l2: 'NICE THINGS', c2: '#2f6b2f', f2: 'round', fx: 'deep' }, { awning: '#6b4a30', stripe: '#6b4a30' }], // *
  'Carlos’ House of Spice': [{ at: ['board'], f: 'playfair', c: '#ffffff', g: '#141414', mid: '#c4202b', y: 3.72, h: 1.25, w: 1, l2: 'SPICE OF YOUR LIFE  •  SINCE 1975', c2: '#d9cf5a' }, { wall: 'paint', front: '#8a2a22', ...plain }], // *
  'Tom’s Place': [{ at: ['board', 'awning'], f: 'book', c: '#f0e4c4', g: '#1f3324', h: 0.7, w: 0.8, edge: '#c9a24a', fx: 'deep', l2: 'CELEBRATING 50 YEARS IN BUSINESS' }, { front: '#1f3324' }], // *, colours ours
  'Exile': [{ at: ['giant'], f: 'anton', c: '#c5301e', g: '#e8d84a', u: true, say: 'EXILE' }, { wall: 'paint', tint: '#e8d84a', front: '#3a2422', ...plain }], // *
  'Courage My Love': [{ at: ['disc'], f: 'round', c: '#1b1f24', g: '#a9cbcb', u: true }, { front: '#3e8fc4', ...plain }], // *
  'Perola’s Supermarket': [{ at: ['wall', 'box'], f: 'marker', c: '#1f6b3a', g: '#fff6dc', cp: '#3f7fd0', h: 0.66, w: 0.6, l2: null }, plain], // the wall *
  'Cheese Magic': [{ at: ['board'], f: 'lobster', c: '#ffe27a', g: '#5a2a6e', h: 0.84, w: 0.9, fx: 'deep' }, plain],
  'New Seaway Fish Market': [{ at: ['box'], f: 'black', c: '#ffffff', g: '#1f5fae', g2: '#3f9fd8', h: 0.9, w: 1, u: true, l2: 'FRESH FISH DAILY  •  LIVE LOBSTER' }, {}],
  'Seven Lives': [{ at: ['window', 'blade'], f: 'marker', c: '#f7f3e6', g: '#14181c', u: true, round: true, say: '7 LIVES', l2: 'TACOS Y MARISCOS' }, plain],
  'Rasta Pasta': [{ at: ['board'], f: 'bungee', c: '#ffd21f', g: '#1f6b2f', g2: '#b3231b', h: 0.95, w: 1, l2: 'JERK CHICKEN  •  PASTA', c2: '#fff3c4', fx: 'deep' }, plain],
  'Moonbean Coffee': [{ at: ['letters', 'blade'], f: 'cooper', c: '#f2dca8', g: '#3a2416', w: 0.7, round: true, say: 'Moon bean' }, { front: '#3a2416' }],
  'Pancho’s Bakery': [{ at: ['board', 'window'], f: 'fatslab', c: '#ffffff', g: '#c4362b', h: 0.8, w: 1, l2: 'CHURROS', c2: '#ffe27a', f2: 'marker' }, {}],
  'Bungalow': [{ at: ['letters'], f: 'righteous', c: '#f7efe0', g: '#c8622f', w: 0.5, left: true }, { front: '#c8622f' }],
  'Paradise Bound': [{ at: ['window', 'board'], f: 'seventies', c: '#ffb12e', g: '#1f2a3f', h: 0.72, w: 0.8, l2: 'RECORDS  •  BOOKS' }, {}],
  'Jumbo Empanadas': [{ at: ['awning', 'blade'], f: 'black', c: '#fff6dc', g: '#1f4f8f', u: true, w: 0.9, say: 'JUMBO', gb: '#c4262e', stripe: '#1f4f8f' }, {}],
  'Blue Banana Market': [{ at: ['board', 'blade'], f: 'round', c: '#ffd84a', g: '#1f4f9f', h: 1.0, w: 1, fx: 'deep', round: true, say: 'Blue Banana' }, {}],

  /* ---- Chinatown ---- */
  'Rol San Restaurant': [{ at: ['box', 'blade'], ...han, alt: '龍笙棧', f: 'deco', c: '#fff6d8', g: '#d8202a', edge: '#fff6d8', h: 1.1, w: 1, u: true, say: 'ALL DAY DIM SUM', gb: '#f5e81e', cb: '#c8202a', glow: true }, plain], // *
  'King’s Noodle': [{ at: ['box', 'window', 'blade'], ...han, alt: '富豪麵家', f: 'black', c: '#ffe9a8', g: '#b81c22', h: 1.05, w: 0.94, u: true, slim: true, say: '富豪麵家', sf: 'han', gb: '#2a1512', cb: '#ffcf6a', glow: true, cw: '#e9e4dc' }, { ...plain }], // the glass *
  'Ding Dong Pastries & Cafe': [{ at: ['box'], ...han, alt: '叮咚餅屋', f: 'black', c: '#c3202a', g: '#f4e11c', h: 1.1, w: 0.96, u: true, strip: ['#d9263a', 'FRESH BAKED  新鮮麵包  SPECIAL AFTER 7'] }, plain], // *
  'Dumpling House Restaurant': [{ at: ['box', 'blade'], fa: 'hansans', ka: 0.72, alt: '餃子樓', ca: '#ffffff', f: 'condensed', c: '#f2d23a', g: '#d3202b', h: 1.25, w: 0.5, u: true, say: '餃子樓', sf: 'han', slim: true, gb: '#7a1418', cb: '#ffffff', glow: true }, plain], // *
  'Nguyen Huong Food': [{ at: ['box', 'tall'], fa: 'hansans', ka: 0.56, alt: '源香麵飽', ca: '#d2232a', f: 'fatslab', c: '#ffffff', g: '#f7d516', g2: '#c9202b', h: 1.1, w: 1, u: true, up: '越式麵飽', uf: 'hansans', tg: '#f7d516', tc: '#c9202b' }, { floors: 2, ...plain }], // *
  'Great Mountain Ginseng Co.': [{ at: ['box', 'blade'], ...han, alt: '大山行', f: 'black', c: '#c5202a', g: '#f1eee8', h: 1.05, w: 1, u: true, round: true, say: '大山行', sf: 'han', gb: '#121212', cb: '#ffd23c', glow: true }, plain], // *
  'You & Me Canada Gift': [{ at: ['board', 'tall'], f: 'anton', c: '#e0303a', g: '#1b1b1b', h: 0.95, w: 1, u: true, fx: 'edge', up: 'GIFTS', tg: '#f6f4ee', tc: '#c8202b' }, { floors: 2, awning: '#2f5f9f', stripe: '#2f5f9f' }], // *
  'Tech Zone': [{ at: ['board'], f: 'righteous', c: '#ffffff', g: '#15181a', h: 0.86, w: 1, l2: 'PERSONALIZE YOUR PHONE  手機配件', f2: 'hansans', c2: '#3fb8b0' }, { front: '#23282c', awning: '#3a3f45', stripe: '#e9e9e4' }], // *
  'Shi Miaodao': [{ at: ['letters', 'blade'], fa: 'hansans', ka: 0.66, alt: '過橋米線', f: 'book', c: '#ffffff', g: '#8b8d90', w: 0.7, u: true, say: '過橋米線', sf: 'hansans', slim: true, gb: '#141414', cb: '#ffffff', glow: true }, { front: '#85888c', ...plain }], // *
  'Swatow Restaurant': [{ at: ['box', 'blade'], ...han, alt: '汕頭小食家', f: 'fatslab', c: '#fff3c8', g: '#1f6b4a', h: 1.1, w: 1, u: true, say: '汕頭', sf: 'han', slim: true, gb: '#b3201c', cb: '#ffe9a0', glow: true }, {}],
  'Tap Phong Trading Co.': [{ at: ['box'], side: true, fa: 'hansans', alt: '廚具', ca: '#c4202b', f: 'black', c: '#1f4f9f', g: '#fbfaf4', h: 0.9, w: 1, u: true, l2: 'RESTAURANT SUPPLY  •  KITCHENWARE', c2: '#c4202b' }, {}],
  'Hua Sheng Supermarket': [{ at: ['box', 'blade'], ...han, alt: '華盛超級市場', f: 'black', c: '#ffffff', g: '#1f7a3f', h: 1.05, w: 1, u: true, say: '生果', sf: 'han', slim: true, gb: '#f5e81e', cb: '#b3201c', glow: true }, { stripe: '#f6f0dc' }],
  'Ten Ren’s Tea': [{ at: ['box', 'blade'], ...han, side: true, alt: '茗茶', f: 'playfair', c: '#f4dfa0', g: '#1f4f38', h: 0.9, w: 1, round: true, say: '茶', sf: 'han', gb: '#f4dfa0', cb: '#1f4f38', glow: true }, {}],
  'Kim Moon Bakery': [{ at: ['box', 'window'], ...han, alt: '麵包西餅', f: 'cooper', c: '#fff6dc', g: '#d9702a', h: 1.0, w: 0.9, cw: '#ffe9a0' }, plain],
  'East Gate Books': [{ at: ['letters', 'blade'], side: true, alt: '書', f: 'book', c: '#ffe0a0', w: 0.8, say: '書店', sf: 'han', slim: true, gb: '#f4ead2', cb: '#7a2320' }, {}],
  'Jade & Silk': [{ at: ['window', 'board'], side: true, alt: '絲綢', f: 'formal', c: '#fff0c0', g: '#1f5f4f', h: 0.7, w: 0.9 }, {}],
  'Happy Flowers': [{ at: ['awning'], side: true, fa: 'hansans', alt: '鮮花', f: 'round', c: '#ffffff', g: '#c2507a', stripe: '#c2507a' }, {}],
  'Golden Scissors': [{ at: ['board', 'window'], side: true, fa: 'hansans', alt: '髮型', f: 'fatface', c: '#2a1d10', g: '#e6c15a', h: 0.8, w: 0.8 }, {}],

  /* ---- Dundas Street West ---- */
  'Caldense Bakery': [{ at: ['letters'], f: 'anton', c: '#1f3a86', g: '#d9c79a', u: true, w: 0.94, space: 0.1, fx: 'deep' }, { front: '#d9c79a', awning: '#2f5a9f', stripe: '#2f5a9f' }], // *
  'The Lakeview': [{ at: ['board', 'neon'], over: 2.7, f: 'deco', c: '#ff5346', g: '#1e1838', glow: true, h: 0.9, u: true, say: '', cn: '#ff4b3e', nt: 'TAKE AWAY' }, { front: '#c9c6c0', wall: 'paint', tint: '#e6e2d8', ...plain }], // *
  'Brazil Bakery & Pastry': [{ at: ['box', 'window'], f: 'geo', c: '#5b5b57', g: '#efe9d2', h: 0.72, w: 0.6, l2: 'PASTELARIA EUROPEIA  •  PÃO QUENTE', cw: '#ffffff' }, { front: '#1f4a3a' }], // *
  'Eden': [{ at: ['blade', 'board'], f: 'rokkitt', c: '#ffffff', g: '#2c4fa0', h: 0.56, w: 0.9, u: true, slim: true, say: 'E D E N', space: 0.3, glow: true }, { front: '#2c4fa0', ...plain }], // *
  'The Communist’s Daughter': [{ at: ['box', 'chalk'], f: 'black', c: '#b3231b', g: '#f6d23a', h: 0.72, w: 0.8, u: true, old: 'NAZARÉ SNACK BAR' }, { ...plain }], // described in an article: the last shop's sign was never taken down
  'The Beauty Collective': [{ at: ['window', 'board'], f: 'geo', c: '#dff3f0', g: '#f4f1e6', edge: '#2e7cc4', h: 0.7, w: 1, u: true, l2: 'FACIALS / BROWS / BEAUTY', old: 'DUFFERIN VARIETY', oc: '#5e97cf', of: 'josefin' }, { front: '#2a3a40', ...plain }], // *: an old sign kept above a new shop
  'Nova Era Bakery': [{ at: ['box'], f: 'cooper', c: '#ffffff', g: '#1f6b3a', g2: '#b3231b', h: 0.95, w: 1, l2: 'PADARIA  •  PASTELARIA  •  CAFÉ' }, {}],
  'The Garrison': [{ at: ['letters'], f: 'fatslab', c: '#f4efe2', g: '#17191b', w: 0.55, u: true }, { front: '#17191b' }],
  'Lula Lounge': [{ at: ['neon', 'wall'], f: 'lobster', c: '#ffcf4a', g: '#5a1f4f', cn: '#ff5fa8', cp: '#ffcf4a' }, { front: '#5a1f4f', ...plain }],
  'Stephen Bulger Gallery': [{ at: ['window'], f: 'geo', c: '#f4f4f2', g: '#1b1d1e', left: true }, { front: '#e4e3df', ...plain }],
  'L & C Yours in Hair': [{ at: ['disc'], f: 'formal', c: '#f4f4f4', g: '#1b1b1e', dc: '#f4f4f4', say: 'L & C', l2: 'YOURS IN HAIR' }, { front: '#c4532a', ...plain }], // *
  'The Federal': [{ at: ['letters', 'blade'], f: 'oswald', c: '#f4f1ea', g: '#1f3a34', w: 0.5, u: true, round: true, say: 'FED' }, { front: '#1f3a34' }],
  'Get Well': [{ at: ['tall', 'window'], f: 'bebas', c: '#ffffff', g: '#b3231b', up: 'GET WELL', u: true }, { front: '#1b1b1d', floors: 2 }],

  /* ---- Bloor Street West ---- */
  'Paradise': [{ at: ['tall', 'marquee'], f: 'deco', c: '#f4d58a', g: '#16302a', up: 'PARADISE', bulbs: true, edge: '#3fae7a', say: 'TONIGHT 7 PM|SILENT FILM & PIANO' }, { front: '#3a2f22', wall: 'paint', tint: '#cfb98a', floors: 2, ...plain }], // *
  'Rialto': [{ at: ['letters'], f: 'deco', c: '#8ff0f2', g: '#3a2c22', w: 0.5, u: true, glow: true }, { front: '#3a2c22', tint: '#8a6a4a', ...plain }], // *
  'Duffy’s Tavern': [{ at: ['letters', 'blade'], f: 'roman', c: '#e0403a', g: '#26282b', w: 0.5, u: true, glow: true, gb: '#a3231b', cb: '#fff0c8', say: 'DUFFY’S' }, { front: '#26282b', wall: 'paint', tint: '#4a4d52', ...plain }], // *
  'Long & McQuade': [{ at: ['letters'], f: 'geo', c: '#e0ab22', g: '#8f8a80', w: 0.86, fx: 'deep' }, { front: '#6f6b63', wall: 'paint', tint: '#b9b3a6', ...plain }], // *
  'Wine Rack': [{ at: ['letters', 'blade'], f: 'round', c: '#ffffff', g: '#4a2a6b', w: 0.5, low: true, fx: 'deep' }, { front: '#4a2a6b', ...plain }], // *
  'Glossix': [{ at: ['board'], f: 'playfair', c: '#c48f22', g: '#c9d3dc', h: 0.8, w: 1, low: true, l2: 'Nail Spa', f2: 'geo', left: true }, { front: '#dfe3e6', ...plain }], // *
  'Tara Thrift': [{ at: ['board'], f: 'roman', c: '#c98a1e', g: '#8a6a44', h: 0.8, w: 1, u: true }, { front: '#6b5236', ...plain }], // *
  'Bloor Convenience': [{ at: ['box'], f: 'roman', c: '#5a4a3a', g: '#e6dec4', h: 0.66, w: 1, u: true, tab: ['#c4161c', 'COLD DRINKS'] }, {}], // a shop whose name can't be read in the photo *
  'The Nuthouse': [{ at: ['board', 'nut'], f: 'cooper', c: '#fff3d0', g: '#6b4220', h: 0.8, w: 0.94, l2: 'BULK  •  NUTS  •  SPICES' }, { front: '#6b4220', ...plain }], // the giant walnut is real
  'The Monkey’s Paw': [{ at: ['window'], f: 'book', c: '#f0dfb0', g: '#1f2a24', l2: 'OLD & UNUSUAL BOOKS' }, { front: '#1f2a24', ...plain }],
  'South Indian Dosa Mahal': [{ at: ['box'], side: true, fa: 'tamil', alt: 'தோசை', f: 'fatslab', c: '#b3231b', g: '#ffe04a', h: 0.95, w: 1, u: true, l2: 'DOSA  •  IDLI  •  TAKE OUT', c2: '#1f6b3a' }, {}],
  'Ba Nôi': [{ at: ['window', 'blade'], f: 'brush', c: '#fff0dc', g: '#2b4a35', round: true }, {}],
  'Electric Bill': [{ at: ['neon'], f: 'kaushan', c: '#ffffff', g: '#15171a', cn: '#ffd24a' }, { front: '#15171a', ...plain }],
  'Siberia Vintage': [{ at: ['wall', 'window'], f: 'fatface', c: '#eef4f8', g: '#1d3a5f', cp: '#eef4f8' }, { front: '#1d3a5f', ...plain }],
  'Burdock': [{ at: ['letters', 'blade'], f: 'josefin', c: '#f4f1ea', g: '#23302b', w: 0.4, u: true, round: true, say: 'BURDOCK' }, { front: '#23302b' }],

  /* ---- The Danforth ---- */
  'Pizza House': [{ at: ['stack', 'window'], f: 'seventies', c: '#d22a3c', g: '#e6dcc4' }, { front: '#3b4150', ...plain }], // *
  'Square Boy': [{ at: ['tiles'], f: 'black', c: '#c8321e', g: '#f0f0ee', grid: '#d23a1e', l2: 'CHARCOAL BROILED HAMBURGERS' }, { front: '#e9e4da', wall: 'paint', tint: '#d23a1e', floors: 1, top: 'plain', awning: '#d23a1e', stripe: '#f4ead2' }], // *
  'Salonica Pant Shop': [{ at: ['board'], f: 'fatslab', c: '#7a2a1c', g: '#efe04a', h: 0.95, w: 0.46, left: true, u: true, l2: 'CUSTOM TAILORING' }, { front: '#5a3d2c', awning: '#6b4a34', stripe: '#f0eadc' }], // *
  'Astoria': [{ at: ['box'], fa: 'greek', ka: 0.3, alt: 'ΕΛΛΗΝΙΚΟΝ', f: 'western', c: '#ffffff', g: '#1f3f7a', h: 1.2, w: 1, u: true, l2: 'shish kebob house', f2: 'cooper', k2: 0.34, bulbs: true }, { front: '#1f3f7a', ...plain }], // the 1983 sign *
  'Mezes': [{ at: ['letters', 'blade'], f: 'josefin', c: '#ffffff', fa: 'greek', alt: 'μεζές', ka: 0.4, g: '#1f5fae', w: 0.7, round: true, u: true }, {}],
  'Messini Authentic Gyros': [{ at: ['box'], side: true, fa: 'greek', alt: 'ΓΥΡΟΣ', f: 'black', c: '#1f4f9f', g: '#fbfaf5', h: 0.9, w: 1, l2: 'SOUVLAKI  •  SALADS  •  TAKE OUT' }, {}],
  'Serano Bakery': [{ at: ['box', 'window'], fa: 'greek', ka: 0.36, alt: 'ΑΡΤΟΠΟΙΕΙΟ', f: 'cooper', c: '#ffffff', g: '#8a4a2a', h: 1.0, w: 0.96 }, {}],
  'Athens Pastries': [{ at: ['box'], side: true, fa: 'greek', alt: 'ΑΘΗΝΑΙ', f: 'playfair', c: '#1f4f9f', g: '#ffffff', edge: '#1f4f9f', h: 0.86, w: 1, l2: 'SPANAKOPITA  •  LOUKOUMADES  •  COFFEE' }, plain],
  'The Big Carrot': [{ at: ['board', 'blade'], f: 'round', c: '#ffffff', g: '#2f7a3a', h: 0.9, w: 1, l2: 'NATURAL FOOD MARKET', c2: '#ffb04a', round: true, say: 'Big Carrot', gb: '#f08a2a' }, {}],
  'Sunkist Fruit Market': [{ at: ['awning', 'box'], f: 'black', c: '#ffffff', g: '#2f7a4a', h: 0.66, w: 1, u: true, stripe: '#2f7a4a', l2: 'FRUIT  •  VEGETABLES  •  FLOWERS' }, {}],
  'Papyrus': [{ at: ['window', 'board'], f: 'roman', c: '#f0d48a', g: '#23283a', h: 0.6, w: 0.5 }, {}],
  'Book City': [{ at: ['board', 'blade'], f: 'rokkitt', c: '#ffffff', g: '#1f5a3c', h: 0.84, w: 1, u: true, say: 'BOOKS', fx: 'deep' }, { front: '#1f5a3c' }],
  'Efes Kebab House': [{ at: ['box', 'chalk'], f: 'black', c: '#ffffff', g: '#b3231b', h: 0.8, w: 0.9, l2: 'DONER  •  PIDE  •  LAHMACUN', c2: '#ffe27a', old: null, chalk: 'Everybody Loves Kebab' }, {}], // the window sign is real

  /* ---- Gerrard India Bazaar ---- */
  'Regency Restaurant': [{ at: ['box', 'blade'], f: 'western', c: '#2fa4d4', g: '#fafafa', h: 1.05, w: 1, u: true, fx: 'deep', l2: 'AUTHENTIC INDIAN CUISINE  L.L.B.O.', f2: 'roman', c2: '#c8283a', say: 'Banquet Facilities', gb: '#fafafa', cb: '#c8283a', glow: true }, plain], // *
  'Sangam Silk Store': [{ at: ['box', 'blade'], f: 'condensed', c: '#ffffff', g: '#1f5fc4', h: 0.84, w: 1, l2: '1421 GERRARD ST. E', say: 'SAREES', gb: '#c8283a', glow: true }, { awning: '#1f4f9f', stripe: '#1f4f9f' }], // *
  'Rana Gems Inc': [{ at: ['board', 'blade'], f: 'roman', c: '#3a4a8a', g: '#c8ccd8', h: 0.7, w: 1, u: true, say: 'GOLD', gb: '#7a1f2c', cb: '#f7d67a', glow: true }, {}], // *
  'MotiMahal': [{ at: ['neon', 'box'], f: 'black', c: '#b3231b', g: '#fff3c4', cn: '#ff3030', h: 0.72, w: 0.94, u: true, l2: 'INDIAN RESTAURANT', c2: '#1f4f9f' }, plain], // the neon *
  'Kohinoor Foods': [{ at: ['awning'], f: 'oswald', c: '#f4f0e8', g: '#5a2a22', u: true, l2: '461-4432', stripe: '#5a2a22' }, {}], // *
  'Kala Kendar': [{ at: ['blade', 'letters'], f: 'lobster', c: '#ffffff', g: '#7a1f4a', gb: '#ffffff', cb: '#d0203c', w: 0.6, glow: true, l2: null }, plain], // *
  'House of 220': [{ at: ['blade', 'board'], f: 'western', c: '#a02020', g: '#e8b820', h: 0.7, w: 0.9, u: true, glow: true }, {}], // *
  'Baldev Paan': [{ at: ['box', 'blade'], f: 'black', c: '#24407c', g: '#eeeade', h: 1.05, w: 1, u: true, l2: 'PAAN-ICE CREAM-SOFT DRINKS-SNACKS  463-PAAN', c2: '#c83040', gb: '#eeeade', cb: '#c83040', glow: true }, { wall: 'paint', tint: '#7ab82e', front: '#e08a3c', ...plain }], // *
  'The Bar-Be-Que Hut': [{ at: ['blade', 'window'], f: 'cooper', c: '#fff6b0', g: '#7a1420', soft: true, glow: true, big: true }, { front: '#7a1420', ...plain }], // *
  'Neelam': [{ at: ['blade', 'neon'], f: 'brush', c: '#f4e8b0', g: '#5a5030', cn: '#ff6fb8' }, plain], // *
  'Chandan Fashion': [{ at: ['tall', 'board'], f: 'black', c: '#ffffff', g: '#5a2a6a', up: 'CHANDAN', u: true, h: 0.66, w: 0.9 }, { wall: 'paint', tint: '#e0409a', floors: 2, top: 'plain', ...plain }], // *
  'Udupi Palace': [{ at: ['board'], f: 'black', c: '#f2c230', g: '#1a1a1a', h: 0.7, w: 1, u: true }, { ...plain }], // *
  'Maharani Emporium': [{ at: ['board'], f: 'book', c: '#ffffff', g: '#d8301e', g2: '#1f6a4a', h: 1.2, w: 1, l2: 'Indian Books • Statues • Puja Items • Handicrafts', k2: 0.24 }, plain], // *
  'Surati Sweet Mart': [{ at: ['box', 'blade'], side: true, fa: 'hindi', alt: 'मिठाई', f: 'cooper', c: '#fff3c4', g: '#c43a5a', h: 0.95, w: 1, say: 'मिठाई', sf: 'hindi', gb: '#ffd24d', cb: '#b3231b', glow: true }, {}],
  'B.J. Supermarket': [{ at: ['box', 'blade'], f: 'fatslab', c: '#ffffff', g: '#2f7a3a', h: 0.9, w: 1, u: true, l2: 'SPICES  •  RICE  •  FRESH VEGETABLES', c2: '#ffd24d', say: 'B.J.', gb: '#ffd24d', cb: '#b3231b', glow: true }, {}],

  /* ---- The Village ---- */
  'Churchmouse & Firkin': [{ at: ['board', 'blade'], f: 'typed', c: '#f2f2f2', g: '#2a2a2a', h: 0.9, w: 1, u: true, l2: 'A FIRKIN PUB', round: true, say: 'FIRKIN', gb: '#b3231b', cb: '#ffffff' }, { front: '#2a2a2a', ...plain }], // *
  'Crews & Tangos': [{ at: ['cloth'], f: 'geo', c: '#c8302c', g: '#f2f0ec', say: 'Crews & Tangos' }, { wall: 'paint', tint: '#1f62c8', front: '#163f86', ...plain }], // *
  'The Drink': [{ at: ['door'], f: 'josefin', c: '#ffffff', g: '#7a93a8', u: true, l2: 'COCKTAIL & PIZZA BAR' }, plain], // *
  'Woody’s': [{ at: ['letters', 'neon'], f: 'western', c: '#ffdf9a', g: '#2a1d16', w: 0.55, cn: '#ff6a3a', nt: 'WOODY’S' }, { front: '#2a1d16', ...plain }],
  'Glad Day Bookshop': [{ at: ['board', 'window'], f: 'rokkitt', c: '#1b1b1b', g: '#ffd21f', h: 0.8, w: 0.94, l2: 'BOOKS  •  COFFEE  •  BAR', u: true }, {}],
  'O’Grady’s': [{ at: ['board', 'blade'], f: 'book', c: '#f1cf7a', g: '#1f4a2f', h: 0.8, w: 1, l2: 'ON CHURCH', edge: '#f1cf7a', round: true, say: 'PUB' }, { front: '#1f4a2f', ...plain }],
  'Pegasus on Church': [{ at: ['box', 'chalk'], f: 'righteous', c: '#ffffff', g: '#3a2a7a', h: 0.7, w: 0.66, left: true, chalk: 'POOL • DARTS • TRIVIA' }, plain],
  'Bella Variety': [{ at: ['box'], f: 'black', c: '#1f4f9f', g: '#ffffff', h: 0.8, w: 1, u: true, tab: ['#c4161c', 'LOTTO • ATM'] }, {}],
  'Storm Crow Manor': [{ at: ['wall', 'letters'], f: 'gothic', c: '#9fe0b0', g: '#1b2a22', cp: '#9fe0b0', w: 0.7 }, { front: '#1b2a22', ...plain }],
  'Ladybug Florist': [{ at: ['awning', 'window'], f: 'kaushan', c: '#ffffff', g: '#b3231b', stripe: '#b3231b', w: 0.8 }, { front: '#1b1b1d' }],
  'Out on the Street': [{ at: ['letters', 'blade'], f: 'bebas', c: '#ffffff', g: '#742a4e', u: true, w: 0.8, round: true, say: 'OUT' }, {}],
  'Sailor': [{ at: ['neon', 'blade'], f: 'lobster', c: '#ffffff', g: '#123a6b', cn: '#7fd0ff', round: true }, { front: '#123a6b', ...plain }],

  /* ---- Cabbagetown ---- */
  'Jet Fuel': [{ at: ['cut'], f: 'bungee', c: '#d8481e', g: '#c8c4ba', w: 0.6, l2: 'Coffee Shop', f2: 'round', u: true }, { front: '#c8c4ba', ...plain }], // *
  'Chew Chew’s Diner': [{ at: ['box', 'blade'], f: 'black', c: '#d8281e', g: '#f4f2ee', h: 0.95, w: 1, u: true, fx: 'deep', slant: true, l2: null, say: 'HOME MADE BURGERS', gb: '#f4f2ee', glow: true }, plain], // *
  'Daniel et Daniel': [{ at: ['letters', 'window', 'blade'], f: 'roman', c: '#4a2a22', g: '#e0d8b0', w: 0.84, l2: 'FINE FOODS  •  PATISSERIE', fx: 'flat', say: 'Open seven days', sf: 'marker', gb: '#1f2422', cb: '#f4f1e6', u: true }, { front: '#e0d8b0', awning: '#4a3830', stripe: '#4a3830' }], // *
  'Maya Bay': [{ at: ['letters'], f: 'marker', c: '#f4f4f4', g: '#141414', w: 0.66, u: true, fx: 'deep' }, { front: '#141414', ...plain }], // *
  'Jamestown Milk': [{ at: ['box'], f: 'black', c: '#c0392b', g: '#f0f0f0', h: 0.9, w: 1, u: true, tab: ['#c4161c', 'ICE COLD'] }, { awning: '#5a4030', stripe: '#5a4030' }], // *
  'Cascading Coin Laundry': [{ at: ['awning'], f: 'black', c: '#2a3a7a', g: '#c8a848', l2: 'WASH AND FOLD  •  ALTERATIONS', stripe: '#c8a848' }, {}], // *
  'Le Yen': [{ at: ['awning'], side: true, alt: '麗燕', f: 'formal', c: '#e8ecd8', g: '#3a8ad0', l2: 'HAIR & SKINCARE SALON', stripe: '#3a8ad0' }, {}], // *
  'Epicure': [{ at: ['letters', 'window'], f: 'playfair', c: '#f1e3c2', g: '#3a1f2a', w: 0.5, l2: null }, {}],
  'House on Parliament': [{ at: ['letters', 'blade'], f: 'book', c: '#f1cf7a', g: '#1b2a3a', w: 0.8, round: true, say: 'The House' }, { front: '#1b2a3a' }],
  'Village Pizza Co.': [{ at: ['box', 'neon'], f: 'lobster', c: '#ffffff', g: '#b3231b', h: 0.8, w: 0.9, nt: 'PIZZA', cn: '#ffb03a' }, {}],

  /* ---- The Beaches ---- */
  'Garden Gate Restaurant': [{ at: ['tall', 'window'], f: 'geo', c: '#fff6e4', g: '#1f2f5a', up: 'GOOD FOOD', tg: '#e2604f', edge: '#ffd24a', l2: 'OPEN KITCHEN' }, { floors: 2, ...plain }], // *
  'Beacher Café': [{ at: ['box', 'blade'], over: 2.6, f: 'deco', c: '#1c1c1c', g: '#f6f2e8', h: 0.66, u: true, edge: '#1c1c1c', glow: true }, { awning: '#efe6d0', stripe: '#efe6d0' }], // *
  'Set Me Free': [{ at: ['letters', 'chalk'], f: 'thin', c: '#ffffff', g: '#7a8238', w: 0.42, left: true, low: true, chalk: 'new things inside!' }, { front: '#7a8238' }], // *
  'Ed’s Real Scoop': [{ at: ['board', 'window'], f: 'marker', c: '#5a2a1c', g: '#f6d87a', h: 0.9, w: 0.9, u: true, l2: 'ICE CREAM  •  GELATO  •  CHOCOLATE' }, {}],
  'Remarkable Bean': [{ at: ['window', 'blade'], f: 'typed', c: '#f4e6c8', g: '#3a2416', round: true }, { front: '#3a2416', ...plain }],
  'The Stone Lion': [{ at: ['letters', 'blade'], f: 'roman', c: '#f1cf7a', g: '#22302c', w: 0.66, u: true, round: true }, { front: '#22302c' }],
  'Murphy’s Law': [{ at: ['board', 'blade'], f: 'book', c: '#f1cf7a', g: '#14301f', h: 0.8, w: 1, u: true, l2: 'PUB & KITCHEN', edge: '#f1cf7a', say: 'Murphy’s' }, { front: '#14301f', ...plain }],
  'Arts on Queen': [{ at: ['letters'], f: 'kaushan', c: '#ffffff', g: '#7a2a5a', w: 0.5, left: true }, { front: '#3f5f7a' }],

  /* ---- Yonge Street, by the square ---- */
  'Fran’s': [{ at: ['box', 'tall'], f: 'lobster', c: '#ffffff', g: '#b3231b', up: 'FRANS', h: 0.9, w: 1, l2: 'RESTAURANT  •  OPEN LATE' }, { ...plain }],
  'BMV Books': [{ at: ['box', 'neon'], f: 'black', c: '#ffd21f', g: '#14181c', h: 0.9, w: 1, u: true, nt: 'BOOKS', cn: '#ffcf3a' }, { ...plain }],
};
/** A real shop's own front and sign laid over the street's; any other shop is left as it is. */
export const dressed = (o) => { const s = STORES[o.name]; return s ? { ...o, blade: undefined, ...s[1], look: s[0] } : o; };
