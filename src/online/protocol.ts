// Fixed 104-byte little-endian float record. Only the server writes the sender ID.
export const cars=['yugo','octavia','cactus','p408','rav4','giulia','a6','eclass']
export const F={id:0,x:1,y:2,z:3,qx:4,qy:5,qz:6,qw:7,vx:8,vy:9,vz:10,heading:11,steer:12,roll:13,rpm:14,flags:15,model:16,paint:17,track:18,seconds:19,volume:20,ride:21,stamp:22,speech:23,offset:24,rate:25,length:26}
export const L={head:1,high:2,stop:4,reverse:8,left:16,right:32,beacon:64,horn:128,free:256}
export function valid(a:Float32Array){
  if(a.length!==F.length||!a.every(Number.isFinite))return false
  const whole=(v:number,max:number)=>Number.isInteger(v)&&v>=0&&v<=max
  return Math.abs(a[F.x])<50000&&Math.abs(a[F.z])<50000&&Math.abs(a[F.y])<3000&&
    Math.abs(Math.hypot(a[4],a[5],a[6],a[7])-1)<.01&&Math.hypot(a[8],a[9],a[10])<300&&
    Math.abs(a[F.heading])<1e6&&Math.abs(a[F.steer])<2&&Math.abs(a[F.roll])<1e8&&
    a[F.rpm]>=0&&a[F.rpm]<30000&&whole(a[F.flags],511)&&whole(a[F.model],cars.length-1)&&
    whole(a[F.paint],0xffffff)&&whole(a[F.track],255)&&a[F.seconds]>=0&&a[F.seconds]<86400&&
    a[F.volume]>=0&&a[F.volume]<=1&&Math.abs(a[F.ride])<1&&a[F.stamp]>=0&&a[F.stamp]<60001&&
    whole(a[F.speech],65535)&&a[F.offset]>=0&&a[F.offset]<3600&&
    (!a[F.speech]||a[F.rate]>=.9&&a[F.rate]<=1.1)
}

// Relative room milliseconds wrap once a minute to keep sub-ms float precision.
export function transit(now:number,stamp:number){
  return Math.max(0,Math.min(250,((now-stamp+90000)%60000)-30000))
}
