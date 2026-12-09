/** Wandelt das Turnierbaum-SVG in eine Vektor-PDF um (A3 oder A4 quer). */
export async function svgToPdf(svg: SVGSVGElement, format: 'a3' | 'a4', filename: string) {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import('jspdf'), import('svg2pdf.js')])
  const [w, h] = format === 'a3' ? [420, 297] : [297, 210]
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format })
  doc.setProperties({ title: 'Game On! – Turnierbaum Darts-WM 2026/27', creator: 'Game On!' })
  // Web-Schriften sind im PDF nicht eingebettet: auf Helvetica abbilden.
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.querySelectorAll('text').forEach((t) => t.setAttribute('font-family', 'helvetica'))
  clone.setAttribute('width', String(w))
  clone.setAttribute('height', String(h))
  clone.style.position = 'absolute'
  clone.style.left = '-99999px'
  document.body.appendChild(clone)
  try {
    await svg2pdf(clone, doc, { x: 0, y: 0, width: w, height: h })
  } finally {
    clone.remove()
  }
  return { doc, blob: doc.output('blob') as Blob, save: () => doc.save(filename) }
}
