/** What each table holds, and where its box sits on the table map (left and top in px). */
export const TABLES = {
  // QueryKart shop
  categories: { about: 'Groups of products, such as Mobiles and Fashion.', position: [20, 165] },
  products: { about: 'Everything on sale, with brand and price in rupees.', position: [225, 165] },
  order_items: { about: 'Each product in an order, with price and quantity.', position: [425, 165] },
  orders: { about: 'Each order, with date, status and total.', position: [625, 165] },
  customers: { about: 'People who shop here. The names are made up.', position: [830, 165] },
  cities: { about: 'Cities where customers live, with state and map position.', position: [830, 30] },
  payments: { about: 'How each order was paid.', position: [625, 30] },
  deliveries: { about: 'When each order was shipped and delivered.', position: [625, 370] },
  returns: { about: 'Items sent back, with the reason and refund.', position: [425, 370] },
  reviews: { about: 'Star ratings from customers, 1 to 5.', position: [225, 370] },

  // Chinook music store
  Artist: { about: 'Bands and performers.', position: [20, 30] },
  Album: { about: 'Albums, each by one artist.', position: [225, 30] },
  Genre: { about: 'Music styles, such as Rock and Jazz.', position: [20, 165] },
  MediaType: { about: 'File formats a track is sold in.', position: [20, 300] },
  Track: { about: 'Every song and episode in the store.', position: [425, 165] },
  Playlist: { about: 'Named lists of tracks.', position: [225, 370] },
  PlaylistTrack: { about: 'Which tracks are on which playlist.', position: [425, 370] },
  InvoiceLine: { about: 'Each track sold, with price and quantity.', position: [625, 165] },
  Invoice: { about: 'Each purchase, with date, country and total.', position: [830, 165] },
  Customer: { about: 'People who buy from the store.', position: [830, 30] },
  Employee: { about: 'Store staff who support customers.', position: [625, 30] },
}
