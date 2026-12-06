import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button, Badge } from '../components/ui';
import CatalogIllustration from '../components/CatalogIllustration';
import { dishPhoto, listingPhoto } from '../lib/catalogImages';

describe('UI primitives', () => {
  it('renders a button', () => {
    render(<Button>Generate</Button>);
    expect(screen.getByRole('button', { name: 'Generate' })).toBeInTheDocument();
  });
  it('renders a badge', () => {
    render(<Badge tone="gold">Unverified demo data</Badge>);
    expect(screen.getByText('Unverified demo data')).toBeInTheDocument();
  });
  it('uses a clearly labeled hotel illustration when no listing photo exists', () => {
    render(<CatalogIllustration kind="business" category="hotel" />);
    expect(screen.getByRole('img', { name: /not a property photo/ })).toHaveAttribute('src', '/images/hotel-illustration.svg');
    expect(screen.getByText('Illustration')).toBeInTheDocument();
  });
  it('uses a clearly labeled food illustration for restaurant listings', () => {
    render(<CatalogIllustration kind="business" category="restaurant" />);
    expect(screen.getByRole('img', { name: /not a dish photo/ })).toHaveAttribute('src', '/images/ethiopian-food-illustration.svg');
  });
  it('uses supplied hotel photos while prioritizing approved listing uploads', () => {
    expect(listingPhoto('kuriftu-resort-spa-arba-minch')).toBe('/images/kuriftu-resort.png');
    expect(listingPhoto('haile-resort-arba-minch')).toBe('/images/haile-resort.jpg');
    expect(listingPhoto('jinka-resort-arba-minch')).toBe('/images/jinka-resort.jpg');
    expect(listingPhoto('bekele-mola-hotel')).toBe('/images/bekele-mola-hotel.webp');
    expect(listingPhoto('tourist-hotel-arba-minch')).toBe('/images/tourist-hotel.jpg');
    expect(listingPhoto('tourist-hotel', null, 'Tourist Hotel')).toBe('/images/tourist-hotel.jpg');
    expect(listingPhoto('kuriftu-resort-spa-arba-minch', '/uploads/approved.jpg')).toBe('/uploads/approved.jpg');
  });
  it('maps supplied food photos by dish name and leaves other dishes unchanged', () => {
    expect(dishPhoto('Kurkufa')).toBe('/images/kurkufa.jpg');
    expect(dishPhoto('kocho')).toBe('/images/kocho.jpg');
    expect(dishPhoto('Qotso')).toBeNull();
  });
});
