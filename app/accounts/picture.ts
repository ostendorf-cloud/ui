// SPDX-License-Identifier: Apache-2.0
// Inspect headers before allocating a decoded bitmap. The server validates the encoded square.
function dimensions(data: DataView, type: string) {
  const byte = (offset: number) => data.getUint8(offset)
  const word = (offset: number) => data.getUint16(offset)
  const tag = (offset: number) => data.getUint32(offset)
  if (
    type === 'image/png' &&
    tag(0) === 0x89504e47 &&
    tag(4) === 0x0d0a1a0a &&
    tag(12) === 0x49484452
  )
    return { width: tag(16), height: tag(20) }
  if (type === 'image/webp' && tag(0) === 0x52494646 && tag(8) === 0x57454250) {
    const chunk = tag(12)
    if (chunk === 0x56503858 && !(byte(20) & 2)) {
      const size = (offset: number) => 1 + data.getUint16(offset, true) + byte(offset + 2) * 65536
      return { width: size(24), height: size(27) }
    }
    if (chunk === 0x56503820)
      return { width: data.getUint16(26, true) & 16383, height: data.getUint16(28, true) & 16383 }
    if (chunk === 0x5650384c) {
      const size = data.getUint32(21, true)
      return { width: 1 + (size & 16383), height: 1 + ((size >>> 14) & 16383) }
    }
  }
  if (type === 'image/jpeg' && word(0) === 0xffd8) {
    let frame
    let scans = 0
    for (let i = 2; i < data.byteLength;) {
      if (byte(i++) !== 255) continue
      while (byte(i) === 255) i++
      const marker = byte(i++)
      if (marker === 0 || (marker >= 0xd0 && marker <= 0xd7)) continue
      if (marker === 0xd9) break
      if (marker === 0xda && ++scans > 32) return
      if ([0xc0, 0xc1, 0xc2].includes(marker)) {
        if (frame) return
        frame = { width: word(i + 5), height: word(i + 3) }
      }
      const length = word(i)
      if (length < 2) return
      i += length
    }
    return frame
  }
}
function allowed({ width, height }: { width: number; height: number }) {
  return width > 0 && height > 0 && width <= 8192 && height <= 8192 && width * height <= 16_000_000
}
export async function decodePicture(file: File) {
  if (file.size > 5 * 1024 * 1024) return 'large'
  try {
    const size = dimensions(new DataView(await file.arrayBuffer()), file.type)
    if (!size) return 'invalidPicture'
    if (!allowed(size)) return 'large'
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    if (allowed(bitmap)) return bitmap
    bitmap.close()
    return 'large'
  } catch {
    return 'invalidPicture'
  }
}
export function drawCrop(
  canvas: HTMLCanvasElement,
  image: ImageBitmap,
  x: number,
  y: number,
  zoom: number,
) {
  const side = (Math.min(image.width, image.height) * 100) / zoom
  const context = canvas.getContext('2d', { alpha: false })!
  // Match accounts-go's white matte before JPEG encoding drops transparency.
  context.fillStyle = 'white'
  context.fillRect(0, 0, 256, 256)
  context.drawImage(
    image,
    ((image.width - side) * x) / 100,
    ((image.height - side) * y) / 100,
    side,
    side,
    0,
    0,
    256,
    256,
  )
}
