// Outer edge of the stands from OSM way 31794356, turned so that the pitch
// lies along x. The entrance, two ticket rooms and the podiums at either bend
// are modelled separately, so the line continues behind them. Outward is +z
// while walking towards +x along the main stand.
export const rim=[
  [-43.21,75.61],[43.08,75.6],[53.29,74.83],[64.37,72.31],[74.6,68.4],[84.8,62.47],[93.7,55.39],[101.45,47.06],
  [107.86,37.67],[112.08,28.96],[114.8,20.8],[116.7,12.6],[117.8,4.3],[117.9,-4.1],[117.2,-11.6],[115.6,-19.1],
  [113.3,-26.2],[110.53,-33.22],[108.07,-38.36],[101.7,-47.74],[94,-56.07],[85.14,-63.16],[75.32,-68.84],
  [64.77,-72.98],[53.71,-75.51],[43.49,-76.28],[-42.79,-76.27],[-53.01,-75.5],[-64.08,-72.98],[-74.67,-68.82],
  [-84.52,-63.14],[-93.41,-56.05],[-101.16,-47.73],[-107.57,-38.33],[-111.9,-29],[-115.3,-21.4],[-118.1,-13.2],
  [-119.8,-4.6],[-119.9,4.3],[-118.8,12.7],[-116.6,20.9],[-112.6,29.4],[-107.78,37.69],[-101.41,47.07],
  [-92.85,56.09],[-82.5,64.48],[-74.2,68.9],[-64.48,72.32],[-53.42,74.84]
]

// Move a vertex towards the pitch along the average of its two wall normals.
export function inset(loop,i,depth){
  const n=loop.length,p=loop[(i+n-1)%n],q=loop[i],r=loop[(i+1)%n]
  const a=Math.hypot(q[0]-p[0],q[1]-p[1]),b=Math.hypot(r[0]-q[0],r[1]-q[1])
  const x=(q[1]-p[1])/a+(r[1]-q[1])/b,z=(p[0]-q[0])/a+(q[0]-r[0])/b,l=Math.hypot(x,z)
  return [q[0]+x/l*depth,q[1]+z/l*depth]
}
