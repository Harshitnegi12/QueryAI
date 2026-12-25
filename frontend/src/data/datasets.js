/**
 * The databases an employee can choose from. The keys match backend/app/datasets.
 * `words` are the names used on the pages, as one and many.
 */
export const DATASETS = {
  shop: {
    name: 'QueryKart shop',
    shortName: 'QueryKart',
    about: 'Online shop, sample data',
    currency: 'INR',
    years: [2023, 2024, 2025],
    placeholder: 'Ask about sales, products, cities or customers',
    ideas: [
      { question: 'Top 5 products by revenue in 2025', hint: 'See a bar chart' },
      { question: 'Which cities brought the most revenue in 2024?', hint: 'See a bar chart' },
      { question: 'Monthly sales in 2025', hint: 'See month by month' },
      { question: 'How many products were never sold?', hint: 'See one number' },
    ],
    chartGroups: ['category', 'brand', 'city', 'year'],
    firstTable: 'orders',
    words: {
      order: ['order', 'orders'],
      product: ['product', 'products'],
      category: ['category', 'categories'],
      place: ['city', 'cities'],
      units: 'units sold',
    },
  },
  chinook: {
    name: 'Chinook music store',
    shortName: 'Chinook',
    about: 'Music store, sample data',
    currency: 'USD',
    years: [2021, 2022, 2023, 2024, 2025],
    placeholder: 'Ask about sales, artists, customers or tracks',
    ideas: [
      { question: 'Top 5 artists by revenue in 2025', hint: 'See a bar chart' },
      { question: 'Which countries brought the most revenue in 2024?', hint: 'See a bar chart' },
      { question: 'Monthly sales in 2025', hint: 'See month by month' },
      { question: 'How many tracks were never sold?', hint: 'See one number' },
    ],
    chartGroups: ['country', 'artist', 'genre', 'year'],
    firstTable: 'Track',
    words: {
      order: ['invoice', 'invoices'],
      product: ['artist', 'artists'],
      category: ['genre', 'genres'],
      place: ['country', 'countries'],
      units: 'tracks sold',
    },
  },
}
