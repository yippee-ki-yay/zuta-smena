import * as T from 'three'
import { yugo, type Shape } from '../cars/shape'

const stroke = 0.415
const main = /void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/

// The polished upper edge is 3.6 mm thick. A narrow highlight on the
// bevel sits over a darker green strip of glass seen along its length.
const rim = `
  // Reflections on the inside should not compete with the mirror or
  // driver visibility, especially when facing oncoming headlights.
  if(!gl_FrontFacing)diffuseColor.a*=.29;
  float footprint=max(.00001,fwidth(driverEdge));
  if(vDriverPane.y>0.&&driverTravel>0.){
    float cover=clamp(.5+(.0036-driverEdge)/footprint,0.,min(1.,.0036/footprint));
    float shine=1.-smoothstep(.0005,.0025+footprint*.5,driverEdge);
    float exposure=.39+.61*smoothstep(.006,.04,totalDiffuse.g);
    vec3 lip=exposure*(vec3(.026,.077,.068)+vec3(.251,.291,.305)*shine);
    outgoingLight=mix(outgoingLight,.38*outgoingLight+lip,cover);
    diffuseColor.a=mix(diffuseColor.a,.87,cover);
  }
  #include <opaque_fragment>
`

// Install the exact same cut on the stock glass and its water layer.
// The rain and tint remain transparent overlays on the original mesh.
function install(mat: T.Material, travel: { value: number }, water = false) {
  const prepare = mat.onBeforeCompile,
    key = mat.customProgramCacheKey()
  mat.customProgramCacheKey = () => key + (water ? '|driver drops' : '|driver glass')
  mat.onBeforeCompile = (s, r) => {
    prepare.call(mat, s, r)
    s.uniforms.driverTravel = travel
    s.vertexShader =
      'attribute vec2 driverPane; varying vec2 vDriverPane;\n' +
      s.vertexShader.replace(main, '$&\n vDriverPane=driverPane;\n')
    s.fragmentShader =
      `
      #define DRIVER_WINDOW
      uniform float driverTravel;
      varying vec2 vDriverPane;
    ` +
      s.fragmentShader.replace(
        main,
        `$&
      ${water ? '' : 'if(!gl_FrontFacing&&vDriverPane.y==0.)discard;'}
      float driverEdge=vDriverPane.x-driverTravel;
      if(vDriverPane.y>0.&&driverTravel>0.){
        // A 12 mm roundover joins the horizontal lip to the A-pillar.
        // Evaluate here rather than at the vertices of the coarse glass.
        float run=.180-vDriverPane.y;
        float fillet=max(.012-abs(run),0.);
        driverEdge-=1.04*(max(0.,run)+fillet*fillet/.048);
        if(driverEdge<0.)discard;
      }
    `
      )
    if (!water) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', rim)
  }
  mat.needsUpdate = true
}

export class DriverWindow {
  private readonly travel = { value: 0 }
  private readonly stroke: number
  constructor(root: T.Group, shape: Shape = yugo) {
    const pane = root.getObjectByName('Glass') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
    const g = pane.geometry,
      { position: p, normal: n } = g.attributes
    const coords = new T.BufferAttribute(new Float32Array(2 * p.count), 2)
    // scripts/yugo.py batches five windows. Select the separate left door
    // island before any dents, preserving the fixed quarterlight at z=-.345.
    // The leading edge of the moving pane follows the rake of the A-pillar.
    const own = shape !== yugo, uv = g.attributes.uv
    let deep = 0
    if (own) {
      // The panes of the other cars are numbered, and measured down from the top.
      for (let i = 0; i < p.count; i++)
        if (Math.floor(uv.getX(i)) === 2) {
          coords.setXY(i, uv.getY(i), 1)
          deep = Math.max(deep, uv.getY(i))
        }
    } else for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i)
      if (n.getX(i) < -0.66 && z < 0.43) coords.setXY(i, 1.296 - p.getY(i), z + 0.345)
    }
    this.stroke = own ? Math.min(0.43, deep * 0.97) : stroke
    g.setAttribute('driverPane', coords)
    // Only this window needs a cabin-facing edge. Cull the other back
    // faces in the shader, retaining the original view through the windscreen.
    pane.material.side = T.DoubleSide
    pane.material.forceSinglePass = true
    install(pane.material, this.travel)
    const drops = pane.getObjectByName('Raindrops') as T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
    if (drops) install(drops.material, this.travel, true)
  }
  update(open: number) {
    this.travel.value = this.stroke * T.MathUtils.clamp(open, 0, 1)
  }
  dispose() {
    // Yugo and RainGlass own both materials and the shared vertex buffer.
    this.travel.value = 0
  }
}
