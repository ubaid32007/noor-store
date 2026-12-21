// Guides for the journal. Written as plain paragraphs; a string starting with "## " is a subheading.
export const ARTICLES = [
  {
    slug: 'how-to-make-perfume-last-longer', title: 'How to make perfume last longer', date: '2026-12-01', read: '3 min',
    summary: 'Where you spray, what you spray over and how you store the bottle all change how long a fragrance wears.',
    body: [
      'A fragrance fades faster on dry skin, because oils hold scent molecules longer than a dry surface does. Moisturise first with an unscented lotion, or with a plain petroleum jelly on pulse points, and the scent has something to cling to.',
      '## Spray where the skin is warm',
      'Pulse points such as the wrists, the base of the throat, behind the ears and the inner elbows run warmer, which helps a perfume open up and project. Two or three sprays are enough for most eau de parfums. Thicker, resinous scents such as oud need even less.',
      '## Do not rub your wrists',
      'Rubbing wrists together crushes the lighter top notes and can make the scent seem to vanish sooner. Spray and let it dry.',
      '## Spray clothes carefully',
      'Fabric holds fragrance for a long time, but some perfumes can stain silk or light cotton. Test a hidden spot, and spray from about 15 centimetres away.',
      '## Store it well',
      'Heat, light and humidity break fragrances down. Keep bottles in their boxes in a cool, dark drawer, not on a bathroom shelf or a sunny windowsill. In Pakistani summers, never leave a bottle in a parked car.'
    ]
  },
  {
    slug: 'edt-vs-edp-vs-parfum', title: 'Eau de toilette, eau de parfum and parfum explained', date: '2026-12-03', read: '3 min',
    summary: 'The names describe how much fragrance oil is in the bottle, which affects strength and price.',
    body: [
      'The three names on a perfume box describe concentration: how much fragrance oil is mixed into the alcohol base. Houses set their own exact numbers, but the usual ranges are a good guide.',
      '## Eau de toilette',
      'Roughly 5 to 15 percent oil. Lighter and brighter, usually wearing for three to five hours. A good everyday choice for the office or warm days.',
      '## Eau de parfum',
      'Roughly 15 to 20 percent oil. Stronger and longer lasting, often six to eight hours, and the most common format for designer fragrances.',
      '## Parfum or extrait',
      'Roughly 20 to 30 percent oil. The richest and most intimate, and often the most expensive. You need very little.',
      '## What it means for you',
      'A higher concentration does not always mean a better fragrance. Some scents are designed to be fresh and airy and suit an eau de toilette best. Choose by how it smells on your skin and when you plan to wear it.'
    ]
  },
  {
    slug: 'understanding-fragrance-notes', title: 'Understanding top, heart and base notes', date: '2026-12-05', read: '3 min',
    summary: 'Every perfume unfolds in stages. Knowing the stages helps you choose without guessing.',
    body: [
      'A fragrance is built in layers that appear one after another as it warms on your skin.',
      '## Top notes',
      'The first impression, lasting about fifteen minutes. Citrus, mint, pepper and light fruit are common here because they are bright and evaporate quickly.',
      '## Heart notes',
      'The character of the perfume, showing after the top fades and lasting a few hours. Rose, jasmine, spices and tea sit here.',
      '## Base notes',
      'What remains for hours. Woods, amber, musk, vanilla and oud are heavy molecules that hold the rest in place.',
      '## How to use this when shopping',
      'Do not judge a fragrance in the first minute. Wear it for a day, as with a Noor Discovery Set, and see where it ends up. The base is what people will smell on you tomorrow morning.'
    ]
  },
  {
    slug: 'choosing-a-fragrance-for-pakistans-seasons', title: 'Choosing a fragrance for Pakistan’s seasons', date: '2026-12-08', read: '3 min',
    summary: 'Heat amplifies scent and cold mutes it. A little planning keeps you comfortable all year.',
    body: [
      'Warm air makes fragrance molecules travel faster, so a scent that feels pleasant in winter can feel overwhelming in June.',
      '## Summer',
      'Reach for fresh citrus, green, aquatic and light floral scents, and spray lightly. Salt, grapefruit and fig leaf stay clean in the heat. Keep heavy oud and sweet gourmands for the evening.',
      '## Winter',
      'Cold air holds scent close to the skin, so winter suits richer compositions: amber, vanilla, spices, leather and oud. You can add an extra spray without overpowering a room.',
      '## Monsoon and spring',
      'Humidity lifts scent, and floral and soft woody fragrances feel natural. Light musks and tea notes are easy to wear.',
      '## A simple rule',
      'Match the weight of the fragrance to the weather: lighter when it is hot, deeper when it is cool.'
    ]
  },
  {
    slug: 'how-to-check-a-perfume-is-genuine', title: 'How to check a perfume is genuine', date: '2026-12-10', read: '4 min',
    summary: 'Practical checks you can make on a designer bottle before and after it arrives.',
    body: [
      'No single check proves a bottle is genuine, but several together make a fake easy to spot.',
      '## The box',
      'Genuine boxes are printed sharply, with even colour, straight text and clean seams. Cellophane wrap is usually tight and neatly folded, not loose or glued untidily. Check the spelling of the brand and the product name.',
      '## The batch code',
      'Most houses print a batch code on the box and etch or print the same code on the bottle. The codes should match. A missing or mismatched code is a warning sign. Batch code checkers online can show a rough production date.',
      '## The bottle and sprayer',
      'The glass should feel heavy and even, the cap should fit snugly, and the spray should produce a fine mist, not a dribble. Liquid level and colour should be consistent with the brand’s other bottles.',
      '## The price',
      'If a deal looks far below what authorised sellers charge, ask why. Genuine designer fragrances rarely sell at a deep discount.',
      '## Buy from sellers who stand behind it',
      'Ask the seller where the stock comes from and what they do if there is a problem. A trustworthy seller answers plainly.'
    ]
  }
];
export const getArticle = (slug) => ARTICLES.find((a) => a.slug === slug);
