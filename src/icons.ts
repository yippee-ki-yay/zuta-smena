// Shared 24-unit stroke icons for the instruments, switchgear and navigator.
const art={
 radio:'<rect x="2" y="8" width="20" height="13" rx="2"/><path d="m4 8 14-6M6 12h5m-5 4h5"/><circle cx="16.7" cy="14.5" r="2.6"/>',
 power:'<path d="M12 2v10M7 4.7a9 9 0 1 0 10 0"/>',
 tape:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 19l2-3h10l2 3"/><circle cx="8" cy="10.5" r="2"/><circle cx="16" cy="10.5" r="2"/><path d="M8 12.5h8"/>',

 sound:'<path d="M3 9v6h4l5 4V5L7 9H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 voice:'<path d="M4 4h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 16h-8l-5 5v-5H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 4ZM7 8.5h10M7 12h6"/>',
 blur:'<circle cx="16" cy="12" r="6"/><path d="M2 7h7M1 12h6m-5 5h7"/>',
 computer:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M1.5 20h21M9.5 16v4m5-4v4"/>',
 keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9.5h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M7 14.5h10"/>',
 mute:'<path d="M3 9v6h4l5 4V5L7 9H3zm13 1 5 5m0-5-5 5"/>',
 sun:'<circle cx="12" cy="12" r="4.4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.3 4.3l2.1 2.1m11.2 11.2 2.1 2.1m0-15.4-2.1 2.1M6.4 17.6l-2.1 2.1"/>',
 sunset:'<path d="M2 17h20M5 20h14m-5-6a4 4 0 1 0-6 0M2 11h1.5m17 0H22M5 5l1.5 1.5M19 5l-1.5 1.5M12 2v3"/>',
 moon:'<path d="M21 14.4A9.4 9.4 0 0 1 9.6 3 9.5 9.5 0 1 0 21 14.4Z"/><path d="M16.5 2v5M14 4.5h5"/>',
 rain:'<path d="M6 14a4.5 4.5 0 1 1 .3-9 6.3 6.3 0 0 1 11.4 2A3.5 3.5 0 0 1 18 14M7 17l-1 3m6-4-1 5m6-4-1 3"/>',
 snow:'<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 3.5l3 3 3-3m-6 17 3-3 3 3M3 11l4-1.2L6 5.6m15 7.4-4 1.2 1 4.2M3 13l4 1.2-1 4.2M21 11l-4-1.2 1-4.2"/>',
 trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v1.5A4 4 0 0 0 7 10.5M17 5h4v1.5a4 4 0 0 1-4 4M12 15v4m-4 2h8m-6.5-2h5"/>',
 play:'<path fill="currentColor" d="M7 4v16l13-8z"/>',
 settings:'<g transform="translate(1 .55) scale(.9167)"><path d="M10 2h4l.5 2.5 1.6.7 2.2-1.4 2.8 2.8-1.3 2.2.7 1.7L23 11v3l-2.5.5-.7 1.7 1.3 2.2-2.8 2.8-2.2-1.4-1.6.7L14 23h-4l-.5-2.5-1.6-.7-2.2 1.4-2.8-2.8 1.3-2.2-.7-1.7L1 14v-3l2.5-.5.7-1.7-1.3-2.2 2.8-2.8 2.2 1.4 1.6-.7Z"/><circle cx="12" cy="12.5" r="3.6"/></g>',
 camera:'<path d="M3.4 6.9h4L9.1 4h5.8l1.7 2.9h4A1.4 1.4 0 0 1 22 8.3v10.3a1.4 1.4 0 0 1-1.4 1.4H3.4A1.4 1.4 0 0 1 2 18.6V8.3a1.4 1.4 0 0 1 1.4-1.4Z"/><circle cx="12" cy="13" r="4.1"/>',
 fullscreen:'<path d="M3 9V3h6m6 0h6v6M9 21H3v-6m18 0v6h-6"/>',
 reduce:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
 map:'<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
 locate:'<circle cx="12" cy="12" r="7"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
 pin:'<path d="M20 10c0 5.4-8 12-8 12S4 15.4 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
 search:'<circle cx="10.6" cy="10.6" r="7.25"/><path d="m16.5 16.5 5 5"/>',
 landmark:'<path d="M2 9h20L12 3zM4 19h16m-18 3h20M5 12v4m4.6-4v4m4.8-4v4m4.6-4v4"/>',
 route:'<path d="M5.5 17V9a2 2 0 0 1 2-2h11m-4-4 4 4-4 4"/><circle cx="5.5" cy="19" r="2.5"/>',
 return:'<path d="M9 6 3 12l6 6M3 12h18"/>',
 arrow:'<path d="m9 6 6 6-6 6"/>',
 car:'<path d="m4.5 10 1.9-5a1.4 1.4 0 0 1 1.3-1h8.6a1.4 1.4 0 0 1 1.3 1l1.9 5M3 11a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 11v6H3zm4 6v3H4v-3m16 0v3h-3v-3M6 13h2m8 0h2"/>',
 undo:'<path d="M3 4v6h6"/><path d="M4 10a8.4 8.4 0 1 1 .5 6"/>',
 mechanic:'<path d="M14 5a6 6 0 0 0-1 6L3.4 19a1.6 1.6 0 0 0 2.7 2.1L15 13a5.8 5.8 0 0 0 6.9-6.6l-4 4-4-4 4-4A6.4 6.4 0 0 0 14 5Z"/>',
 nitro:'<path d="m13.5 2-10 12h7l-1 8 11-12h-8l1-8Z"/>',
 shop:'<path d="M4 10v10h16V10M2.5 9.5 4.6 4h14.8l2.1 5.5a2.4 2.4 0 0 1-4.7.4 2.4 2.4 0 0 1-4.8 0 2.4 2.4 0 0 1-4.8 0 2.4 2.4 0 0 1-4.7-.4ZM9.5 20v-5.5h5V20"/>',
 fuel:'<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M6.5 6.5h5v4h-5zM14 11h2.2a1.8 1.8 0 0 1 1.8 1.8V17a1.6 1.6 0 0 0 3.2 0V8.6L18 5.4"/>',
 beam:'<path d="M11 6c7-4 11 .6 11 6s-4 10-11 6c-1-3.8-1-8.2 0-12ZM2 7h5m-5 5h5m-5 5h5"/>',
 brake:'<circle cx="12" cy="12" r="6.5"/><path d="M4 5a10 10 0 0 0 0 14M20 5a10 10 0 0 1 0 14m-8-10v4m0 2v.4"/>',
 horn:'<path d="M3 9v6h5l7 4V5L8 9zm6 6v5h-3v-5m13-7a7 7 0 0 1 0 8"/>',
 hide:'<path d="m3 3 18 18M5 6C2 9 1 12 1 12s8 12 16 6M9 5c7-3 14 7 14 7s-.5 1-2.5 3.5M9 9a4.2 4.2 0 0 0 6 6"/>',
 right:'<path d="M6 21V10q0-3 3-3h11m-5-5 5 5-5 5"/>',
 left:'<path d="M18 21V10q0-3-3-3H4m5-5L4 7l5 5"/>',
 straight:'<path d="M12 21V3M6 9l6-6 6 6"/>',
 uTurn:'<path d="M19 21V9a6.5 6.5 0 1 0-13 0v8m-4-4 4 4 4-4"/>',
 circle:'<path d="M12 22v-4a6.5 6.5 0 1 1 6.5-6.5H22m-5-5 5 5-5 5"/>',
 slightRight:'<path d="M6 21v-7L17 3M9 3h8v8"/>',slightLeft:'<path d="M18 21v-7L7 3m8 0H7v8"/>',
 destination:'<path d="M5 22V4q4-3 8-.3t7-.1v10q-3 3-7 .1T5 14"/>',
 person:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2q0-5 8-5t8 5v2"/>',
 forward:'<path d="m5 15 7-7 7 7"/>',back:'<path d="m5 9 7 7 7-7"/>',
}
export type Icon=keyof typeof art
export function icon(name:Icon,size=20,w=1.85){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${art[name]}</svg>`
}
export function button(id:string,name:Icon,label:string){
 return `<button type="button" class="square" id="${id}" aria-label="${label}" title="${label}">${icon(name)}</button>`
}
export const logo=`<span class="wordmark" aria-label="Žuta Smena"><svg viewBox="0 0 40 24" fill="currentColor" aria-hidden="true"><path transform="translate(7) skewX(-16)" d="M0 0h8v8H0zm16 0h8v8h-8zm-8 8h8v8H8zm16 0h8v8h-8zM0 16h8v8H0zm16 0h8v8h-8z"/></svg><span>ŽUTA <i>SMENA</i></span></span>`
/** The switch for New Year mode, in its own colours. */
export const hat=`<svg viewBox="0 0 56 46" width="52" height="43" aria-hidden="true">
  <path class="cloth" d="M7 34C10 17 18 4 28 3c10-1 18 7 21 22l-6 1c-2-6-4-9-8-11 3 6 4 12 4 19z"/>
  <path class="fold" d="M35 15c-3-2-6-2-9-1M31 24c-4-2-8-2-12 0"/>
  <rect class="fur" x="2" y="31" width="42" height="11" rx="5.5"/>
  <circle class="fur" cx="47" cy="29" r="6"/></svg>`
