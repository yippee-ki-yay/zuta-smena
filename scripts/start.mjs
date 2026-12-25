/** Get past the start screen and into the shift. A dev server skips the screen for scripted browsers, a build shows it. */
export async function beginShift(page){
  const start=page.locator('.start-choice.shift')
  if(await start.isVisible())await start.click()
}
