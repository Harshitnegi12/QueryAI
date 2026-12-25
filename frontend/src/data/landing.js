/**
 * Worked examples for the landing page. The figures are real Chinook values.
 * In `words` and `sql`, the number is the colour role:
 * 0 plain, 1 grouping, 2 measure, 3 filter, 4 limit or order.
 */
export const EXAMPLES = [
  {
    question: 'Top 5 artists by revenue in 2025',
    title: 'Top artists, 2025',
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
    rows: [['Iron Maiden', 35.64], ['U2', 24.75], ['Metallica', 16.83], ['Lost', 15.92], ['Led Zeppelin', 14.85]],
  },
  {
    question: 'Which countries brought the most revenue in 2024?',
    title: 'Revenue by country, 2024',
    words: [
      [0, 'Which '], [1, 'countries'], [0, ' brought '], [4, 'the most'], [0, ' '], [2, 'revenue'], [0, ' in '], [3, '2024'],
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
    question: 'Quarterly sales in 2025',
    title: 'Quarterly sales, 2025',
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
    heading: 'It runs. It is also wrong.',
    sql: [[1, 'SELECT BillingCountry,'], [3, '       COUNT(*) AS revenue'], [0, 'FROM Invoice'], [1, 'GROUP BY BillingCountry;']],
    text: 'Question: revenue by country. The database would accept this query without an error.',
  },
  {
    name: 'Safety check',
    tag: 'Passed',
    role: 1,
    heading: 'One SELECT, real tables, nothing risky.',
    sql: [[1, 'Only reads data        yes'], [1, 'Tables exist           yes'], [1, 'Columns exist          yes']],
    text: 'INSERT, UPDATE, DELETE and DROP are blocked here, before anything reaches the database.',
  },
  {
    name: 'Meaning check',
    tag: 'Problem found',
    role: 3,
    heading: 'This counts invoices, not money.',
    sql: [[3, 'COUNT(*)      number of invoices'], [2, 'SUM(Total)    revenue']],
    text: 'The verifier compares the SQL with the question: filters, joins, grouping and sorting.',
  },
  {
    name: 'Fixed and run',
    tag: 'Correct',
    role: 4,
    heading: 'Rewritten, checked again, then run.',
    sql: [[1, 'SELECT BillingCountry,'], [2, '       SUM(Total) AS revenue'], [0, 'FROM Invoice'], [1, 'GROUP BY BillingCountry;']],
    text: 'It gets up to three tries. If it still is not right, QueryAI asks you to reword the question instead of guessing.',
  },
]
