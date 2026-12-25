/**
 * Worked examples for the landing page. The figures are real values from the shop's sample data.
 * In `words` and `sql`, the number links a word to its SQL lines:
 * 0 plain, 1 grouping, 2 measure, 3 filter, 4 limit or order.
 */
export const EXAMPLES = [
  {
    name: 'Top products',
    answer: 'Thandak AC 1.5 Ton earned the most in 2025, with ₹5,43,885.',
    words: [
      [0, 'Show the '], [4, 'top 5'], [0, ' '], [1, 'products'], [0, ' by '], [2, 'revenue'], [0, ' in '], [3, '2025'],
    ],
    sql: [
      [1, 'SELECT p.name AS product,'],
      [2, '       SUM(i.unit_price * i.quantity) AS revenue'],
      [0, 'FROM order_items i'],
      [0, 'JOIN orders o USING (order_id)'],
      [0, 'JOIN products p USING (product_id)'],
      [0, "WHERE o.status <> 'Cancelled'"],
      [3, "  AND strftime('%Y', o.order_date) = '2025'"],
      [1, 'GROUP BY p.product_id'],
      [4, 'ORDER BY revenue DESC LIMIT 5;'],
    ],
    rows: [
      ['Thandak AC 1.5 Ton', 543885], ['Zentel Pro 256 GB', 448786], ['Zentel Fold 512 GB', 341996],
      ['Orbo Note 128 GB', 322981], ['Urbanaut Winter Jacket', 234819],
    ],
  },
  {
    name: 'Cities',
    answer: 'Mumbai brought the most in 2024, with ₹5,76,244.',
    words: [
      [0, 'Which '], [1, 'cities'], [0, ' brought '], [4, 'the most'], [0, ' '], [2, 'revenue'], [0, ' in '], [3, '2024'], [0, '?'],
    ],
    sql: [
      [1, 'SELECT ci.name AS city,'],
      [2, '       SUM(o.total) AS revenue'],
      [0, 'FROM orders o'],
      [0, 'JOIN customers cu USING (customer_id)'],
      [0, 'JOIN cities ci USING (city_id)'],
      [0, "WHERE o.status <> 'Cancelled'"],
      [3, "  AND strftime('%Y', o.order_date) = '2024'"],
      [1, 'GROUP BY ci.city_id'],
      [4, 'ORDER BY revenue DESC LIMIT 5;'],
    ],
    rows: [['Mumbai', 576244], ['Bengaluru', 518578], ['Hyderabad', 488439], ['Kolkata', 458837], ['Delhi', 450719]],
  },
  {
    name: 'Quarterly sales',
    answer: 'October to December was the best quarter of 2025, with ₹23,48,131.',
    words: [[0, 'Show '], [1, 'quarterly'], [0, ' '], [2, 'sales'], [0, ' in '], [3, '2025']],
    sql: [
      [1, "SELECT (strftime('%m', order_date) + 2) / 3 AS quarter,"],
      [2, '       SUM(total) AS sales'],
      [0, 'FROM orders'],
      [0, "WHERE status <> 'Cancelled'"],
      [3, "  AND strftime('%Y', order_date) = '2025'"],
      [1, 'GROUP BY quarter'],
      [4, 'ORDER BY quarter;'],
    ],
    rows: [['Jan to Mar', 1640546], ['Apr to Jun', 1530837], ['Jul to Sep', 1680460], ['Oct to Dec', 2348131]],
  },
]

export const CHECK_STEPS = [
  {
    name: 'The first draft',
    tag: 'Draft',
    role: 2,
    heading: 'Runs without an error, but counts the wrong thing',
    sql: [[1, 'SELECT method,'], [3, '       COUNT(*) AS revenue'], [0, 'FROM payments'], [1, 'GROUP BY method;']],
    text: 'Question: revenue by payment method. The database would accept this query without an error.',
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
    heading: 'The draft counts payments, not revenue',
    sql: [[3, 'COUNT(*)       number of payments'], [2, 'SUM(amount)    revenue']],
    text: 'The verifier compares the SQL with the question: filters, joins, grouping and sorting.',
  },
  {
    name: 'Fixed and run',
    tag: 'Correct',
    role: 4,
    heading: 'Rewritten, checked again, then run',
    sql: [
      [1, 'SELECT method,'], [2, '       SUM(amount) AS revenue'], [0, 'FROM payments JOIN orders USING (order_id)'],
      [2, "WHERE orders.status <> 'Cancelled'"], [1, 'GROUP BY method;'],
    ],
    text: 'It gets up to three tries. If it still is not right, QueryAI asks you to reword the question instead of guessing.',
  },
]

export const FEATURES = [
  { icon: 'chart', title: 'Charts', text: 'Each result opens as a bar, line or pie chart. Change the axes, type and colour, then save it as PNG.' },
  { icon: 'pin', title: 'Sales map', text: 'Revenue of 28 Indian cities on a real map, from light yellow to red.' },
  { icon: 'database', title: 'Database browser', text: 'Every table with their columns, keys, links and sample rows.' },
  { icon: 'report', title: 'Reports', text: 'Question, SQL, table and chart in one PDF, Excel or CSV file.' },
  { icon: 'people', title: 'Managed accounts', text: 'Admins approve every new account and can switch one off at any time.' },
  { icon: 'activity', title: 'Activity log', text: 'Logins, questions and exports, recorded with time and employee.' },
]

/** Sizes of the shop's sample data. */
export const STATS = [
  { value: 5449, name: 'orders, 2023 to 2025' },
  { value: 98, name: 'products in 10 categories' },
  { value: 28, name: 'Indian cities on the map' },
  { value: 10, name: 'connected tables' },
]

export const SAMPLE_QUESTIONS = [
  'Top 5 products by revenue in 2025',
  'Which cities brought the most revenue in 2024?',
  'Monthly sales in 2025',
  'How many products were never sold?',
  'Which category has the most returns?',
  'Top customers by total spend',
  'How many orders were paid by UPI?',
  'Products with a rating below 4',
]
