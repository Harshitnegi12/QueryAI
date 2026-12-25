/** Set this to true to show the online shopping store as a second database in the menu. */
const SHOW_SHOP = false

/**
 * The databases the app can use. The keys match backend/app/datasets.
 * `words` are the names used on the pages, as one and many.
 */
const ALL = {
  chinook: {
    name: 'Chinook music store',
    shortName: 'Chinook',
    about: 'Indian and world hits',
    currency: 'USD',
    years: [2021, 2022, 2023, 2024, 2025],
    placeholder: 'Ask about singers, songs, sales or customers',
    ideas: [
      { question: 'Top 5 artists by revenue in 2025', hint: 'Bar chart', icon: 'music' },
      { question: 'Which countries brought the most revenue in 2024?', hint: 'Bar chart', icon: 'pin' },
      { question: 'Monthly sales in 2025', hint: 'Month by month', icon: 'history' },
      { question: 'How many songs does Arijit Singh have?', hint: 'One number', icon: 'activity' },
      { question: 'Top 5 genres by tracks sold', hint: 'Bar chart', icon: 'chart' },
      { question: 'Which customers spent the most?', hint: 'Bar chart', icon: 'people' },
    ],
    chartGroups: ['country', 'artist', 'genre', 'year'],
    readyCharts: [
      { name: 'Top countries', group: 'country', type: 'bar' },
      { name: 'Top artists', group: 'artist', type: 'bar' },
      { name: 'Share of each genre', group: 'genre', type: 'pie' },
      { name: 'Revenue over the years', group: 'year', type: 'line' },
    ],
    firstTable: 'Track',
    words: {
      order: ['invoice', 'invoices'],
      product: ['artist', 'artists'],
      category: ['genre', 'genres'],
      place: ['country', 'countries'],
      units: 'tracks sold',
    },
  },
  shop: {
    name: 'Online Shopping Store',
    shortName: 'Shopping',
    about: 'Sample data',
    currency: 'INR',
    years: [2023, 2024, 2025],
    placeholder: 'Ask about sales, products, cities or customers',
    ideas: [
      { question: 'Top 5 products by revenue in 2025', hint: 'Bar chart', icon: 'chart' },
      { question: 'Which cities brought the most revenue in 2024?', hint: 'Bar chart', icon: 'pin' },
      { question: 'Monthly sales in 2025', hint: 'Month by month', icon: 'history' },
      { question: 'How many orders were paid by UPI?', hint: 'One number', icon: 'activity' },
      { question: 'Which category has the most returns?', hint: 'Bar chart', icon: 'chart' },
      { question: 'Top 5 products by units sold in Mumbai', hint: 'Bar chart', icon: 'basket' },
    ],
    chartGroups: ['category', 'city', 'payment', 'year'],
    readyCharts: [
      { name: 'Top cities', group: 'city', type: 'bar' },
      { name: 'Share of each category', group: 'category', type: 'pie' },
      { name: 'Revenue over the years', group: 'year', type: 'line' },
    ],
    firstTable: 'orders',
    words: {
      order: ['order', 'orders'],
      product: ['product', 'products'],
      category: ['category', 'categories'],
      place: ['city', 'cities'],
      units: 'units sold',
    },
  },
}

export const DATASETS = SHOW_SHOP ? ALL : { chinook: ALL.chinook }
export const FIRST_DATASET = Object.keys(DATASETS)[0]
