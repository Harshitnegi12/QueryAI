/** Saves a file from the page. */
export function saveFile(blob, filename) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

const COPIED_STYLES = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'font-family', 'font-size', 'font-weight', 'text-anchor']
const SCALE = 2
const TITLE_HEIGHT = 48

/** Turns an SVG chart on the page into a PNG with its title on top. */
export async function saveChartAsPng(svg, title, filename) {
  const { width, height } = svg.getBoundingClientRect()
  const page = getComputedStyle(document.body)
  const card = getComputedStyle(document.documentElement).getPropertyValue('--s1')

  // The copy is drawn on its own, so it needs the real colours instead of theme names.
  const copy = svg.cloneNode(true)
  const originals = [svg, ...svg.querySelectorAll('*')]
  const copies = [copy, ...copy.querySelectorAll('*')]
  originals.forEach((element, index) => {
    const style = getComputedStyle(element)
    COPIED_STYLES.forEach((name) => copies[index].style.setProperty(name, style.getPropertyValue(name)))
  })
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', width)
  copy.setAttribute('height', height)

  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = width * SCALE
  canvas.height = (height + TITLE_HEIGHT) * SCALE
  const context = canvas.getContext('2d')
  context.scale(SCALE, SCALE)
  context.fillStyle = card
  context.fillRect(0, 0, width, height + TITLE_HEIGHT)
  context.fillStyle = page.color
  context.font = `600 18px ${page.fontFamily}`
  context.fillText(title, 16, 30)
  context.drawImage(image, 0, TITLE_HEIGHT, width, height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  saveFile(blob, filename)
}
