// Genres and item types the AI chooses from (CLIP zero-shot). Shared by the page, the AI worker and tools/eval.js.
// v2 (2026-12-07): rebuilt from the owner's 25 real purchases (agent/eval/results_2026-12-07.md).
// Old type ids (plush, figure, charm, magnet, dessert, drink, food, flower, stationery, accessory, other) are kept,
// so stickers saved with v1 still load.

export const GENRES = [
  { id: 'toys', label: 'Toys & figures', emoji: '🧸', prompts: ['a photo of a plush toy', 'a photo of a collectible figurine', 'a photo of a blind box toy'] },
  { id: 'charms', label: 'Charms & accessories', emoji: '🔑', prompts: ['a photo of a keychain charm', 'a photo of jewelry', 'a photo of a hair accessory', 'a photo of a fridge magnet'] },
  { id: 'beauty', label: 'Fragrance & beauty', emoji: '🌸', prompts: ['a photo of a perfume bottle', 'a photo of makeup', 'a photo of a lipstick or cosmetics', 'a photo of skincare'] },
  { id: 'food', label: 'Food & drinks', emoji: '🍰', prompts: ['a photo of a dessert', 'a photo of food', 'a photo of a drink', 'a photo of snacks'] },
  { id: 'home', label: 'Home & decor', emoji: '🏠', prompts: ['a photo of a candle', 'a photo of a mug or cup', 'a photo of home decor', 'a photo of a flower or plant'] },
  { id: 'stationery', label: 'Stationery', emoji: '✏️', prompts: ['a photo of stationery', 'a photo of a pen', 'a photo of stickers', 'a photo of a notebook'] },
  { id: 'fashion', label: 'Clothing & bags', emoji: '👜', prompts: ['a photo of clothing', 'a photo of a hat', 'a photo of shoes', 'a photo of a bag'] },
];

export const TYPES = [
  // Toys & figures
  { id: 'plush', genre: 'toys', label: 'Plushie', emoji: '🧸', prompts: ['a photo of a plush toy', 'a photo of a stuffed animal', 'a photo of a teddy bear'] },
  { id: 'figure', genre: 'toys', label: 'Figure', emoji: '🪆', prompts: ['a photo of a small collectible figurine', 'a photo of a blind box toy figure', 'a photo of a small rubber or vinyl toy'] },
  // Charms & accessories
  { id: 'charm', genre: 'charms', label: 'Charm', emoji: '🔑', prompts: ['a photo of a keychain', 'a photo of a bag charm pendant'] },
  { id: 'jewelry', genre: 'charms', label: 'Jewelry', emoji: '💍', prompts: ['a photo of a ring', 'a photo of a necklace or earrings', 'a photo of jewelry in a gift box'] },
  { id: 'accessory', genre: 'charms', label: 'Hair accessory', emoji: '🎀', prompts: ['a photo of a hair clip', 'a photo of a headband', 'a photo of a headband with mouse ears'] },
  { id: 'magnet', genre: 'charms', label: 'Fridge magnet', emoji: '🧲', prompts: ['a photo of a fridge magnet', 'a photo of a souvenir magnet'] },
  // Fragrance & beauty
  { id: 'perfume', genre: 'beauty', label: 'Perfume', emoji: '🌸', prompts: ['a photo of a perfume bottle', 'a photo of a bottle of fragrance', 'a photo of eau de parfum'] },
  { id: 'makeup', genre: 'beauty', label: 'Makeup', emoji: '💄', prompts: ['a photo of a lipstick', 'a photo of makeup', 'a photo of a cosmetics compact'] },
  { id: 'skincare', genre: 'beauty', label: 'Skincare', emoji: '🧴', prompts: ['a photo of a hand cream tube', 'a photo of a skincare bottle', 'a photo of lotion'] },
  // Food & drinks
  { id: 'dessert', genre: 'food', label: 'Dessert', emoji: '🍰', prompts: ['a photo of a dessert', 'a photo of a cake or pastry'] },
  { id: 'snack', genre: 'food', label: 'Snack', emoji: '🍪', prompts: ['a photo of packaged snacks', 'a photo of a box of cookies', 'a photo of candy'] },
  { id: 'drink', genre: 'food', label: 'Drink', emoji: '🧋', prompts: ['a photo of a drink in a cup', 'a photo of bubble tea or coffee'] },
  { id: 'food', genre: 'food', label: 'Food', emoji: '🍙', prompts: ['a photo of a meal', 'a photo of food on a plate'] },
  // Home & decor
  { id: 'candle', genre: 'home', label: 'Candle', emoji: '🕯️', prompts: ['a photo of a scented candle', 'a photo of a candle in a glass jar'] },
  { id: 'drinkware', genre: 'home', label: 'Mug & cup', emoji: '☕', prompts: ['a photo of a mug', 'a photo of a reusable tumbler', 'a photo of an empty cup'] },
  { id: 'tableware', genre: 'home', label: 'Tableware', emoji: '🍴', prompts: ['a photo of forks and spoons', 'a photo of cutlery', 'a photo of a plate or bowl'] },
  { id: 'flower', genre: 'home', label: 'Flower', emoji: '🌷', prompts: ['a photo of a flower', 'a photo of a plant'] },
  { id: 'decor', genre: 'home', label: 'Decor', emoji: '🏺', prompts: ['a photo of home decoration', 'a photo of a vase'] },
  // Stationery
  { id: 'stationery', genre: 'stationery', label: 'Desk supplies', emoji: '✏️', prompts: ['a photo of pens', 'a photo of a stapler', 'a photo of a notebook'] },
  { id: 'card', genre: 'stationery', label: 'Card', emoji: '💌', prompts: ['a photo of a greeting card', 'a photo of a postcard'] },
  { id: 'sticker', genre: 'stationery', label: 'Stickers', emoji: '⭐', prompts: ['a photo of stickers', 'a photo of a sticker sheet'] },
  // Clothing & bags
  { id: 'hat', genre: 'fashion', label: 'Hat', emoji: '🧢', prompts: ['a photo of a baseball cap', 'a photo of a hat'] },
  { id: 'shoes', genre: 'fashion', label: 'Shoes', emoji: '👟', prompts: ['a photo of sneakers', 'a photo of shoes'] },
  { id: 'bag', genre: 'fashion', label: 'Bag', emoji: '👜', prompts: ['a photo of a tote bag', 'a photo of a handbag'] },
  { id: 'clothing', genre: 'fashion', label: 'Clothing', emoji: '🧣', prompts: ['a photo of a scarf', 'a photo of clothing'] },
  // Fallback
  { id: 'other', genre: null, label: 'Little thing', emoji: '✨', prompts: ['a photo of a small object'] },
];

export const typeById = (id) => TYPES.find((t) => t.id === id) || TYPES[TYPES.length - 1];
export const genreById = (id) => GENRES.find((g) => g.id === id) || null;
export const cosine = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
