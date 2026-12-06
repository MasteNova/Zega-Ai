const LISTING_PHOTOS: Record<string, string> = {
  'kuriftu-resort-spa-arba-minch': '/images/kuriftu-resort.png',
  'haile-resort-arba-minch': '/images/haile-resort.jpg',
  'jinka-resort-arba-minch': '/images/jinka-resort.jpg',
  'jinka-resort-arbaminch': '/images/jinka-resort.jpg',
  'bekele-mola-hotel': '/images/bekele-mola-hotel.webp',
  'tourist-hotel': '/images/tourist-hotel.jpg',
  'tourist-hotel-arba-minch': '/images/tourist-hotel.jpg',
  'paradise-lodge-arba-minch': '/images/hero-nechisar.jpg',
  'soma-lodge': '/images/dest-dorze-village.jpg',
  'emerald-resort-arba-minch': '/images/about-arba-minch.jpg',
  'mora-heights-hotel': '/images/dest-nechisar-savanna.jpg',
  'mamush-mamy-fresh-fish': '/images/dest-chamo-crocodiles.jpg',
  'akkoo-conspagna-arba-minch': '/images/kurkufa.jpg',
  'sikela-mango-juice-house': '/images/hero-forty-springs.jpg',
  'dorze-highland-kocho-kitchen': '/images/kocho.jpg'
};

const NAME_MATCHERS: [string, string][] = [
  ['kuriftu', '/images/kuriftu-resort.png'],
  ['haile', '/images/haile-resort.jpg'],
  ['jinka', '/images/jinka-resort.jpg'],
  ['bekele mola', '/images/bekele-mola-hotel.webp'],
  ['tourist hotel', '/images/tourist-hotel.jpg'],
  ['paradise lodge', '/images/hero-nechisar.jpg'],
  ['soma lodge', '/images/dest-dorze-village.jpg'],
  ['emerald', '/images/about-arba-minch.jpg'],
  ['mora heights', '/images/dest-nechisar-savanna.jpg'],
  ['mamush', '/images/dest-chamo-crocodiles.jpg'],
  ['akkoo', '/images/kurkufa.jpg']
];

const DISH_PHOTOS: Record<string, string> = {
  kurkufa: '/images/kurkufa.jpg',
  kocho: '/images/kocho.jpg',
  'grilled lake chamo tilapia': '/images/dest-chamo-crocodiles.jpg',
  'arba minch tropical spris juice': '/images/hero-forty-springs.jpg'
};

export function listingPhoto(slug: string, uploadedPhoto?: string | null, name?: string): string | null {
  if (uploadedPhoto) return uploadedPhoto;
  if (LISTING_PHOTOS[slug]) return LISTING_PHOTOS[slug];
  const n = name?.trim().toLowerCase() ?? '';
  if (n) {
    const hit = NAME_MATCHERS.find(([key]) => n.includes(key));
    if (hit) return hit[1];
  }
  return null;
}

export function dishPhoto(name: string): string | null {
  return DISH_PHOTOS[name.trim().toLowerCase()] ?? null;
}
