const LISTING_PHOTOS: Record<string, string> = {
  'kuriftu-resort-spa-arba-minch': '/images/kuriftu-resort.png',
  'haile-resort-arba-minch': '/images/haile-resort.jpg',
  'jinka-resort-arba-minch': '/images/jinka-resort.jpg',
  'bekele-mola-hotel': '/images/bekele-mola-hotel.webp',
  'tourist-hotel': '/images/tourist-hotel.jpg',
  'tourist-hotel-arba-minch': '/images/tourist-hotel.jpg'
};

const DISH_PHOTOS: Record<string, string> = {
  kurkufa: '/images/kurkufa.jpg',
  kocho: '/images/kocho.jpg'
};

export function listingPhoto(slug: string, uploadedPhoto?: string | null, name?: string): string | null {
  const photoByName = name?.trim().toLowerCase() === 'tourist hotel'
    ? '/images/tourist-hotel.jpg'
    : null;
  return uploadedPhoto || LISTING_PHOTOS[slug] || photoByName;
}

export function dishPhoto(name: string): string | null {
  return DISH_PHOTOS[name.trim().toLowerCase()] ?? null;
}
