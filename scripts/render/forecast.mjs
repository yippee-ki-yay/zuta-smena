// Playwright dev captures can advance to a sample of the normal forecast.
// No game commands, preference overrides or release hooks are needed.
export function forecast(wet){
  const w=game.weather
  for(let i=0;i<540;i++){
    if(wet?w.wet>.86&&w.rain>.64:w.wet===0&&w.clouds===0)return
    w.advance(1)
  }
  throw Error('Weather did not reach the requested sample')
}
