/**
 * Worked examples for the landing page. The figures are real values of backend/data/music.sqlite.
 * In `words` and `sql`, the number links a word to its SQL lines:
 * 0 plain, 1 grouping, 2 measure, 3 filter, 4 limit or order.
 */
export const EXAMPLES = [
  {
    name: 'Top artists',
    answer: 'Arijit Singh earned the most in 2025, with $10.90.',
    words: [
      [0, 'Show the '], [4, 'top 5'], [0, ' '], [1, 'artists'], [0, ' by '], [2, 'revenue'], [0, ' in '], [3, '2025'],
    ],
    sql: [
      [1, 'SELECT ar.Name AS artist,'],
      [2, '       SUM(il.UnitPrice * il.Quantity) AS revenue'],
      [0, 'FROM InvoiceLine il'],
      [0, 'JOIN Invoice i USING (InvoiceId)'],
      [0, 'JOIN Track t USING (TrackId)'],
      [0, 'JOIN Album al USING (AlbumId)'],
      [0, 'JOIN Artist ar USING (ArtistId)'],
      [3, "WHERE strftime('%Y', i.InvoiceDate) = '2025'"],
      [1, 'GROUP BY ar.ArtistId'],
      [4, 'ORDER BY revenue DESC LIMIT 5;'],
    ],
    rows: [['Arijit Singh', 10.9], ['Udit Narayan', 9.91], ['Eric Clapton', 9.9], ['Lata Mangeshkar', 9.9], ['Metallica', 8.91]],
  },
  {
    name: 'Countries',
    answer: 'The USA brought the most in 2024, with $127.98.',
    words: [
      [0, 'Which '], [1, 'countries'], [0, ' brought '], [4, 'the most'], [0, ' '], [2, 'revenue'], [0, ' in '], [3, '2024'], [0, '?'],
    ],
    sql: [
      [1, 'SELECT BillingCountry AS country,'],
      [2, '       SUM(Total) AS revenue'],
      [0, 'FROM Invoice'],
      [3, "WHERE strftime('%Y', InvoiceDate) = '2024'"],
      [1, 'GROUP BY BillingCountry'],
      [4, 'ORDER BY revenue DESC LIMIT 5;'],
    ],
    rows: [['USA', 127.98], ['Brazil', 53.46], ['Canada', 42.57], ['France', 36.66], ['Portugal', 24.77]],
  },
  {
    name: 'Quarterly sales',
    answer: 'October to December was the best quarter of 2025, with $125.86.',
    words: [[0, 'Show '], [1, 'quarterly'], [0, ' '], [2, 'sales'], [0, ' in '], [3, '2025']],
    sql: [
      [1, "SELECT (strftime('%m', InvoiceDate) + 2) / 3 AS quarter,"],
      [2, '       SUM(Total) AS sales'],
      [0, 'FROM Invoice'],
      [3, "WHERE strftime('%Y', InvoiceDate) = '2025'"],
      [1, 'GROUP BY quarter'],
      [4, 'ORDER BY quarter;'],
    ],
    rows: [['Jan to Mar', 102.96], ['Apr to Jun', 108.9], ['Jul to Sep', 112.86], ['Oct to Dec', 125.86]],
  },
]

export const CHECK_STEPS = [
  {
    name: 'The first draft',
    tag: 'Draft',
    role: 2,
    heading: 'Runs without an error, but counts the wrong thing',
    sql: [[1, 'SELECT BillingCountry,'], [3, '       COUNT(*) AS revenue'], [0, 'FROM Invoice'], [1, 'GROUP BY BillingCountry;']],
    text: 'Question: revenue by country. The database would accept this query without an error.',
  },
  {
    name: 'Safety check',
    tag: 'Passed',
    role: 1,
    heading: 'Read-only, and every table and column exists',
    sql: [[1, 'Only reads data        yes'], [1, 'Tables exist           yes'], [1, 'Columns exist          yes']],
    text: 'INSERT, UPDATE, DELETE and DROP are blocked here, before anything reaches the database.',
  },
  {
    name: 'Meaning check',
    tag: 'Problem found',
    role: 3,
    heading: 'The draft counts invoices, not revenue',
    sql: [[3, 'COUNT(*)      number of invoices'], [2, 'SUM(Total)    revenue']],
    text: 'The verifier compares the SQL with the question: filters, joins, grouping and sorting.',
  },
  {
    name: 'Fixed and run',
    tag: 'Correct',
    role: 4,
    heading: 'Rewritten, checked again, then run',
    sql: [[1, 'SELECT BillingCountry,'], [2, '       SUM(Total) AS revenue'], [0, 'FROM Invoice'], [1, 'GROUP BY BillingCountry;']],
    text: 'It gets up to three tries. If it still is not right, QueryAI asks you to reword the question instead of guessing.',
  },
]

export const FEATURES = [
  { icon: 'chart', title: 'Charts', text: 'Each result opens as a bar, line or pie chart. Change the axes, type and colour, then save it as PNG.' },
  { icon: 'pin', title: 'World map', text: 'Revenue of 24 countries on a real map, from light yellow to red. Play a year to see it change.' },
  { icon: 'database', title: 'Database browser', text: 'All 11 tables with their columns, keys, links and sample rows.' },
  { icon: 'report', title: 'Reports', text: 'Question, SQL, table and chart in one PDF, Excel or CSV file.' },
  { icon: 'people', title: 'Managed accounts', text: 'Admins approve every new account and can switch one off at any time.' },
  { icon: 'activity', title: 'Activity log', text: 'Logins, questions and exports, recorded with time and employee.' },
]

/** Sizes of the music store database. */
export const STATS = [
  { value: 2093, name: 'songs to ask about' },
  { value: 412, name: 'invoices, 2021 to 2025' },
  { value: 24, name: 'countries on the map' },
  { value: 11, name: 'connected tables' },
]

export const SAMPLE_QUESTIONS = [
  'Top 5 artists by revenue in 2025',
  'Which countries brought the most revenue in 2024?',
  'Monthly sales in 2025',
  'How many songs does Arijit Singh have?',
  'Top 5 Punjabi songs by tracks sold',
  'Top customers by total spend',
  'Which employee supports the most customers?',
  'Bollywood songs composed by A.R. Rahman',
]
