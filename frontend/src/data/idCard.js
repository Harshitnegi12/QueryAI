/** Draws an employee's ID card, and saves it as a picture or as a PDF in the size of a bank card. */
import { saveFile } from './download.js'

// 54 x 85.6 mm, a bank card standing up, at 300 dots per inch.
const WIDTH = 638
const HEIGHT = 1011
const POINTS = { width: 153.07, height: 242.65 } // The same size in a PDF.
const FONT = '"Inter Variable", Inter, "Segoe UI", Roboto, Arial, sans-serif'
const NAVY = '#0b1f4d'
const BLUE = '#2563eb'
const SKY = '#38bdf8'
const INK = '#0f172a'
const QUIET = '#64748b'
const LINE = '#e2e8f0'
const MARGIN = 54
const MIDDLE = WIDTH / 2

/** What has to be filled in before a card can be made. */
export const missingDetails = (user) =>
  [
    ['Photo', user.photo_at],
    ['Full name', user.name],
    ['Department', user.department],
    ['Phone', user.phone],
    ['Email', user.email],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name)

export async function drawIdCard(canvas, user) {
  await document.fonts.load(`700 46px ${FONT}`)
  const photo = new Image()
  photo.src = `/api/auth/photo/${user.id}?at=${encodeURIComponent(user.photo_at)}`
  await photo.decode()

  canvas.width = WIDTH
  canvas.height = HEIGHT
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  drawTop(pen)
  drawPhoto(pen, photo)
  drawName(pen, user)
  drawDetails(pen, user)
  drawBottom(pen, user)
}

function fillShape(pen, colour, ...points) {
  pen.fillStyle = colour
  pen.beginPath()
  points.forEach(([x, y]) => pen.lineTo(x, y))
  pen.fill()
}

function drawTop(pen) {
  fillShape(pen, SKY, [0, 0], [WIDTH, 0], [WIDTH, 226], [0, 318])
  fillShape(pen, BLUE, [0, 0], [WIDTH, 0], [WIDTH, 214], [0, 306])
  fillShape(pen, NAVY, [0, 0], [WIDTH, 0], [WIDTH, 150], [0, 290])

  // The logo: three bars that grow, next to the name.
  pen.textAlign = 'left'
  pen.font = `700 46px ${FONT}`
  const start = MIDDLE - (pen.measureText('QueryAI').width + 66) / 2
  ;[[22, SKY], [36, '#93c5fd'], [50, '#fff']].forEach(([height, colour], index) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.roundRect(start + index * 18, 90 - height, 13, height, 4)
    pen.fill()
  })
  pen.fillStyle = '#fff'
  write(pen, 'QueryAI', start + 66, 88, { size: 46, weight: 700 })
  pen.textAlign = 'center'
  pen.fillStyle = '#cbd5f5'
  write(pen, 'EMPLOYEE IDENTITY CARD', MIDDLE, 130, { size: 19, weight: 600, spacing: 4 })
}

function drawPhoto(pen, photo) {
  const side = 268
  const [x, y] = [MIDDLE - side / 2, 164]
  const frame = (gap, round) => {
    pen.beginPath()
    pen.roundRect(x - gap, y - gap, side + 2 * gap, side + 2 * gap, round)
  }
  pen.save()
  pen.shadowColor = 'rgb(15 23 42 / 0.28)'
  pen.shadowBlur = 26
  pen.shadowOffsetY = 10
  pen.fillStyle = '#fff'
  frame(10, 34)
  pen.fill()
  pen.restore()
  pen.save()
  frame(0, 26)
  pen.clip()
  pen.drawImage(photo, x, y, side, side)
  pen.restore()
}

function drawName(pen, user) {
  pen.textAlign = 'center'
  pen.fillStyle = INK
  write(pen, user.name, MIDDLE, 504, { size: 46, weight: 700 })
  pen.fillStyle = BLUE
  write(pen, user.department.toUpperCase(), MIDDLE, 546, { size: 24, weight: 700, spacing: 3 })
}

