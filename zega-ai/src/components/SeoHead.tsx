import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface RouteSeo {
  title: string;
  description: string;
  keywords: string;
}

const ROUTE_META: Record<string, RouteSeo> = {
  '/': {
    title: 'Zega-AI — Arba Minch Travel Guide, Hotels, AI Planner & Fair Fares',
    description:
      'Explore Arba Minch & the Gamo Zone with Zega-AI: AI-planned itineraries, Nech Sar National Park, Lake Chamo, Dorze Village, hotels, Gebeta dining, fair bajaj fares, and 24/7 SOS.',
    keywords:
      'Arba Minch, Zega-AI, Nech Sar, Lake Chamo, Dorze Village, Forty Springs, Arba Minch hotels, Gebeta dining, bajaj fares, Gamo phrases'
  },
  '/explore': {
    title: 'Explore Arba Minch Destinations & Map — Zega-AI',
    description:
      'Discover Lake Chamo Crocodile Market, Nech Sar National Park, Forty Springs, Bridge of God, and Dorze Village with interactive maps and entry fee estimates.',
    keywords: 'Arba Minch destinations, Nech Sar National Park, Lake Chamo, Forty Springs, Dorze Village, Bridge of God, Arba Minch map'
  },
  '/map': {
    title: 'Arba Minch Interactive Travel Map — Zega-AI',
    description: 'Interactive OpenStreetMap guide to Arba Minch parks, lakes, viewpoints, markets, and highland villages.',
    keywords: 'Arba Minch map, Nech Sar map, Lake Chamo map, Dorze map, Gamo Zone map'
  },
  '/hotels': {
    title: 'Hotels, Lodges & Resorts in Arba Minch — Zega-AI',
    description:
      'Compare Haile Resort, Kuriftu Resort & Spa, Paradise Lodge, Jinka Resort, Bekele Mola Hotel, Soma Lodge, Emerald Resort, and Tourist Hotel in Arba Minch.',
    keywords: 'Arba Minch hotels, Haile Resort Arba Minch, Paradise Lodge, Kuriftu Arba Minch, Bekele Mola Hotel, Jinka Resort, Arba Minch lodges'
  },
  '/gebeta': {
    title: 'Gebeta Dining — Arba Minch Restaurants & Gamo Dishes — Zega-AI',
    description:
      'Find fresh Lake Chamo fish, Kocho, Kurkufa, Qotso, tropical spris juice, and local restaurants in Arba Minch.',
    keywords: 'Arba Minch food, Gebeta dining, Kocho, Kurkufa, Lake Chamo fish, Mamush Mamy Fresh Fish, Akkoo Conspagna, Ethiopian food Arba Minch'
  },
  '/planner': {
    title: 'AI Trip Planner for Arba Minch — Zega-AI',
    description: 'Build time- and ETB-budget-aware Arba Minch itineraries with Gemini AI and offline catalog fallback.',
    keywords: 'Arba Minch itinerary, AI trip planner Ethiopia, Nech Sar day trip, Arba Minch travel budget'
  },
  '/fares': {
    title: 'Fair Bajaj, Minibus & Boat Fares in Arba Minch — Zega-AI',
    description: 'Check fair bajaj, minibus, and Lake Chamo boat estimates in Arba Minch before you ride.',
    keywords: 'Arba Minch bajaj fare, Sikela to Shecha fare, Lake Chamo boat price, Dorze minibus fare, Ethiopia transport prices'
  },
  '/phrases': {
    title: 'Gamo & Amharic Travel Phrasebook — Zega-AI',
    description: 'Essential English, Amharic, and Gamo phrases with full-screen driver cards for Arba Minch travel.',
    keywords: 'Gamo language phrases, Amharic travel phrases, Arba Minch driver phrases, Gamotstso'
  },
  '/essentials': {
    title: 'Arba Minch Tourist Essentials — Hospitals, ATMs, SIM & Police — Zega-AI',
    description: 'Find 24/7 hospitals, ATMs, Ethio Telecom SIM centers, and police stations in Arba Minch.',
    keywords: 'Arba Minch hospital, Arba Minch ATM, Ethio Telecom Arba Minch, Arba Minch police, tourist essentials'
  },
  '/search': {
    title: 'Search Arba Minch Places, Hotels, Food & Fares — Zega-AI',
    description: 'Search across Arba Minch attractions, hotels, lodges, Gebeta restaurants, traditional dishes, and essential services.',
    keywords: 'Search Arba Minch, Arba Minch directory, find hotels Arba Minch, find restaurants Arba Minch'
  },
  '/safety': {
    title: 'Emergency SOS & Safety Contacts in Arba Minch — Zega-AI',
    description: 'Quick-dial 991 Police, 907 Ambulance, and live GPS SOS responder alerts for Arba Minch travelers.',
    keywords: 'Arba Minch emergency, Ethiopia police 991, ambulance 907, Arba Minch SOS'
  },
  '/new': {
    title: "What's New in Arba Minch — Zega-AI",
    description: 'Newly opened hotels, restaurants, and verified travel updates across Arba Minch and the Gamo Zone.',
    keywords: 'Arba Minch updates, new places Arba Minch, Gamo Zone tourism'
  },
  '/portal': {
    title: 'For Businesses — Claim Your Arba Minch Listing — Zega-AI',
    description: 'Claim or update your hotel, lodge, restaurant, or tour service in the Zega-AI Arba Minch directory.',
    keywords: 'Arba Minch business portal, claim hotel listing, Zega-AI partners'
  },
  '/about': {
    title: 'About Zega-AI — Data Honesty & Arba Minch Guide',
    description: 'Learn how Zega-AI grounds AI itineraries, fare estimates, and safety info for honest travel in Arba Minch.',
    keywords: 'About Zega-AI, Arba Minch travel tech, Ethiopia tourism AI'
  }
};

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function usePageSeo(override?: Partial<RouteSeo>) {
  const { pathname } = useLocation();

  useEffect(() => {
    const base = ROUTE_META[pathname] ?? ROUTE_META['/'];
    const title = override?.title ?? base.title;
    const description = override?.description ?? base.description;
    const keywords = override?.keywords ?? base.keywords;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', keywords);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${window.location.origin}${pathname}`);
  }, [pathname, override?.title, override?.description, override?.keywords]);
}

export default function SeoHead() {
  usePageSeo();
  return null;
}
