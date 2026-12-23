import * as THREE from 'three'

// Local metres, with the two tyre centres taken from the wheel pivots.
// The open frame of the bicycle occludes much less light than the scooter.
function twoWheels(x: number, z: number, scooter: boolean) {
  const offset = z - (scooter ? (z > 0 ? .645 : -.694) : (z > 0 ? .545 : -.545))
  const tyre = (x / (scooter ? .064 : .034)) ** 2 + (offset / (scooter ? .082 : .058)) ** 2
  const support = .81 * Math.exp(-tyre) + .16 * Math.exp(-tyre * .19)
  const body = (scooter ? .53 : .21) *
    Math.exp(-((x / (scooter ? .245 : .161)) ** 2 + ((z - .052) / .58) ** 2))
  return 1 - (1 - support) * (1 - body)
}

/** Soft underbody occlusion independent of the directional shadow map.
 * One fleet atlas and one instanced draw serve cars, bicycles and scooters.
 * The player's single uninstanced shadow only allocates the car tile. */
export function roadShadow(capacity = 0) {
  const w = 96, h = 192, stride = w * (capacity ? 3 : 1)
  const pixels = new Uint8Array(4*stride*h)
  for (let i = 0; i < w*h; i++) {
    const x = Math.abs(((i%w)+.5)*2/w - 1)
    const localZ = 1 - (Math.floor(i/w)+.5)*2/h
    const z = Math.abs(localZ)
    const q = Math.hypot(Math.max(0, x-.37)*1.72, Math.max(0, z-.592)*2.58)
    const body = .65*(1-THREE.MathUtils.smoothstep(q,.06,1))
    // Keep the diffuse penumbra separate from the four much narrower
    // contact patches, which are centred at the Yugo's actual wheelbase.
    const tyre = ((x-.55)*8.7)**2+((z-.50)*13.3)**2
    const support = .82*Math.exp(-tyre)+.15*Math.exp(-tyre*.22)
    const alpha = 1-(1-body)*(1-support)
    const offset = (Math.floor(i / w) * stride + i % w) * 4
    pixels.set([12,10,15,Math.round(alpha*255)], offset)
    if(capacity) {
      pixels.set([12,10,15,Math.round(twoWheels(x*.642*.75,localZ*1.78*.615,false)*255)],offset+w*4)
      pixels.set([12,10,15,Math.round(twoWheels(x*.775*.75,localZ*1.94*.615,true)*255)],offset+w*8)
    }
  }
  const map = new THREE.DataTexture(pixels,stride,h)
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const geometry = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const material = new THREE.MeshBasicMaterial({
    map, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
  })
  const tile = new THREE.InstancedBufferAttribute(new Float32Array(capacity),1)
    .setUsage(THREE.DynamicDrawUsage)
  if(capacity) {
    geometry.setAttribute('contactTile',tile)
    material.onBeforeCompile = program => {
      program.vertexShader = 'attribute float contactTile;\n' +
        program.vertexShader.replace('#include <uv_vertex>',`
          #include <uv_vertex>
          vMapUv.x = (vMapUv.x + contactTile) / 3.;
        `)
    }
  }
  return {geometry, material, tile}
}
