/** Draws an employee's ID card, and saves it as a picture or as a PDF in the size of a bank card. */
import { saveFile } from './download.js'

// 54 x 85.6 mm, a bank card standing up, at 300 dots per inch.
const WIDTH = 638
const HEIGHT = 1011
const POINTS = { width: 153.07, height: 242.65 } // The same size in a PDF.
const FONT = 'Inter, "Segoe UI", Roboto, Arial, sans-serif'
const BLUE = '#2563eb'
const DARK = '#4338ca'
const INK = '#0f172a'
const QUIET = '#475569'
const MARGIN = 52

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

  pen.textAlign = 'center'
  pen.fillStyle = INK
  write(pen, user.name, WIDTH / 2, 552, { size: 46, weight: 700 })
  pen.fillStyle = BLUE
  write(pen, user.department, WIDTH / 2, 602, { size: 30, weight: 600 })
  drawDetails(pen, user)
  pen.fillStyle = BLUE
  pen.fillRect(0, HEIGHT - 20, WIDTH, 20)
}

function drawTop(pen) {
  const colours = pen.createLinearGradient(0, 0, WIDTH, 330)
  colours.addColorStop(0, BLUE)
  colours.addColorStop(1, DARK)
  pen.fillStyle = colours
  pen.beginPath()
  pen.moveTo(0, 0)
  pen.lineTo(WIDTH, 0)
  pen.lineTo(WIDTH, 290)
  pen.quadraticCurveTo(WIDTH / 2, 390, 0, 290)
  pen.fill()
  pen.fillStyle = '#fff'
  pen.textAlign = 'center'
  write(pen, 'QueryAI', WIDTH / 2, 88, { size: 50, weight: 700 })
  write(pen, 'Employee ID card', WIDTH / 2, 130, { size: 25, weight: 500 })
}

function drawPhoto(pen, photo) {
  const [x, y, radius] = [WIDTH / 2, 325, 150]
  const circle = (size) => {
    pen.beginPath()
    pen.arc(x, y, size, 0, 2 * Math.PI)
  }
  pen.fillStyle = '#fff'
  circle(radius + 12)
  pen.fill()
  pen.save()
  circle(radius)
  pen.clip()
  pen.drawImage(photo, x - radius, y - radius, 2 * radius, 2 * radius)
  pen.restore()
}

function drawDetails(pen, user) {
  const date = new Date(`${user.joining_date}T00:00`)
  const rows = [
    ['Employee ID', user.employee_code],
    ['Role', user.role === 'admin' ? 'Admin' : 'Employee'],
    ['Phone', user.phone],
    ['Email', user.email],
    ['Joined', user.joining_date ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'],
  ]
  rows.forEach(([name, value], index) => {
    const y = 672 + index * 64
    pen.strokeStyle = '#e2e8f0'
    pen.lineWidth = 2
    pen.beginPath()
    pen.moveTo(MARGIN, y - 40)
    pen.lineTo(WIDTH - MARGIN, y - 40)
    pen.stroke()
    pen.textAlign = 'left'
    pen.fillStyle = QUIET
    write(pen, name, MARGIN, y, { size: 25, weight: 500 })
    pen.textAlign = 'right'
    pen.fillStyle = INK
    write(pen, value, WIDTH - MARGIN, y, { size: 27, weight: 600, space: 350 })
  })
}

/** Long names get smaller letters, so they never run out of the card. */
function write(pen, text, x, y, { size, weight, space = WIDTH - 2 * MARGIN }) {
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