/** Two details side by side in each row, and the email over the whole width. */
function drawDetails(pen, user) {
  const joined = new Date(`${user.joining_date}T00:00`)
  const date = { day: '2-digit', month: 'short', year: 'numeric' }
  const half = MIDDLE + 18
  const details = [
    ['Employee ID', user.employee_code, MARGIN, 0],
    ['Role', user.role === 'admin' ? 'Admin' : 'Employee', half, 0],
    ['Phone', user.phone, MARGIN, 1],
    ['Date of joining', user.joining_date ? joined.toLocaleDateString('en-GB', date) : '-', half, 1],
    ['Email', user.email, MARGIN, 2],
  ]
  pen.textAlign = 'left'
  details.forEach(([name, value, x, row]) => {
    const y = 610 + row * 80
    const space = row === 2 ? WIDTH - 2 * MARGIN : half - MARGIN - 28
    pen.fillStyle = QUIET
    write(pen, name, x, y, { size: 20, weight: 500 })
    pen.fillStyle = INK
    write(pen, value, x, y + 33, { size: 27, weight: 700, space })
  })
  pen.fillStyle = LINE
  for (const y of [574, 654, 734]) pen.fillRect(MARGIN, y, WIDTH - 2 * MARGIN, 2)
}

function drawBottom(pen, user) {
  drawBarcode(pen, user.employee_code.toUpperCase(), 834, 82)
  fillShape(pen, SKY, [0, 966], [WIDTH, 940], [WIDTH, HEIGHT], [0, HEIGHT])
  fillShape(pen, NAVY, [0, 976], [WIDTH, 950], [WIDTH, HEIGHT], [0, HEIGHT])
}

// Code 39, which common barcode scanners read. Each sign has 9 bars and gaps, and 1 is a wide one.
const CODE_39 = {
  0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000',
  6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100', A: '100001001', B: '001001001',
  C: '101001000', D: '000011001', E: '100011000', F: '001011000', G: '000001101', H: '100001100',
  I: '001001100', J: '000011100', K: '100000011', L: '001000011', M: '101000010', N: '000010011',
  O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110',
  U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000', Z: '011010000',
  '-': '010000101', '.': '110000100', ' ': '011000100', '*': '010010100',
}
const WIDE = 2.5

/** The employee ID as bars. An ID with other signs, or a very long one, gets no barcode. */
function drawBarcode(pen, code, y, height) {
  const signs = [...`*${code}*`].map((sign) => CODE_39[sign])
  const units = signs.length * (6 + 3 * WIDE + 1) - 1
  const unit = Math.min(4, Math.floor((WIDTH - 2 * MARGIN) / units))
  if (signs.includes(undefined) || unit < 2) return
  let x = MIDDLE - (units * unit) / 2
  pen.fillStyle = INK
  for (const sign of signs) {
    ;[...sign].forEach((isWide, index) => {
      const width = unit * (isWide === '1' ? WIDE : 1)
      if (index % 2 === 0) pen.fillRect(x, y, width, height)
      x += width
    })
    x += unit
  }
}

/** Long names get smaller letters, so they never run out of the card. */
function write(pen, text, x, y, { size, weight, space = WIDTH - 2 * MARGIN, spacing = 0 }) {
  pen.letterSpacing = `${spacing}px`
  const setFont = (pixels) => (pen.font = `${weight} ${pixels}px ${FONT}`)
  setFont(size)
  const width = pen.measureText(text).width
  if (width > space) setFont(Math.max(15, Math.floor((size * space) / width)))
  pen.fillText(text, x, y, space)
}

const toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.95))
const fileName = (user, ending) => `QueryAI ID ${user.name.replace(/[^\p{L}\p{N} ]/gu, '')}.${ending}`

export async function saveCardPicture(canvas, user) {
  saveFile(await toBlob(canvas, 'image/png'), fileName(user, 'png'))
}

export async function saveCardPdf(canvas, user) {
  const picture = await toBlob(canvas, 'image/jpeg')
  saveFile(onePagePdf(picture), fileName(user, 'pdf'))
}

/** A PDF is a list of numbered objects and a table that says where each one starts. */
function onePagePdf(picture) {
  const { width, height } = POINTS
  const drawing = `q ${width} 0 0 ${height} 0 0 cm /Card Do Q`
  const objects = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents 4 0 R /Resources << /XObject << /Card 5 0 R >> >> >>`],
    [`<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`],
    [
      `<< /Type /XObject /Subtype /Image /Width ${WIDTH} /Height ${HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.size} >>\nstream\n`,
      picture,
      '\nendstream',
    ],
  ]
  const parts = ['%PDF-1.4\n']
  const starts = []
  const length = () => parts.reduce((sum, part) => sum + (part.size ?? part.length), 0)
  objects.forEach((content, index) => {
    starts.push(length())
    parts.push(`${index + 1} 0 obj\n`, ...content, '\nendobj\n')
  })
  const table = length()
  const lines = starts.map((start) => `${String(start).padStart(10, '0')} 00000 n \n`).join('')
  parts.push(
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${lines}`,
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`,
  )
  return new Blob(parts, { type: 'application/pdf' })
}
