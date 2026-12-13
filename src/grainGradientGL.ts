import { grainGradientFragmentShader } from './grainGradientShader'

const vertexSource = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0., 1.); }
`

/** Where the colour goes, in CSS px unless noted. */
export type SurfaceShape = {
  /** Left reach, left wave, right reach, right wave: fractions of the margin beside the calm column. */
  sides: readonly [number, number, number, number]
  /** Top reach and wave, bottom reach and wave, deepest at the sides. */
  ends: readonly [number, number, number, number]
  /** Blob radii: top left, top right, and at the page's end bottom left, bottom right. */
  corners: readonly [number, number, number, number]
  /** How many times as high as it is wide each corner's blob is, in the same order; circles without it. */
  tall?: readonly [number, number, number, number]
  /** Half the width of the column down the middle that the sides leave plain. */
  calm: number
  /** How long the sides' waves are, down the page. */
  wavelength: number
}

/** A rectangle of the page: x and y from its top left. */
export type Rect = { x: number; y: number; width: number; height: number }

/** Rows with colour, in CSS px: whole in the first `top` and last `bottom`, fading out over the `fade`s after them. */
export type Zone = readonly [top: number, topFade: number, bottom: number, bottomFade: number]

/** Everything one piece of the page needs, besides the palette. */
export type GrainFrame = {
  /** The piece, in device px of the page. */
  piece: Rect
  shape: SurfaceShape
  /** Device px per CSS px. */
  ratio: number
  /** The page's size in CSS px. */
  width: number
  height: number
  /** Seconds past the frame the page opens on, the same on every row. */
  time: number
  zone: Zone
}

/** A piece's grain, baked once: the colour moves over it, the grain stays. */
export type BakedGrain = { texture: WebGLTexture; piece: Rect }

/** The palette's five colours, base first, as six-digit hex. */
export type GrainPalette = readonly string[]

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (shader === null) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

/**
 * The Grain Gradient's program in `gl`, whose canvas each draw sizes to its piece. Undefined if
 * it does not compile. A piece drawn once is drawn in one pass; one that moves bakes its grain
 * into a texture first (`bake`), and each of its frames then works out only the colour's shape.
 */
export function grainProgram(gl: WebGLRenderingContext, canvas: { width: number; height: number }) {
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, grainGradientFragmentShader)
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  if (vertex === null || fragment === null || program === null || buffer === null) return undefined
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  const position = gl.getProgramParameter(program, gl.LINK_STATUS) ? gl.getAttribLocation(program, 'a_position') : -1
  if (position < 0) return undefined
  const at = (name: string) => gl.getUniformLocation(program, name)
  const resolution = at('u_resolution')
  const origin = at('u_origin')
  const scale = at('u_ratio')
  const time = at('u_time')
  const zone = at('u_zone')
  const pageWidth = at('u_width')
  const pageHeight = at('u_height')
  const sides = at('u_sides')
  const ends = at('u_ends')
  const corners = at('u_corners')
  const tall = at('u_tall')
  const shape = at('u_shape')
  const pass = at('u_pass')
  const colors = ['u_colorBack', 'u_color0', 'u_color1', 'u_color2', 'u_color3'].map(at)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  // The baked grain is read from unit 0.
  gl.uniform1i(at('u_grain'), 0)
  gl.activeTexture(gl.TEXTURE0)

  // Where the piece sits in the page; the grain needs nothing else.
  const placePiece = (piece: Rect) => {
    gl.viewport(0, 0, piece.width, piece.height)
    gl.uniform2f(resolution, piece.width, piece.height)
    gl.uniform2f(origin, piece.x, piece.y)
  }

  return {
    /** False, and nothing set, unless all five are six-digit hex. */
    palette(palette: GrainPalette) {
      if (palette.length !== colors.length || !palette.every(color => /^#[0-9a-f]{6}$/iu.test(color))) return false
      palette.forEach((color, index) => {
        const rgb = Number.parseInt(color.slice(1), 16)
        gl.uniform3f(colors[index], ((rgb >> 16) & 255) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255)
      })
      return true
    },
    /**
     * The grain of `piece`, baked into a texture of its size, or undefined if this GPU cannot
     * draw into one. Free it with `release`.
     */
    bake(piece: Rect): BakedGrain | undefined {
      const texture = gl.createTexture()
      const framebuffer = gl.createFramebuffer()
      if (texture === null || framebuffer === null) return undefined
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, piece.width, piece.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST)
      for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE)
      // A texture drawn into while bound for sampling is a feedback loop, and WebGL skips the draw.
      gl.bindTexture(gl.TEXTURE_2D, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
      if (complete) {
        placePiece(piece)
        gl.uniform1f(pass, 1)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.deleteFramebuffer(framebuffer)
      if (complete) return { texture, piece }
      gl.deleteTexture(texture)
      return undefined
    },
    release(grain: BakedGrain) {
      gl.deleteTexture(grain.texture)
    },
    /** A frame of `frame.piece` into the canvas: from its baked `grain` if given, else in one pass. */
    draw({ piece, shape: current, ratio, width, height, time: seconds, zone: rows }: GrainFrame, grain?: BakedGrain) {
      if (canvas.width !== piece.width || canvas.height !== piece.height) {
        canvas.width = piece.width
        canvas.height = piece.height
      }
      placePiece(piece)
      gl.bindTexture(gl.TEXTURE_2D, grain?.texture ?? null)
      gl.uniform1f(pass, grain ? 2 : 0)
      gl.uniform1f(scale, ratio)
      gl.uniform1f(time, seconds)
      gl.uniform4f(zone, ...rows)
      gl.uniform1f(pageWidth, width)
      gl.uniform1f(pageHeight, height)
      gl.uniform4f(sides, ...current.sides)
      gl.uniform4f(ends, ...current.ends)
      gl.uniform4f(corners, ...current.corners)
      gl.uniform4f(tall, ...(current.tall ?? [1, 1, 1, 1]))
      gl.uniform2f(shape, current.calm, current.wavelength)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
