import { IS_MOBILE_DEVICE } from '@/lib/device'

/** iOS Safari kills the tab once 2048² textures and composites add up: phones (and quality=lite) cap them at 1024. */
let cap = IS_MOBILE_DEVICE ? 1024 : 2048

export const textureCap = (): number => cap

export function setTextureCap(size: number): void {
  cap = size
}

export interface Pixels { data: Uint8Array<ArrayBuffer>; width: number; height: number }

const VS = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`
const FS = `#version 300 es
precision highp float;
uniform sampler2D src;
uniform vec2 size;
out vec4 color;
void main() { color = texture(src, gl_FragCoord.xy / size); }`

let scratch: { gl: WebGL2RenderingContext; program: WebGLProgram } | null = null

function scratchGl(): { gl: WebGL2RenderingContext; program: WebGLProgram } {
  if (scratch && !scratch.gl.isContextLost()) return scratch
  const gl = document.createElement('canvas').getContext('webgl2', { premultipliedAlpha: false, antialias: false, depth: false })!
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const program = gl.createProgram()!
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VS))
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS))
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(program, 0, 'p')
  gl.linkProgram(program)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  scratch = { gl, program }
  return scratch
}

/**
 * The image shrunk to fit the cap, or null when it already fits. Shrunk on the GPU, not a 2D canvas or createImageBitmap:
 * those premultiply alpha on Safari, and masks and normals keep data in every channel (the wood went red and black).
 */
export function fitToCap(image: HTMLImageElement): Pixels | null {
  const scale = cap / Math.max(image.width, image.height)
  if (scale >= 1) return null
  const width = Math.max(1, Math.round(image.width * scale)), height = Math.max(1, Math.round(image.height * scale))
  const { gl, program } = scratchGl()
  const src = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, src)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const target = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, target)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height)
  const fb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0)
  gl.viewport(0, 0, width, height)
  gl.useProgram(program)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, src)
  gl.uniform1i(gl.getUniformLocation(program, 'src'), 0)
  gl.uniform2f(gl.getUniformLocation(program, 'size'), width, height)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  const data = new Uint8Array(width * height * 4)
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteFramebuffer(fb)
  gl.deleteTexture(src)
  gl.deleteTexture(target)
  return { data, width, height }
}

/** A texture's image for a 2D canvas (drawImage): shrunk textures hold raw pixels. */
export function drawable(image: unknown): CanvasImageSource {
  const px = image as Partial<Pixels>
  if (!(px.data instanceof Uint8Array)) return image as CanvasImageSource
  const canvas = document.createElement('canvas')
  canvas.width = px.width!
  canvas.height = px.height!
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.data.buffer), px.width!, px.height!), 0, 0)
  return canvas
}
