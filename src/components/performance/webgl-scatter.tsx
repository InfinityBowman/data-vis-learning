import { useEffect, useRef } from 'react'
import type { ZoomTransform } from 'd3'

type Props = {
  px: Float32Array
  py: Float32Array
  n: number
  transform: ZoomTransform
  width: number
  height: number
  onElement: (el: HTMLCanvasElement | null) => void
}

type GLState = {
  gl: WebGLRenderingContext
  program: WebGLProgram
  buffer: WebGLBuffer
  loc: {
    a_pos: number
    u_pan: WebGLUniformLocation
    u_scale: WebGLUniformLocation
    u_resolution: WebGLUniformLocation
    u_pointSize: WebGLUniformLocation
  }
}

const VS = `
  attribute vec2 a_pos;
  uniform vec2 u_pan;
  uniform float u_scale;
  uniform vec2 u_resolution;
  uniform float u_pointSize;
  void main() {
    vec2 pixel = a_pos * u_scale + u_pan;
    vec2 clip = (pixel / u_resolution) * 2.0 - 1.0;
    clip.y = -clip.y;
    gl_Position = vec4(clip, 0.0, 1.0);
    gl_PointSize = u_pointSize;
  }
`

const FS = `
  precision mediump float;
  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    if (dot(d, d) > 0.25) discard;
    gl_FragColor = vec4(0.388, 0.400, 0.945, 0.55);
  }
`

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)
  if (!s) throw new Error('createShader failed')
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s) ?? 'shader compile failed'
    gl.deleteShader(s)
    throw new Error(log)
  }
  return s
}

function link(gl: WebGLRenderingContext, vs: WebGLShader, fs: WebGLShader) {
  const p = gl.createProgram()
  if (!p) throw new Error('createProgram failed')
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(p) ?? 'program link failed'
    gl.deleteProgram(p)
    throw new Error(log)
  }
  return p
}

// One draw call per frame. Points live in a GPU buffer; pan/zoom is a
// uniform update. The GPU does the per-vertex transform in parallel.
// This is why 500k dots stays smooth.
export function WebGLScatter({
  px,
  py,
  n,
  transform,
  width,
  height,
  onElement,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<GLState | null>(null)

  useEffect(() => {
    onElement(canvasRef.current)
    return () => onElement(null)
  }, [onElement])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`

    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false })
    if (!gl) return

    const vs = compile(gl, gl.VERTEX_SHADER, VS)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FS)
    const program = link(gl, vs, fs)
    gl.deleteShader(vs)
    gl.deleteShader(fs)

    const buffer = gl.createBuffer()
    if (!buffer) return

    gl.useProgram(program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    const loc = {
      a_pos: gl.getAttribLocation(program, 'a_pos'),
      u_pan: gl.getUniformLocation(program, 'u_pan')!,
      u_scale: gl.getUniformLocation(program, 'u_scale')!,
      u_resolution: gl.getUniformLocation(program, 'u_resolution')!,
      u_pointSize: gl.getUniformLocation(program, 'u_pointSize')!,
    }

    stateRef.current = { gl, program, buffer, loc }

    return () => {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      stateRef.current = null
    }
  }, [width, height])

  useEffect(() => {
    const state = stateRef.current
    if (!state) return
    const { gl, buffer } = state
    const data = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      data[i * 2] = px[i]
      data[i * 2 + 1] = py[i]
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  }, [px, py, n])

  useEffect(() => {
    const state = stateRef.current
    if (!state) return
    const { gl, buffer, loc } = state
    const dpr = window.devicePixelRatio || 1

    gl.viewport(0, 0, width * dpr, height * dpr)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.uniform2f(loc.u_pan, transform.x, transform.y)
    gl.uniform1f(loc.u_scale, transform.k)
    gl.uniform2f(loc.u_resolution, width, height)
    gl.uniform1f(loc.u_pointSize, 3 * dpr * transform.k)

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(loc.a_pos)
    gl.vertexAttribPointer(loc.a_pos, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.POINTS, 0, n)
  }, [transform, n, width, height])

  return (
    <canvas
      ref={canvasRef}
      className="block cursor-grab touch-none select-none active:cursor-grabbing"
      aria-label={`WebGL scatter, ${n} points`}
    />
  )
}
