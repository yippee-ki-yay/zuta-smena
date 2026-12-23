import * as THREE from 'three'
import { site, type Landmark } from './runtime'

// Small loops of ballistic water droplets. One point draw per pool, present
// only in the close model. The coordinates use the baked water surface.
function fountain(site: Landmark, x: number, y: number, z: number, palace: boolean) {
  const build = site.build
  site.build = async () => {
    const model = await build() as THREE.LOD
    const group = model.levels[0].object
    if (group.getObjectByName('spray')) return model
    const xyz: number[] = [], flight: number[] = []
    function nozzle(a: number, b: number, h: number, reach: number, height: number, angle: number, n: number) {
      const t = (Math.sqrt(2 * height / 9.81) + Math.sqrt(2 * (h + height) / 9.81))
      for (let i = 0; i < n; i++) {
        xyz.push(a, h, b)
        flight.push(reach * Math.sin(angle), reach * Math.cos(angle), t, (i + .35 * Math.sin(i * 137 + angle)) / n)
      }
    }
    if (palace) {
      for (let i = 0; i < 13; i++) {
        const a = i * Math.PI * 2 / 13 + .359
        nozzle(.262 * Math.sin(a), .262 * Math.cos(a), .338, 1.76, 1.32 + .17 * Math.sin(i * 1.44), a, 72)
        nozzle(0, 0, .21, .79, 1.91 + .18 * Math.cos(i * 2.1), a + .14, 53)
      }
    } else {
      for (const d of [-1, 1]) for (let i = 0; i < 8; i++) {
        nozzle(.32 * d, 2.18 * d, 0, .128, .4 + .05 * Math.cos(i * 2.1), i * Math.PI / 4, 26)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    g.setAttribute('flow', new THREE.Float32BufferAttribute(flight, 4))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 4)
    const material = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, pixels: { value: 720 } },
      transparent: true, depthWrite: false,
      vertexShader: `
        attribute vec4 flow;
        uniform float time, pixels;
        varying float opacity;
        void main(){
          float age = fract(flow.w + time / flow.z);
          float seed = flow.w * 5712. + flow.z * 132.;
          vec3 p = position;
          p.xz += age * (flow.xy + age * .092 * vec2(sin(seed), cos(seed * .23)));
          p.y = (1. - age) * (p.y + 4.905 * flow.z * flow.z * age);
          p.y += .041 * sin(seed + age * 4.);
          vec4 v = modelViewMatrix * vec4(p, 1.);
          float size = .022 * pixels * abs(projectionMatrix[1][1]) / max(-v.z, .001);
          gl_Position = projectionMatrix * v;
          gl_PointSize = clamp(size, 1., max(1., .011 * pixels));
          opacity = .73 * min(size, 1.);
        }`,
      fragmentShader: `
        varying float opacity;
        void main(){
          float r = length(gl_PointCoord - .5);
          gl_FragColor = vec4(.76, .91, 1., opacity * (1. - smoothstep(.17, .5, r)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    const spray = new THREE.Points(g, material)
    spray.position.set(x, y, z)
    spray.name = 'spray'
    spray.onBeforeRender = renderer => {
      material.uniforms.time.value = performance.now() * .001
      material.uniforms.pixels.value = renderer.getRenderTarget()?.height ?? renderer.domElement.height
    }
    group.add(spray)
    return model
  }
  return site
}

export const royalSites = [
  site('royal-old', 'Stari dvor', 204.91, -94.15, 180, [389518634]),
  site('royal-new', 'Novi dvor', 251.34, 10.8, 188, [39679534]),
  fountain(site('royal-garden', 'Andrićev venac', 233.67, -36.74, 161, []), -13.04, -.145, 5.23, true),
  fountain(site('royal-park', 'Pionirski park', 310, -94, 168, []), 74.48, 2.052, 53.37, false),
]

