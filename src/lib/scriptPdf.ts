import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';

/** Loaded only on the script launch page. Everything here runs in the writer's browser. */
async function open(file: File) {
  try {
    return await PDFDocument.load(await file.arrayBuffer());
  } catch (reason) {
    if (reason instanceof Error && /encrypt/i.test(reason.message)) {
      throw new Error('This PDF is password protected. Export a copy without a password and choose that one.');
    }
    throw new Error('This file could not be read as a PDF. Export the script as PDF and try again.');
  }
}

export async function countPages(file: File) {
  return (await open(file)).getPageCount();
}

/** The first pages of the script with a watermark on each, for buyers to read before licensing. */
export async function makePreview(file: File, pages: number, handle: string): Promise<File> {
  const source = await open(file);
  const total = source.getPageCount();
  const preview = await PDFDocument.create();
  const font = await preview.embedFont(StandardFonts.HelveticaBold);
  const copied = await preview.copyPages(source, source.getPageIndices().slice(0, pages));

  copied.forEach((page, index) => {
    preview.addPage(page);
    const { width, height } = page.getSize();
    const mark = 'PRIMAX PREVIEW';
    const size = Math.min(width, height) / 9;
    const reach = font.widthOfTextAtSize(mark, size) / 2 / Math.SQRT2;
    for (const y of [0.25, 0.62]) {
      page.drawText(mark, {
        x: width / 2 - reach + size / 3,
        y: height * y - reach + size / 3,
        size,
        font,
        rotate: degrees(45),
        color: rgb(0.35, 0.35, 0.35),
        opacity: 0.16,
      });
    }
    page.drawText(`${handle}  |  Primax preview  |  Page ${index + 1} of ${total}`, {
      x: 36,
      y: 18,
      size: 8,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });
  });

  const bytes = await preview.save();
  return new File([bytes as BlobPart], 'preview.pdf', { type: 'application/pdf' });
}
