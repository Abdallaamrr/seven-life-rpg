import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export function forge() {
  const pieces: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, c, x, y, z, angle = 0) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    g.rotateY(angle)
    g.translate(x, y, z)
    let count = g.attributes.position.count
    let color = new T.Color(c),
      rgb = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) color.toArray(rgb, i * 3)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    pieces.push(g)
  }
  function box(c, x, y, z, w, h, d, a = 0) {
    add(new T.BoxGeometry(w, h, d), c, x, y, z, a)
  }
  function round(c, x, y, z, top, bottom, h, s = 12) {
    add(new T.CylinderGeometry(top, bottom, h, s), c, x, y, z)
  }
  function mesh() {
    let merged = mergeGeometries(pieces)
    pieces.forEach((g) => g.dispose())
    return new T.Mesh(
      merged,
      new T.MeshStandardMaterial({
        flatShading: true,
        vertexColors: true,
        roughness: 0.82,
      }),
    )
  }
  return { add, box, round, mesh }
}
export function terrain(model, tint, stage) {
  let { add, box, round, mesh } = forge(),
    stone = '#504666',
    gold = '#e7b36e',
    roof = [
      '#4957a2',
      '#3986b3',
      '#238e7b',
      '#765276',
      '#592d39',
      '#a2355b',
      '#9a4725',
      '#8c5bcc',
    ][model],
    wall = '#dcc6ae'
  round('#362c4b', 0, -1.65, 0, 4.8, 0.65, 3.1, 9)
  round(stone, 0, -0.26, 0, 5, 4.5, 0.86, 10)
  round(roof, 0, 0.14, 0, 4.82, 4.9, 0.23, 10)
  for (let i = 0; i < 13; i++) {
    let a = i * 2.4,
      x = Math.sin(a) * 4,
      z = Math.cos(a) * 4
    round(
      i % 2 ? '#4f4466' : '#3f344e',
      x,
      -1,
      z,
      0.86,
      0.15,
      2 + (i % 3) * 0.48,
      5,
    )
    if (z < 3.2) {
      round('#5d3834', x, 0.68, z, 0.11, 0.14, 0.92, 6)
      for (let k = 0; k < 2; k++)
        round(
          model === 5 ? '#ea8cbb' : i % 2 ? '#267058' : '#389277',
          x,
          1 + k * 0.48,
          z,
          0,
          0.66 - k * 0.12,
          1.42,
          7,
        )
    }
  }
  for (let i = 0; i < 5; i++)
    box('#d9bd91', 0, 0.29, 1.4 + i * 0.66, 1.35, 0.12, 0.58)
  function tower(x, z, h, r = 0.74) {
    round(wall, x, 0.25 + h / 2, z, r, r * 1.1, h, 8)
    round(gold, x, h + 0.25, z, r * 1.2, r * 1.25, 0.2, 8)
    round(roof, x, h + 1.15, z, 0, 1.48 * r, 1.65, 8)
    round(gold, x, h + 2.02, z, 0.04, 0.09, 0.6, 6)
    box('#593c67', x, h * 0.7, z + r, 0.29, 0.68, 0.18)
  }
  if (model == 0) {
    box(wall, 0, 1.35, 0, 4.2, 2.2, 2.3)
    tower(0, -0.8, 4.25, 1.05)
    for (let x of [-1.92, 1.92])
      for (let z of [-1, 0.92]) tower(x, z, z < 0 ? 3.2 : 2.45)
  }
  if (model == 1 || model == 7) {
    for (let i = 0; i < 3; i++)
      round(
        i === 1 ? gold : wall,
        0,
        0.35 + i * 0.26,
        0,
        2.75 - i * 0.38,
        2.89 - i * 0.38,
        0.27,
      )
    for (let x of [-2.48, 2.48]) {
      round(stone, x, 1.85, 0, 0.27, 0.44, 3.3, 6)
      round(gold, x, 3.82, 0, 0, 0.48, 0.96, 6)
    }
    if (model == 1) {
      add(new T.TorusGeometry(1.95, 0.35, 7, 28), gold, 0, 2.9, 0)
      add(new T.TorusGeometry(1.63, 0.18, 7, 28), tint, 0, 2.9, 0)
    } else {
      add(new T.OctahedronGeometry(1).scale(1.44, 2.45, 1.44), tint, 0, 3.72, 0)
      add(new T.TorusGeometry(2, 0.08, 6, 32).rotateX(1.24), gold, 0, 3.86, 0)
    }
  }
  if (model == 2) {
    for (let x of [-2, 0, 2]) {
      let h = x ? 1.4 : 2.55
      round(wall, x, h / 2 + 0.24, 0, 1.3, 1.4, h)
      add(new T.SphereGeometry(x ? 1.3 : 1.68, 12, 8), tint, x, h + 0.3, 0)
      round(roof, x, h + 0.32, 0, 1.56, 1.6, 0.3)
    }
  }
  if (model == 3) {
    for (let i = 0; i < 7; i++) {
      let x = ((i % 3) - 1) * 1.52,
        z = Math.floor(i / 3) * 1.4 - 1,
        h = [3, 6, 4, 2, 3.6, 2.5, 1.5][i]
      box(i % 2 ? gold : wall, x, h / 2 + 0.2, z, 1.29, h, 1.14)
      for (let j = 1; j < h; j += 0.74)
        box(roof, x, j, z + 0.58, 1.1, 0.39, 0.06)
      round(gold, x, h + 0.64, z, 0.05, 0.32, 1.12, 4)
    }
  }
  if (model == 4 || model == 6) {
    box('#a35b42', 0, 1.45, 0, 4.6, 2.35, 2.88)
    for (let x of [-1.6, 0, 1.6]) {
      round(stone, x, 3, -0.7, 0.47, 0.76, 2.9 + x * 0.6, 8)
      round(gold, x, 4.42 + x * 0.3, -0.7, 0.58, 0.58, 0.27, 8)
      box(model == 4 ? '#ff6628' : gold, x, 1.25, 1.5, 0.86, 1.44, 0.2)
    }
    add(new T.TorusGeometry(1.17, 0.24, 6, 12), gold, 0, 2, 1.55)
  }
  if (model == 5) {
    for (let i = 0; i < 3; i++) {
      box('#b94745', 0, 1 + i * 1.19, 0, 3.8 - i, 1.44, 3 - i * 0.6)
      round(roof, 0, 1.82 + i * 1.19, 0, 0.92, 3.38 - i * 0.62, 1.07, 4)
    }
    round(gold, 0, 5, 0, 0, 0.2, 1.72)
  }
  for (let i = 0; i < stage; i++) {
    let x = (i % 2 ? 1 : -1) * (1.5 + Math.floor(i / 2) * 0.71)
    box(gold, x, 0.8, 2.38, 0.19, 1.2, 0.19)
    add(new T.OctahedronGeometry(0.38), tint, x, 1.68, 2.38)
  }
  if (stage >= 3) {
    for (let x of [-1.1, 1.1]) round(gold, x, 1.24, 3.32, 0.15, 0.22, 2)
    box(gold, 0, 2.25, 3.32, 2.66, 0.32, 0.4)
  }
  return mesh()
}
