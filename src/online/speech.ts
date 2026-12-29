// The server forwards an index, never a URL or microphone data.
declare const __taxiSpeech:string[]
export const recordings=__taxiSpeech
const ids=new Map(recordings.map((url,i)=>[url,i+1]))
export function speechId(url:string){return ids.get(url)??0}
