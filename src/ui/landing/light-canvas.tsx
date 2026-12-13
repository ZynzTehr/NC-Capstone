// src/ui/landing/light-canvas.tsx
// The light of the film (ticket 59, stage C): one fullscreen triangle and one fragment shader in raw WebGL, no library and no
// texture. It draws a glow and slow rays that follow the picture in view, cold at the shut steel door, warm as it opens and in the library, over
// the pictures and under the words. It belongs to the motion chunk, which lays it over the pictures with a screen blend.
//
// The film writes into it, it never runs a loop of its own: `draw(state)` is called from the film's own update and draws once.
// So there is no frame loop to cancel when the context is lost; a lost context sets a flag first, and no GL call is made after
// it. Where WebGL is missing, the shader will not compile or the context is lost, `draw` answers false and the CSS gradients of
// landing-motion.module.css (the glows and the conic rays) are the light, as they were before this file. The canvas is
// decoration for the eye alone and holds no text.
import { useLayoutEffect, useRef, type ReactElement } from 'react'
import styles from './landing-motion.module.css'

/** What the film asks of the light at one moment. `x` and `y` are the place of its centre in CSS pixels of the screen. */
export type LightState = {
  x: number
  y: number
  /** Strength of the glow, 0 to 1. The shader never goes past 0.85, so no frame is pure white (ticket 59, decision 17). */
  amount: number
  /** 0 cold, 1 warm. */
  warmth: number
  /** Strength of the rays, 0 to 1. */
  rays: number
  /** How far the rays have turned, in radians. */
  angle: number
  /** How far the light has spread, 0 (a point) to 1 (the whole screen): the glow's radii are multiplied by up to 4.5. */
  grow: number
}

export type LightHandle = {
  /** Draws the light once. True when the canvas drew it; false when the CSS light is to be shown instead. */
  draw(state: LightState): boolean
}

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

const FRAGMENT = `precision mediump float;
uniform vec2 uRes;uniform vec2 uSpot;uniform vec3 uCol;uniform float uAmt;uniform float uRays;uniform float uAngle;uniform float uGrow;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 d=p-uSpot;float r=length(d);float sc=uRes.y*(1.+uGrow*3.5);
  float g=.42*exp(-r/(sc*.05))+.24*exp(-r/(sc*.16))+.12*exp(-r/(sc*.48));
  float a=atan(d.y,d.x)+uAngle;
  vec2 c=vec2(cos(a),sin(a));
  float ray=vn(c*9.)*.55+vn(c*27.+3.)*.45;
  ray=smoothstep(.42,.95,ray);
  float rg=ray*exp(-r/(sc*.65))*uRays;
  float v=min((g+rg*.3)*uAmt,.85);
  gl_FragColor=vec4(uCol*v,1.);
}`

/** The drawing buffer is this share of the canvas's size in CSS pixels: the light is soft, so a quarter of the pixels is plenty. */
const SCALE = 0.5
const COLD: readonly [number, number, number] = [0.62, 0.86, 1]
const WARM: readonly [number, number, number] = [1, 0.72, 0.38]

type Setup = { gl: WebGLRenderingContext; uniforms: Record<string, WebGLUniformLocation | null> }

/** The context, the program and the triangle, or null where any of it is not to be had. */
function setUp(canvas: HTMLCanvasElement): Setup | null {
  let found: WebGLRenderingContext | null = null
  try {
    found = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false })
  } catch {
    found = null
  }
  if (found === null) return null
  const gl = found
  const compile = (type: number, source: string): WebGLShader | null => {
    const shader = gl.createShader(type)
    if (shader === null) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true ? shader : null
  }
  const vertex = compile(gl.VERTEX_SHADER, VERTEX)
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT)
  const program = gl.createProgram()
  if (vertex === null || fragment === null || program === null) return null
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) return null
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  // One triangle that covers the screen.
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const place = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(place)
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0)
  const uniforms: Record<string, WebGLUniformLocation | null> = {}
  for (const name of ['uRes', 'uSpot', 'uCol', 'uAmt', 'uRays', 'uAngle', 'uGrow']) {
    uniforms[name] = gl.getUniformLocation(program, name)
  }
  return { gl, uniforms }
}

export function LightCanvas(props: {
  /** Told the handle when the canvas is ready to draw, and null when it is not, was lost or has gone. */
  onHandle: (handle: LightHandle | null) => void
  onLost: () => void
}): ReactElement {
  const { onHandle, onLost } = props
  const canvas = useRef<HTMLCanvasElement | null>(null)

  useLayoutEffect(() => {
    const element = canvas.current
    if (element === null) return undefined
    const ready = setUp(element)
    if (ready === null) {
      onHandle(null)
      return undefined
    }
    const { gl, uniforms } = ready
    // Set before any GL call can follow a loss: from here on `draw` answers false and the CSS light shows.
    let lost = false
    let last: LightState | null = null
    const size = (): void => {
      const width = Math.max(2, Math.round(element.clientWidth * SCALE))
      const height = Math.max(2, Math.round(element.clientHeight * SCALE))
      if (element.width !== width || element.height !== height) {
        element.width = width
        element.height = height
      }
      gl.viewport(0, 0, width, height)
    }
    const draw = (state: LightState): boolean => {
      if (lost) return false
      last = state
      size()
      const mix = Math.min(1, Math.max(0, state.warmth))
      const colour = COLD.map((cold, index) => cold + ((WARM[index] ?? cold) - cold) * mix)
      gl.uniform2f(uniforms['uRes'] ?? null, element.width, element.height)
      gl.uniform2f(uniforms['uSpot'] ?? null, state.x * SCALE, state.y * SCALE)
      gl.uniform3f(uniforms['uCol'] ?? null, colour[0] ?? 0, colour[1] ?? 0, colour[2] ?? 0)
      gl.uniform1f(uniforms['uAmt'] ?? null, Math.min(1, Math.max(0, state.amount)))
      gl.uniform1f(uniforms['uRays'] ?? null, Math.min(1, Math.max(0, state.rays)))
      gl.uniform1f(uniforms['uAngle'] ?? null, state.angle)
      gl.uniform1f(uniforms['uGrow'] ?? null, Math.min(1, Math.max(0, state.grow)))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return true
    }
    const lose = (): void => {
      if (lost) return
      lost = true
      onHandle(null)
      onLost()
    }
    element.addEventListener('webglcontextlost', lose)
    onHandle({ draw })
    // A resize changes the buffer, which clears it: the last light is drawn again on the next frame so ResizeObserver never loops.
    let watchRaf = 0
    const watch = new ResizeObserver(() => {
      if (watchRaf === 0) {
        watchRaf = requestAnimationFrame(() => {
          watchRaf = 0
          if (!lost && last !== null) draw(last)
        })
      }
    })
    watch.observe(element)
    return () => {
      lost = true
      cancelAnimationFrame(watchRaf)
      watch.disconnect()
      element.removeEventListener('webglcontextlost', lose)
      onHandle(null)
    }
  }, [onHandle, onLost])

  return <canvas ref={canvas} className={styles.canvas} aria-hidden="true" data-part="light-canvas" />
}
