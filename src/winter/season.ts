/** New Year mode, never on by itself. Everything with a winter form reads this flag as it is made or drawn. */
export const season={on:false}
/** How much of an open, level surface lies under snow. One uniform for every material. */
export const snowCover={value:0}

/** The year on the big figures: the one that begins, or has just begun. */
export const comingYear=(date=new Date())=>date.getFullYear()+(date.getMonth()>5?1:0)

export function setSeason(on:boolean){
  season.on=on
  snowCover.value=on?1:0
}
