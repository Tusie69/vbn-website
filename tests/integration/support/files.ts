import sharp from 'sharp'

export type TestFile = { data: Buffer; mimetype: string; name: string; size: number }

/** Ảnh PNG đặc một màu, dùng cho các ô ảnh trong test. */
export async function pngFile(width: number, height: number): Promise<TestFile> {
  const data = await sharp({ create: { width, height, channels: 3, background: { r: 10, g: 20, b: 30 } } })
    .png()
    .toBuffer()
  return { data, mimetype: 'image/png', name: `anh-${width}x${height}.png`, size: data.length }
}

/**
 * Tệp PDF nhỏ nhất mà Payload chấp nhận: phải có đầu %PDF-, bảng xref và dấu %%EOF,
 * vì Payload kiểm tra cấu trúc tệp chứ không chỉ tin vào mimetype gửi lên.
 */
export function pdfFile(name = 'tai-lieu-kiem-thu.pdf'): TestFile {
  const data = Buffer.from(
    ['%PDF-1.4', '1 0 obj<</Type/Catalog>>endobj', 'xref', '0 0', 'trailer<</Root 1 0 R>>', 'startxref', '0', '%%EOF', ''].join('\n'),
    'latin1',
  )
  return { data, mimetype: 'application/pdf', name, size: data.length }
}
