// Catalogue v2: photos for the Noor line and a Designer section with real fragrance houses.
// Applied once to an existing database (see db.js). Designer prices and stock are
// placeholders: set your real prices in /admin before you take orders.

const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

export const NOOR_PHOTOS = {
  'oud-noir': U('1794076324843-237539a670ef'),
  'gul-e-rooh': U('1761659760494-32b921a2449f'),
  'salt-cedar': U('1458538977777-0549b2370168'),
  'jasmine-hour': U('1622618991746-fe6004db3a47'),
  'chai-sutra': U('1794076324797-2d171192433b'),
  'mist-orchard': U('1615634260167-c8cdede054de'),
  'sandal-dusk': U('1774682060992-46c7e9f2e50b'),
  'midnight-saffron': U('1771762013405-ad64577dfc55'),
  'velvet-fig': U('1760920250029-36af9369a0bb')
};

const one = (label, price, stock = 8) => [{ label, price, stock }];

export const DESIGNER_PRODUCTS = [
  { id: 'dior-sauvage-edp', brand: 'Dior', name: 'Sauvage Eau de Parfum', family: 'Fresh', gender: 'Men', color: '#2F5D8C', cap: '#1B1B1F', shape: 'tall',
    description: 'A fresh, spicy fougere built on bergamot and pepper with a smooth vanilla and ambroxan finish.',
    notes: { top: ['Bergamot', 'Sichuan pepper'], heart: ['Lavender', 'Geranium'], base: ['Ambroxan', 'Vanilla'] },
    occ: ['day', 'evening'], intensity: 3, longevity: 4, projection: 4, sizes: [{ label: '60 ml', price: 27500, stock: 8 }, { label: '100 ml', price: 34000, stock: 8 }] },
  { id: 'creed-aventus', brand: 'Creed', name: 'Aventus', family: 'Woody', gender: 'Men', color: '#C9B27A', cap: '#2A2A2A', shape: 'flask',
    description: 'Pineapple and birch smoke over musk and oakmoss. A long-wearing house classic.',
    notes: { top: ['Pineapple', 'Bergamot', 'Blackcurrant'], heart: ['Birch', 'Patchouli', 'Jasmine'], base: ['Musk', 'Oakmoss', 'Ambergris'] },
    occ: ['day', 'evening'], intensity: 3, longevity: 4, projection: 4, sizes: one('100 ml', 89000, 4) },
  { id: 'tom-ford-oud-wood', brand: 'Tom Ford', name: 'Oud Wood', family: 'Woody', gender: 'Unisex', color: '#5B3A24', cap: '#1A1A1A', shape: 'rect',
    description: 'Smooth, dry oud with rosewood, cardamom and sandalwood. Quiet, polished and warm.',
    notes: { top: ['Rosewood', 'Cardamom'], heart: ['Oud', 'Sandalwood'], base: ['Vetiver', 'Tonka bean', 'Amber'] },
    occ: ['evening'], intensity: 3, longevity: 4, projection: 3, sizes: [{ label: '50 ml', price: 58000, stock: 5 }, { label: '100 ml', price: 78000, stock: 5 }] },
  { id: 'bleu-de-chanel-edp', brand: 'Chanel', name: 'Bleu de Chanel Eau de Parfum', family: 'Woody', gender: 'Men', color: '#1F3F66', cap: '#C8CCD2', shape: 'tall',
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1200&q=80',
    description: 'Citrus, ginger and jasmine over cedar and sandalwood. A clean, versatile everyday signature.',
    notes: { top: ['Citrus', 'Mint', 'Pink pepper'], heart: ['Ginger', 'Jasmine', 'Nutmeg'], base: ['Cedar', 'Sandalwood', 'Labdanum'] },
    occ: ['day', 'evening'], intensity: 3, longevity: 4, projection: 3, sizes: [{ label: '50 ml', price: 31000, stock: 6 }, { label: '100 ml', price: 43000, stock: 6 }] },
  { id: 'ysl-libre-edp', brand: 'Yves Saint Laurent', name: 'Libre Eau de Parfum', family: 'Floral', gender: 'Women', color: '#C98AA4', cap: '#C9A24A', shape: 'rect',
    description: 'Lavender and orange blossom with a warm vanilla and musk base. Bold and soft in the same breath.',
    notes: { top: ['Lavender', 'Mandarin'], heart: ['Orange blossom', 'Jasmine'], base: ['Vanilla', 'Musk', 'Ambergris'] },
    occ: ['day', 'evening'], intensity: 3, longevity: 4, projection: 3, sizes: [{ label: '50 ml', price: 28000, stock: 6 }, { label: '90 ml', price: 36500, stock: 6 }] },
  { id: 'mfk-baccarat-rouge-540', brand: 'Maison Francis Kurkdjian', name: 'Baccarat Rouge 540', family: 'Oriental', gender: 'Unisex', color: '#D98A78', cap: '#B88A3C', shape: 'flask',
    description: 'Airy saffron and jasmine on amberwood and fir resin. Luminous, sweet and instantly recognisable.',
    notes: { top: ['Saffron', 'Jasmine'], heart: ['Amberwood', 'Ambergris'], base: ['Fir resin', 'Cedar'] },
    occ: ['day', 'evening'], intensity: 3, longevity: 5, projection: 4, sizes: one('70 ml', 78000, 3) },
  { id: 'lattafa-khamrah', brand: 'Lattafa', name: 'Khamrah', family: 'Gourmand', gender: 'Unisex', color: '#8A4B2A', cap: '#C9A24A', shape: 'round',
    description: 'Cinnamon, dates and praline over vanilla and tonka. A warm, sweet Arabian favourite for cold evenings.',
    notes: { top: ['Cinnamon', 'Nutmeg', 'Bergamot'], heart: ['Dates', 'Praline', 'Tuberose'], base: ['Vanilla', 'Tonka bean', 'Amberwood'] },
    occ: ['evening'], intensity: 3, longevity: 4, projection: 4, sizes: one('100 ml', 9800, 15) },
  { id: 'armaf-club-de-nuit-intense', brand: 'Armaf', name: 'Club de Nuit Intense Man', family: 'Fresh', gender: 'Men', color: '#B8A25A', cap: '#202020', shape: 'tall',
    description: 'Lemon and pineapple over birch and musk. Sharp, smoky and strong for the price.',
    notes: { top: ['Lemon', 'Pineapple', 'Bergamot'], heart: ['Birch', 'Jasmine', 'Rose'], base: ['Musk', 'Ambergris', 'Vanilla'] },
    occ: ['day', 'evening'], intensity: 3, longevity: 4, projection: 4, sizes: one('105 ml', 8900, 15) }
];
