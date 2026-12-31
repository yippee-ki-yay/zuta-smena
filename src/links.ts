/** Where drivers report bugs, share records and hear about updates. */
export const discord='https://discord.gg/aRP5d2KUG'
/** The line that leads there, for the start screen and the menu. */
export const discordLink=(name:string,art:string)=>`<a class="${name}" data-talk href="${discord}" target="_blank" rel="noopener">${art}<span><b>Join the Discord</b> · bugs, ideas and records</span></a>`
// Patch runs the game in a frame that may not open a tab, and a blocked link
// does nothing at all. There the invite goes to the clipboard, and the line says so.
if(typeof document!=='undefined')document.addEventListener('click',ev=>{
  const link=ev.target instanceof Element?ev.target.closest('a[data-talk]'):null
  if(!link||ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return
  ev.preventDefault()
  const tab=window.open(discord,'_blank')
  if(tab){tab.opener=null;return}
  const say=(html:string)=>{link.querySelector('span')!.innerHTML=html}
  const address=discord.replace('https://','')
  const typed=()=>say(`<b>${address}</b> · open it in a new tab`)
  if(navigator.clipboard)navigator.clipboard.writeText(discord).then(()=>say('<b>Invite copied</b> · paste it in a new tab'),typed)
  else typed()
})
