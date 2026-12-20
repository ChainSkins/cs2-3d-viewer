import { IS_MOBILE_DEVICE } from '@/lib/device'

let cap = IS_MOBILE_DEVICE ? 1024 : 2048

export const textureCap = (): number => cap

export function setTextureCap(size: number): void {
  cap = size
}

export async function fitToCap(image: HTMLImageElement): Promise<HTMLImageElement | ImageBitmap | HTMLCanvasElement> {
  const scale = cap / Math.max(image.width, image.height)
  if (scale >= 1) return image
  const width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale))
  try {
    return await createImageBitmap(image, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  } catch {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
    return canvas
  }
}
