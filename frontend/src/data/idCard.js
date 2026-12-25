/** Draws an employee's ID card, and saves it as a picture or as a PDF in the size of a bank card. */
import QrCode from 'qrcode-generator'
import { saveFile } from './download.js'
import { formatDate } from './format.js'

/** Cards always point here, also when they are made on the laptop. */
export const LIVE_SITE = 'https://queryai-ten.vercel.app'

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
const QR_DOT = 5
const QR_TOP = 758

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

export async function drawIdCard(canvas, user, code) {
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
  drawBottom(pen, code)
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

/** Two details side by side in each row, and the email next to the QR code. */
function drawDetails(pen, user) {
  const half = MIDDLE + 18
  const details = [
    ['Employee ID', user.employee_code, MARGIN, 0],
    ['Role', user.role === 'admin' ? 'Admin' : 'Employee', half, 0],
    ['Phone', user.phone, MARGIN, 1],
    ['Date of joining', user.joining_date ? formatDate(user.joining_date) : '-', half, 1],
    ['Email', user.email, MARGIN, 2],
  ]
  pen.textAlign = 'left'
  details.forEach(([name, value, x, row]) => {
    const y = 610 + row * 80
    const space = row === 2 ? 335 : half - MARGIN - 28
    pen.fillStyle = QUIET
    write(pen, name, x, y, { size: 20, weight: 500 })
    pen.fillStyle = INK
    write(pen, value, x, y + 33, { size: 27, weight: 700, space })
  })
  pen.fillStyle = LINE
  for (const y of [574, 654, 734]) pen.fillRect(MARGIN, y, WIDTH - 2 * MARGIN, 2)
}

/** A QR code that opens the page which says if this card is valid. */
function drawBottom(pen, code) {
  const qr = QrCode(0, 'M')
  qr.addData(`${LIVE_SITE}/verify/${code}`)
  qr.make()
  const count = qr.getModuleCount()
  const left = WIDTH - MARGIN - count * QR_DOT
  pen.fillStyle = '#000'
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (qr.isDark(row, column)) pen.fillRect(left + column * QR_DOT, QR_TOP + row * QR_DOT, QR_DOT, QR_DOT)
    }
  }
  pen.fillStyle = BLUE
  write(pen, 'Scan to verify', MARGIN, 868, { size: 25, weight: 700 })
  pen.fillStyle = QUIET
  write(pen, 'Shows if this person is', MARGIN, 897, { size: 20, weight: 500 })
  write(pen, 'an employee today', MARGIN, 922, { size: 20, weight: 500 })

  fillShape(pen, SKY, [0, 978], [WIDTH, 954], [WIDTH, HEIGHT], [0, HEIGHT])
  fillShape(pen, NAVY, [0, 988], [WIDTH, 964], [WIDTH, HEIGHT], [0, HEIGHT])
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
