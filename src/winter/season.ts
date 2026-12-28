/** Christmas mode. Everything with a winter form reads this flag as it is made or drawn. */
export const season={on:false}
/** How much of an open, level surface lies under snow. One uniform for every material. */
export const snowCover={value:0}

/** Belgrade keeps its lights up past Christmas on 7 January, to the Orthodox New Year. */
export function festive(date=new Date()){
  return date.getMonth()===11||date.getMonth()===0&&date.getDate()<=14
}
/** The year on the big figures: the one that begins, or has just begun. */
export const comingYear=(date=new Date())=>date.getFullYear()+(date.getMonth()>5?1:0)

/** The calendar decides until the player has used the switch. */
export function preferred(saved:{christmas?:unknown;christmasPicked?:unknown}={},date=new Date()){
  const christmasPicked=saved.christmasPicked===true&&typeof saved.christmas==='boolean'
  return {christmasPicked,christmas:christmasPicked?saved.christmas as boolean:festive(date)}
}

export function setSeason(on:boolean){
  season.on=on
  snowCover.value=on?1:0
}
