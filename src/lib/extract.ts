/**
 * Turns an uploaded document into text the AI can read.
 * PDFs are read in the browser, images are OCR'd, text files pass through.
 */

const MAX_CHARS = 28_000

let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null

async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then(async (pdfjs) => {
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default
      return pdfjs
    })
  }
  return pdfjsPromise
}

async function extractPdf(file: File, onProgress?: (label: string, ratio?: number) => void): Promise<string> {
  const pdfjs = await getPdfjs()
  onProgress?.('Reading the PDF…')
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages = Math.min(pdf.numPages, 30)
  let text = ''
  for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    text += `${pageText}\n`
    onProgress?.(`Reading page ${pageNumber} of ${pages}…`, pageNumber / pages)
  }
  if (pdf.numPages > pages) text += '\n[Only the first 30 pages were read.]\n'
  return text.trim()
}

async function extractImage(file: File, onProgress?: (label: string, ratio?: number) => void): Promise<string> {
  onProgress?.('Preparing to read the image…')
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', undefined, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.('Reading the image…', m.progress)
    },
  })
  try {
    const { data } = await worker.recognize(file)
    return data.text?.trim() ?? ''
  } finally {
    await worker.terminate()
  }
}

export async function extractDocumentText(
  file: File,
  onProgress?: (label: string, ratio?: number) => void,
): Promise<string> {
  const name = file.name.toLowerCase()
  let text = ''

  if (file.type === 'application/pdf' || name.endsWith('.pdf')) {
    text = await extractPdf(file, onProgress)
  } else if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|heic|heif|bmp|tiff?)$/.test(name)) {
    text = await extractImage(file, onProgress)
  } else if (file.type.startsWith('text/') || /\.(txt|md|csv|json|tsv)$/.test(name)) {
    onProgress?.('Reading the document…')
    text = await file.text()
  } else if (name.endsWith('.docx')) {
    throw new Error('Word documents are not supported yet. Please upload a PDF, an image, or paste the text.')
  } else {
    throw new Error('This file type is not supported. Please upload a PDF, an image, or a text file.')
  }

  text = text.replace(/\n{3,}/g, '\n\n').trim()
  if (!text) {
    throw new Error(
      'No readable text was found. If this is a photo, try a clearer, well-lit picture, or paste the text instead.',
    )
  }
  if (text.length > MAX_CHARS) {
    text = `${text.slice(0, MAX_CHARS)}\n\n[The document was shortened to fit. Ask about a specific section if something is missing.]`
  }
  return text
}

export const ACCEPTED_FILES = '.pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.json'
