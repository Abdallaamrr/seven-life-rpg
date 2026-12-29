import React, { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { forge } from './geometry'
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, X } from 'lucide-react'
export default function Explore({
  world,
  stage,
  reduced,
  low,
  close,
  interact,
}) {
  const host = useRef<HTMLDivElement>(null),
    keys = useRef(new Set<string>()),
    skip = useRef(false),
    useStation = useRef(() => {}),
    [near, N] = useState(false),
    [cinema, C] = useState(true),
    [failed, F] = useState(false)
  useEffect(() => {
    let el = host.current!,
      renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: !low })
    } catch {
      F(true)
      return
    }
    el.appendChild(renderer.domElement)
    renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 1.65))
    let scene = new T.Scene(),
      cam = new T.PerspectiveCamera(49, 1, 0.1, 90),
      color = world.color
    let { box, round, add, mesh } = forge()
    for (let x = -6; x < 7; x++)
      for (let z = -5; z < 6; z++)
        box((x + z) % 2 ? '#534663' : '#655377', x, -0.12, z, 0.986, 0.2, 0.986)
    for (let x of [-6.3, 6.3]) {
      box('#38304e', x, 1.4, 0, 0.4, 3, 11)
      for (let z of [-4, -1, 2, 5]) {
        round('#ceb499', x * 0.94, 2, z, 0.29, 0.4, 4, 8)
        round('#edc18d', x * 0.94, 3.92, z, 0.55, 0.57, 0.38)
      }
      for (let z of [-3, 0, 3]) {
        box('#473040', x * 0.85, 1.4, z, 1, 2.8, 2.45)
        for (let i = 0; i < 4; i++) {
          box('#be8b6b', x * 0.83, 0.32 + i * 0.62, z, 1.3, 0.1, 2.56)
          for (let k = 0; k < 9; k++)
            box(
              [color, '#783e39', '#dfae69', '#59759d'][(i + k) % 4],
              x * 0.785,
              0.6 + i * 0.62,
              z - 1 + k * 0.24,
              0.35,
              0.44,
              0.2,
            )
        }
      }
    }
    box('#322844', 0, 2.6, -5.45, 13, 5.4, 0.4)
    for (let x of [-5, -3, 3, 5]) {
      box(color, x, 2.95, -5.18, 1.42, 3.28, 0.15)
      box('#c89458', x, 3, -5, 0.11, 3.4, 0.16)
      box('#c89458', x, 3, -5, 1.54, 0.1, 0.16)
    }
    for (let x of [-1.82, 1.82]) box('#efc891', x, 0.01, 1, 0.07, 0.05, 9)
    box('#844568', 0, 0.01, 1, 3.54, 0.05, 9)
    for (let i = 0; i < 3; i++)
      round(
        i === 1 ? '#d8af72' : '#594369',
        0,
        0.17 + i * 0.27,
        -2,
        1.53 - i * 0.19,
        1.66 - i * 0.19,
        0.3,
      )
    for (let i = 0; i < stage; i++) {
      let x = (i % 2 ? 1 : -1) * (2.7 + 0.75 * Math.floor(i / 2))
      round('#c0a579', x, 0.71, -3, 0.18, 0.36, 1.47)
      add(new T.OctahedronGeometry(0.41), color, x, 1.88, -3)
    }
    scene.add(mesh())
    const gem = new T.Mesh(
      new T.OctahedronGeometry(0.76),
      new T.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.55,
        flatShading: true,
      }),
    )
    gem.scale.y = 1.45
    gem.position.set(0, 2.15, -2)
    scene.add(gem)
    const lamp = new T.PointLight(color, 26, 9)
    lamp.position.set(0, 2.7, -1)
    scene.add(lamp, new T.HemisphereLight(0xffedfe, 0x6d5981, 1.7))
    let key = new T.DirectionalLight('#ffe3bf', 2.3)
    key.position.set(-4, 9, 6)
    scene.add(key)
    let avatar = new T.Group()
    scene.add(avatar)
    avatar.position.z = 3.6
    function body(geo, x, y, z, c) {
      let o = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c }))
      o.position.set(x, y, z)
      avatar.add(o)
      return o
    }
    body(new T.CapsuleGeometry(0.28, 0.42, 5, 10), 0, 1.07, 0, '#31203f')
    body(new T.SphereGeometry(0.278, 16, 12), 0, 1.76, 0, '#bd8564')
    body(
      new T.SphereGeometry(0.3, 14, 9, 0, Math.PI * 2, 0, 1.32),
      0,
      1.8,
      0,
      '#281e28',
    )
    body(new T.CylinderGeometry(0.35, 0.31, 0.15, 10), 0, 1.46, 0, color)
    body(
      new T.CylinderGeometry(0.29, 0.44, 0.8, 9, 1, true, 0, Math.PI),
      0,
      1.03,
      0.075,
      '#703e8d',
    ).rotation.y = -Math.PI / 2
    let limbs = []
    for (let side of [-1, 1])
      for (let arm of [false, true]) {
        let limb = body(
          new T.CapsuleGeometry(arm ? 0.109 : 0.132, 0.49, 5, 8).translate(
            0,
            -0.33,
            0,
          ),
          side * (arm ? 0.343 : 0.155),
          arm ? 1.36 : 0.78,
          0,
          arm ? '#523063' : '#251c33',
        )
        limbs.push(limb)
      }
    let shadow = body(new T.CircleGeometry(0.55, 24), 0, 0.05, 0, '#35223a')
    shadow.rotation.x = -Math.PI / 2
    let resize = new ResizeObserver(() => {
      cam.aspect = el.clientWidth / el.clientHeight
      cam.updateProjectionMatrix()
      renderer.setSize(el.clientWidth, el.clientHeight, false)
    })
    resize.observe(el)
    let frame,
      start = performance.now(),
      last = start,
      walking = 0,
      nearby = false,
      intro = true
    useStation.current = () => {
      if (nearby) interact()
    }
    function down(e) {
      let k = e.key.toLowerCase()
      if (k === 'escape') close()
      if (k === 'e' && nearby) interact()
      if (k.startsWith('arrow')) e.preventDefault()
      keys.current.add(k)
    }
    function up(e) {
      keys.current.delete(e.key.toLowerCase())
    }
    function clear() {
      keys.current.clear()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    function loop(t) {
      frame = requestAnimationFrame(loop)
      if (document.hidden || t - last < (low ? 32 : 15)) return
      let dt = Math.min(0.08, (t - last) / 1000)
      last = t
      let held = (a, b) => Number(keys.current.has(a) || keys.current.has(b)),
        x = held('d', 'arrowright') - held('a', 'arrowleft'),
        z = held('s', 'arrowdown') - held('w', 'arrowup')
      let p = avatar.position
      if (x || z) {
        skip.current = true
        let step = (dt * 3.4) / Math.hypot(x, z)
        let nx = T.MathUtils.clamp(p.x + x * step, -4.35, 4.35),
          nz = T.MathUtils.clamp(p.z + z * step, -2.35, 4.63)
        if (Math.hypot(nx, nz + 2) > 1.96) p.set(nx, 0, nz)
        avatar.rotation.y = Math.atan2(-x, -z)
        walking += dt * 10
      } else walking = 0
      let reach = Math.hypot(p.x, p.z + 2) < 3.25
      if (reach !== nearby) {
        N(reach)
        nearby = reach
      }
      limbs.forEach(
        (o, i) =>
          (o.rotation.x =
            Math.sin(walking) * 0.54 * (i === 0 || i === 3 ? 1 : -1)),
      )
      if (!reduced) {
        gem.rotation.y = t * 0.001
        gem.position.y = 2.22 + Math.sin(t * 0.002) * 0.11
      }
      let f =
        reduced ||
        skip.current ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 1
          : Math.min(1, (t - start) / 4200)
      if (f === 1 && intro) {
        C(false)
        intro = false
      }
      let ease = (1 - f) ** 3
      cam.position.set(
        p.x * 0.75 + ease * 6,
        5.15 + ease * 4,
        p.z + 6.15 - ease * 6,
      )
      cam.lookAt(p.x * 0.78, 1.05, p.z - 1.4)
      renderer.render(scene, cam)
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      scene.traverse((v: any) => {
        v.geometry?.dispose()
        v.material?.dispose()
      })
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])
  return (
    <div
      className="interior"
      role="dialog"
      aria-label={world.title}
      aria-modal="true"
    >
      <div ref={host} className="room" />
      <div className="roomTitle">
        <span className="eyebrow">Sanctuary · {world.title}</span>
        <h2>
          {failed
            ? '3D unavailable'
            : near
              ? 'Mission crystal'
              : 'Approach the crystal'}
        </h2>
        <p>WASD or arrows · E to interact · Esc to leave</p>
      </div>
      <button autoFocus className="exit" onClick={close}>
        <X /> Leave
      </button>
      {cinema && !failed && (
        <button className="skip" onClick={() => (skip.current = true)}>
          Skip intro
        </button>
      )}
      {(near || failed) && (
        <button className="primary skip" onClick={interact}>
          Open mission
        </button>
      )}
      <div className="dpad">
        {[ArrowUp, ArrowLeft, ArrowDown, ArrowRight].map((I, i) => {
          let k = ['w', 'a', 's', 'd'][i]
          return (
            <button
              key={k}
              aria-label={'Move ' + k}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                keys.current.add(k)
              }}
              onLostPointerCapture={() => keys.current.delete(k)}
            >
              <I />
            </button>
          )
        })}
      </div>
    </div>
  )
}
