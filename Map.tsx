import React, { useEffect, useRef } from 'react'
import { terrain } from './geometry'
import * as T from 'three'
import {
  Plus,
  Minus,
  Scan,
  Compass,
  RotateCw,
  Landmark,
  Orbit,
  FlaskConical,
  Building2,
  Flame,
  Clapperboard,
  Settings2,
  Gem,
  Flag,
} from 'lucide-react'
import { measure, done, Row } from './engine'
export const icons = [
  Landmark,
  Orbit,
  FlaskConical,
  Building2,
  Flame,
  Clapperboard,
  Settings2,
  Gem,
]
export function art(w) {
  return w.image || '/' + [0, 1, 2, 3, 5, 6, 7, 4][w.model ?? 7] + '.webp'
}
const hub = {
  title: 'The Nexus',
  id: 'hub',
  kind: 'Home',
  x: 49,
  y: 48,
  color: '#edd0ff',
  model: 7,
}
export default function MapScene({ worlds, rows, onOpen, p, editing }) {
  const root = useRef<HTMLDivElement>(null),
    control = useRef<any>({})
  let islands: Row[] = [...worlds, hub]
  useEffect(() => {
    const el = root.current!,
      svg = el.querySelector('svg.routes')!,
      nodes = Array.from(el.querySelectorAll<HTMLElement>('.island')),
      canvas = el.querySelector('canvas')!
    const flat = p.view === '2D',
      reduced =
        p.reduce || matchMedia('(prefers-reduced-motion:reduce)').matches
    let renderer: T.WebGLRenderer
    if (!flat)
      try {
        renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
        renderer.setPixelRatio(p.low ? 1 : Math.min(devicePixelRatio, 1.75))
        if (p.view === 'Models') el.classList.add('modeled')
      } catch {}
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 6000)
    const geometry = new T.OctahedronGeometry(1),
      ring = new T.TorusGeometry(1, 0.006, 5, 96),
      materials: T.Material[] = []
    let objects = islands.map((w, i) => {
      let group = new T.Group(),
        mat = new T.MeshStandardMaterial({
          color: w.color,
          emissive: w.color,
          emissiveIntensity: 0.35,
          metalness: 0.4,
          roughness: 0.3,
        })
      materials.push(mat)
      for (let k = 0; k < Math.max(1, measure(w, rows).stage + 1); k++) {
        let gem = new T.Mesh(geometry, mat)
        gem.position.set(
          Math.cos(k * 2 + 1) * 0.48,
          0.01,
          Math.sin(k * 2 + 1) * 0.5,
        )
        gem.scale.set(0.019, 0.045, 0.019)
        group.add(gem)
      }
      let line = new T.MeshBasicMaterial({
        color: w.color,
        transparent: true,
        opacity: 0.34,
      })
      materials.push(line)
      let orbit = new T.Mesh(ring, line)
      orbit.rotation.x = Math.PI / 2
      orbit.scale.setScalar(0.49)
      group.add(orbit)
      if (renderer && p.view === 'Models') {
        let land = terrain(+w.model, w.color, measure(w, rows).stage)
        land.scale.setScalar(0.098)
        land.position.y = -0.08
        group.add(land)
      }
      scene.add(group)
      return group
    })
    let light = new T.DirectionalLight(0xffffff, 3)
    light.position.set(2, 4, 3)
    scene.add(light, new T.AmbientLight(0xffdfff, 1))
    let width,
      height,
      size,
      angle = 0,
      tilt = 0.72,
      zoom = 1,
      goal = 1,
      rotation = 0,
      focus = -1,
      frame,
      timer,
      dirty = true,
      last = -1
    function resize() {
      width = el.clientWidth
      height = el.clientHeight
      size = Math.min(width * 0.176, height * 0.3)
      renderer?.setSize(width, height, false)
      dirty = true
    }
    let obs = new ResizeObserver(resize)
    obs.observe(el)
    resize()
    const pointers = new Map<number, number[]>()
    const gap = () => {
      let [a, b] = Array.from(pointers.values())
      return Math.hypot(a[0] - b[0], a[1] - b[1])
    }
    let moved = 0
    function down(e) {
      if (e.target.closest('.camera')) return
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      moved = 0
    }
    function move(e) {
      let a = pointers.get(e.pointerId)
      if (!a) return
      let dx = e.clientX - a[0],
        dy = e.clientY - a[1],
        d = pointers.size === 2 ? gap() : 0
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      moved += Math.abs(dx) + Math.abs(dy)
      if (d) scale(gap() / d)
      else if (!flat) {
        rotation -= dx * 0.005
        tilt = T.MathUtils.clamp(tilt + dy * 0.002, 0.42, 1.2)
      }
      dirty = true
    }
    function up(e) {
      pointers.delete(e.pointerId)
    }
    function scale(v) {
      goal = T.MathUtils.clamp(goal * v, 0.6, 2.4)
      dirty = true
    }
    function wheel(e) {
      e.preventDefault()
      scale(Math.exp(-e.deltaY * 0.001))
    }
    function reset() {
      rotation = 0
      tilt = 0.72
      goal = 1
      focus = -1
      dirty = true
    }
    function key(e) {
      if (e.target.closest('input,textarea,select,dialog')) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        rotation += e.key === 'ArrowLeft' ? -0.2 : 0.2
      if (e.key === 'Home') reset()
      if (e.key === '+') scale(1.15)
      if (e.key === '-') scale(0.87)
      dirty = true
    }
    control.current = {
      reset,
      scale,
      turn: () => {
        rotation += Math.PI / 4
        dirty = true
      },
      select: (i, keyboard) => {
        if (moved > 6 && !keyboard) return
        focus = i
        goal = 1.45
        dirty = true
        clearTimeout(timer)
        timer = setTimeout(
          () => {
            onOpen(islands[i])
            reset()
          },
          reduced || flat ? 0 : 570,
        )
      },
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('wheel', wheel)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    let center = new T.Vector3()
    function draw(t) {
      frame = requestAnimationFrame(draw)
      if (
        !dirty &&
        (flat || reduced || !renderer || t - last < (p.low ? 100 : 40))
      )
        return
      last = t
      let smooth = reduced ? 1 : 0.15
      angle += (rotation - angle) * smooth
      zoom += (goal - zoom) * smooth
      let mobile = width < 620
      let positions = islands.map((w, i) => {
        let x = +w.x,
          y = +w.y
        if (mobile && i < 7) {
          x = [22, 74, 82, 76, 26, 18, 50][i]
          y = [12, 12, 36, 63, 63, 36, 84][i]
        }
        return new T.Vector3(
          ((x - 50) * width) / 100,
          0,
          ((y - 50) * height) / 100 / Math.sin(0.72),
        )
      })
      if (worlds.length !== 7 && !editing) {
        let count = worlds.length,
          cols = Math.ceil(Math.sqrt(((count + 1) * width) / height)),
          lines = Math.ceil((count + 1) / cols)
        size = Math.min(size, (0.78 * width) / cols, (0.67 * height) / lines)
        positions.forEach((v, i) => {
          let j =
            i === count
              ? Math.floor(count / 2)
              : i >= Math.floor(count / 2)
                ? i + 1
                : i
          v.set(
            (((j % cols) + 0.5) / cols - 0.5) * width,
            0,
            (((Math.floor(j / cols) + 0.5) / lines - 0.5) * height) /
              Math.sin(0.72),
          )
        })
      }
      let target = positions[focus] || new T.Vector3()
      center.lerp(target, smooth)
      dirty =
        Math.abs(rotation - angle) +
          Math.abs(goal - zoom) +
          center.distanceTo(target) >
        0.001
      camera.position
        .set(
          Math.sin(angle) * Math.cos(tilt),
          Math.sin(tilt),
          Math.cos(angle) * Math.cos(tilt),
        )
        .multiplyScalar(2200)
        .add(center)
      camera.lookAt(center)
      camera.left = -width / 2
      camera.right = width / 2
      camera.top = height / 2
      camera.bottom = -height / 2
      camera.zoom = zoom
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      let points = positions.map((v, i) => {
        let q = v.clone().project(camera),
          x = ((q.x + 1) * width) / 2,
          y = ((1 - q.y) * height) / 2
        let s =
          (mobile && worlds.length === 7
            ? Math.min(width * 0.28, height * 0.19)
            : size) *
          (i === worlds.length ? 1.15 : 1) *
          zoom
        if (mobile && i === worlds.length) y -= height * 0.015
        let n = nodes[i]
        n.style.width = s + 'px'
        n.style.transform =
          'translate3d(' + (x - s / 2) + 'px,' + (y - s * 0.52) + 'px,0)'
        n.style.zIndex = String(Math.round(y + 2000))
        let o = objects[i]
        o.position.copy(v)
        o.scale.setScalar(s)
        o.rotation.y = p.view === 'Models' ? -0.32 : t * 0.00028 + i
        o.position.y = reduced ? 0 : Math.sin(t * 0.001 + i) * s * 0.014
        return [x, y]
      })
      let [x, y] = points.at(-1)!
      points.slice(0, -1).forEach(([a, b], i) => {
        let path = svg.children[i]
        path?.setAttribute(
          'd',
          'M' +
            x +
            ' ' +
            y +
            ' Q' +
            ((x + a) / 2 + (b - y) * 0.11) +
            ' ' +
            ((y + b) / 2 - (a - x) * 0.11) +
            ' ' +
            a +
            ' ' +
            b,
        )
      })
      renderer?.render(scene, camera)
    }
    draw(0)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      obs.disconnect()
      geometry.dispose()
      ring.dispose()
      materials.forEach((m) => m.dispose())
      el.classList.remove('modeled')
      scene.traverse((o: any) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
      renderer?.dispose()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [worlds.map((w) => w.id).join(), p.view, p.reduce, editing, rows])
  return (
    <div ref={root} className="scene">
      <svg className="routes">
        {worlds.map((w) => (
          <path id={'line' + w.id} key={w.id} stroke={w.color} />
        ))}
        {worlds.map((w) => (
          <use key={w.id} href={'#line' + w.id} stroke={w.color} />
        ))}
      </svg>
      <canvas />
      {islands.map((w, i) => {
        let I = icons[w.model] || Gem,
          m = measure(w, rows),
          count = rows.filter(
            (r) => r.world === w.id && r.quest && !done(r),
          ).length
        return (
          <button
            className={'island ' + (w === hub ? 'hub' : '')}
            style={{ '--world': w.color } as any}
            key={w.id}
            onClick={(e) => control.current.select(i, !e.detail)}
            title={
              w.title +
              ' • ' +
              (w === hub
                ? 'Headquarters'
                : m.name + ' • ' + count + ' open quests')
            }
          >
            <div className="float" style={{ animationDelay: -i * 0.83 + 's' }}>
              <img
                draggable="false"
                alt=""
                src={art(w)}
                style={{
                  filter:
                    'brightness(' + (1 + Math.max(m.stage, 0) * 0.045) + ')',
                }}
              />
            </div>
            <span className="plate">
              <I size={16} />
              {w.title}
              {w !== hub && m.percent !== null && <small>{m.label}</small>}
            </span>
          </button>
        )
      })}
      <div className="camera">
        {!flatView(p) && (
          <button title="Rotate" onClick={() => control.current.turn()}>
            <RotateCw />
          </button>
        )}
        <button title="Zoom out" onClick={() => control.current.scale(0.84)}>
          <Minus />
        </button>
        <button title="Zoom in" onClick={() => control.current.scale(1.2)}>
          <Plus />
        </button>
        <button title="Reset camera" onClick={() => control.current.reset()}>
          <Scan />
        </button>
      </div>
    </div>
  )
}
function flatView(p) {
  return p.view === '2D'
}
