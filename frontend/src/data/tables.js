/** What each Chinook table holds, and where its box sits on the table map (left and top in px). */
export const TABLES = {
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
