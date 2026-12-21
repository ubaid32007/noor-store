// Starter catalogue. Used only the first time the database is created.
// After that, manage everything from the admin panel at /admin.

const S = (a, b, stock = 25) => [
  { label: '50 ml', price: a, stock },
  { label: '100 ml', price: b, stock }
];

export const SEED_PRODUCTS = [
  { id: 'oud-noir', name: 'Oud Noir', family: 'Woody', gender: 'Unisex', color: '#7A3B1D', cap: '#2B1D14', shape: 'flask',
    description: 'Dark, resinous oud softened by rose and a thread of saffron. Made for evenings.',
    notes: { top: ['Saffron', 'Bergamot'], heart: ['Oud', 'Rose'], base: ['Amber', 'Patchouli'] },
    occ: ['evening'], intensity: 3, longevity: 5, projection: 4, sizes: S(14500, 22500) },
  { id: 'gul-e-rooh', name: 'Gul-e-Rooh', family: 'Floral', gender: 'Women', color: '#D9628A', cap: '#8C2F52', shape: 'round',
    description: 'A juicy, bright Damask rose with lychee on top and a clean musk base.',
    notes: { top: ['Lychee', 'Pink pepper'], heart: ['Damask rose', 'Peony'], base: ['White musk', 'Cedar'] },
    occ: ['day', 'evening'], intensity: 2, longevity: 3, projection: 3, sizes: S(9800, 15500) },
  { id: 'salt-cedar', name: 'Salt & Cedar', family: 'Fresh', gender: 'Men', color: '#3E8FA3', cap: '#1F4551', shape: 'tall',
    description: 'Cold grapefruit and sea salt over dry cedar. Clean, sharp and easy to wear daily.',
    notes: { top: ['Sea salt', 'Grapefruit'], heart: ['Cedarwood', 'Juniper'], base: ['Vetiver', 'Ambergris'] },
    occ: ['day'], intensity: 2, longevity: 3, projection: 3, sizes: S(8900, 14200) },
  { id: 'jasmine-hour', name: 'Jasmine Hour', family: 'Floral', gender: 'Women', color: '#E8C766', cap: '#8A6B1C', shape: 'rect',
    description: 'Night-blooming jasmine with a creamy tuberose heart that warms as the evening goes on.',
    notes: { top: ['Mandarin', 'Green tea'], heart: ['Night jasmine', 'Tuberose'], base: ['Sandalwood', 'Vanilla'] },
    occ: ['evening'], intensity: 2, longevity: 3, projection: 4, sizes: S(9500, 15000) },
  { id: 'chai-sutra', name: 'Chai Sutra', family: 'Gourmand', gender: 'Unisex', color: '#C98A4B', cap: '#6B4423', shape: 'rect',
    description: 'Cardamom and black tea in warm milk, finished with vanilla. Comforting without being sticky.',
    notes: { top: ['Cardamom', 'Cinnamon'], heart: ['Black tea', 'Milk accord'], base: ['Vanilla', 'Tonka bean'] },
    occ: ['day', 'evening'], intensity: 2, longevity: 4, projection: 3, sizes: S(8500, 13500) },
  { id: 'mist-orchard', name: 'Mist Orchard', family: 'Fresh', gender: 'Unisex', color: '#8DBF7A', cap: '#3F6B33', shape: 'tall',
    description: 'Green apple skin and fig leaf in morning air. The lightest scent in the collection.',
    notes: { top: ['Green apple', 'Mint'], heart: ['Fig leaf', 'Lily of the valley'], base: ['White musk'] },
    occ: ['day'], intensity: 1, longevity: 2, projection: 2, sizes: S(7900, 12500) },
  { id: 'sandal-dusk', name: 'Sandal Dusk', family: 'Woody', gender: 'Unisex', color: '#B98B5E', cap: '#5A3E22', shape: 'flask',
    description: 'Creamy sandalwood with powdery iris and a little leather. Soft at first, deeper by dusk.',
    notes: { top: ['Cardamom', 'Orange'], heart: ['Sandalwood', 'Iris'], base: ['Leather', 'Tonka bean'] },
    occ: ['day', 'evening'], intensity: 2, longevity: 4, projection: 3, sizes: S(10500, 16500) },
  { id: 'midnight-saffron', name: 'Midnight Saffron', family: 'Oriental', gender: 'Men', color: '#7B1E3A', cap: '#2E0B16', shape: 'tall',
    description: 'Saffron and black pepper over smoked leather and incense. Heavy, lasting and made to be noticed.',
    notes: { top: ['Saffron', 'Black pepper'], heart: ['Leather', 'Incense'], base: ['Oud', 'Benzoin'] },
    occ: ['evening'], intensity: 3, longevity: 5, projection: 5, sizes: S(13800, 21500) },
  { id: 'velvet-fig', name: 'Velvet Fig', family: 'Gourmand', gender: 'Women', color: '#8B5FA8', cap: '#40245A', shape: 'round',
    description: 'Ripe fig and coconut milk resting on vanilla and sandalwood. Smooth and a little sweet.',
    notes: { top: ['Fig', 'Pear'], heart: ['Coconut milk', 'Almond'], base: ['Vanilla', 'Sandalwood'] },
    occ: ['evening'], intensity: 2, longevity: 3, projection: 3, sizes: S(9200, 14600) },
  { id: 'discovery-set', name: 'Discovery Set', family: 'Discovery', gender: 'Unisex', color: '#B79BD9', cap: '#3D2D5C', shape: 'vials', isSet: true,
    description: 'One 2 ml vial of every fragrance in the collection. Wear each for a day before you pick a full bottle.',
    notes: { top: [], heart: [], base: [] },
    occ: [], intensity: 2, longevity: 3, projection: 3, sizes: [{ label: '9 × 2 ml', price: 4800, stock: 40 }] }
];

export const SEED_PROMOS = [{ code: 'NOOR10', percent: 10, maxUses: 0 }];

// Shown to customers; every value is editable in Admin > Settings.
export const DEFAULT_SETTINGS = {
  storeName: 'Noor Parfumerie',
  currency: 'PKR',
  shippingFee: '300',
  freeShippingOver: '15000',
  contactEmail: '',
  contactPhone: '',
  whatsapp: '',
  hours: 'Monday to Saturday, 10:00 to 18:00',
  announcement: '',
  bankDetails: 'Bank: (your bank)\nAccount title: (your account title)\nAccount number / IBAN: (your IBAN)\nPlease send the payment screenshot on WhatsApp with your order number.',
  giftWrapFee: '250',
  returnsPolicy: 'Sealed, unopened bottles can be returned within 7 days of delivery for an exchange or refund. For hygiene reasons we cannot take back fragrances that have been opened or sprayed. If something arrives damaged or is not what you ordered, message us with your order number and a photo and we will make it right.',
  authenticityText: 'We sell only genuine, sealed fragrances. Designer bottles arrive in their original packaging. If you ever doubt a bottle, contact us with your order number and we will look into it straight away.',
  tzOffset: '5'
};
