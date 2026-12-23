// Codes 17..24 select the original window panels. Groups from 32 onward
// have full-height glazing. Text is drawn separately from mapped businesses.
const tradeIndex:Record<string,number>={
  bank:32,bureau_de_change:33,mobile_phone:34,computer:34,electronics:34,telecommunication:34,
  hairdresser:35,beauty:35,barber:35,hairdresser_supply:35,
  travel_agency:36,ticket:36,car_rental:36,
  medical_supply:37,hospital:37,
  hotel:38,guest_house:38,apartment:38,
  tailor:39,shoemaker:39,leather:39,sewing:39,craft:39,bag:39,
  shoes:40,sports:41,outdoor:41,optician:42,jewelry:43,jewellery:43,watches:43,
  florist:44,garden_centre:44,books:45,stationery:45,
  supermarket:46,butcher:47,deli:47,
  ice_cream:49,pastry:49,confectionery:49,
  fast_food:53,bistro:54,bar:55,pub:55,nightclub:55,biergarten:55
}

export function postal(name:string,trade?:string){
  return trade==='post_office'||/^(pošta|пошта)(\s|$)|^\d{5} (beograd|београд)/i.test(name)
}

export function frontage(kind:number,name:string,trade:string='',seed=0){
  const key=name.toLowerCase()
  if(postal(name,trade))return 32
  if(/menjač|menjac|exchange/.test(key))return 33
  if(/\bbank(a)?\b|raiffeisen|addiko|intesa|^otp |^nlb |unicredit|štedionica/.test(key))return 32
  if(/\bmts\b|yettel|^a1\b|mobil(n|e)|tehnomanija|gigatron|tehnomedia|telefon/.test(key))return 34
  if(/optika|optik|beovid|naočar/.test(key))return 42
  if(/zlatara|zlatarska|srebro|časovnič|gold smith|swarovski/.test(key))return 43
  if(/cvećara|cvecara|flowers/i.test(key))return 44
  if(/mesara|mesnica|butcher/.test(key))return 47
  if(/frizer|barber|salon lepote/.test(key))return 35
  if(/sport|adidas|nike|đak|intersport|buzz|patik/.test(key))return 41
  if(/deichmann|obuća|obuća|skechers|offi[cz]e shoes|cipel/.test(key))return 40
  if(/pozorište|hotel|theatre/.test(key))return 38
  if(/idea|\bmaxi\b|aman\b|lidl|aroma|univerexport|dis market/.test(key))return 46
  if(/burek|pekara|hleb|hleba/.test(key))return seed%3?48:17
  if(/poslastič|sladoled|gelato|kolači|torte/.test(key))return 49
  if(/pizza|pica\b|piceri|pizzer/.test(key))return 51
  if(/kafana|mehana/.test(key))return 52
  if(/ćevap|cevap|grill|roštilj|šiš |pljeska|giros|gyros|kebab|doner|doner|burger/.test(key))return 53
  if(/book|knjižara|vulkan|delfi/.test(key))return seed%2?45:23
  if(/apoteka|benu|pharma/.test(key))return seed%3?37:18
  if(/caff[eé]|kafeterija|espresso|coffee|kafeteri|cafe|kafe/.test(key))return [50,24,19][seed%3]
  if(tradeIndex[trade])return tradeIndex[trade]
  if(trade==='pharmacy'||trade==='chemist')return seed%2?37:18
  if(trade==='restaurant')return [54,52,22][seed%3]
  if(trade==='bakery')return seed%2?48:17
  if(kind===8)return [32,36,38][seed%3]
  if(kind===4&&trade!=='clothes'&&/gift|decor|interior|antiques|art|photo|furniture|frame/.test(trade))return 45
  return 17+Math.min(7,kind)
}

export function paintBoard(c:OffscreenCanvasRenderingContext2D,x:number,y:number,label:string,category:number,bg:string,fg:string,aspect=5){
  c.save()
  c.translate(x,y)
  const shop=label.toLowerCase()
  const serif=[0,2,4,5,6].includes(category)&&!/sport|pizza|benu|\bmaxi\b|aria|market|lidl/i.test(label)
  const preserve=/^dm$|yettel|raiffeisen|^(aik|otp|nlb|intesa|banca|addiko|unicredit|mts|lilly)\b/i.test(label)
  const line=(preserve||label.length>22?label:label.toUpperCase()).slice(0,34)
  c.fillStyle=bg;c.fillRect(0,0,256,56)
  c.font=serif?'bold 31px Georgia, serif':'bold 34px Arial, sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg
  let center=128,width=228
  if(/^(apoteka|benu|pharmacy)/i.test(label)){
    c.fillRect(12,24,22,7);c.fillRect(19,17,8,21);center=141;width=192
  }else if(/^raiffeisen/i.test(label)){
    c.beginPath();c.lineWidth=5;c.strokeStyle='#1e1e19'
    c.moveTo(15,16);c.lineTo(38,39);c.moveTo(14,39);c.lineTo(37,16);c.stroke()
    center=145;width=190
  }else if(/^dm$/i.test(label)){
    c.font='italic bold 43px Georgia, serif'
    c.save();c.translate(130,0);c.scale(1.35,1);c.fillText('dm',0,21);c.restore()
    for(const [i,col] of ['#fbbc27','#df2938'].entries()){
      c.fillStyle=col;c.beginPath();c.moveTo(86,42+i*2);c.bezierCurveTo(107,27,143,53,175,39+i*2)
      c.lineTo(168,46+i*2);c.bezierCurveTo(142,57,110,37,86,50);c.fill()
    }
    c.restore();return
  }else if(/^idea$/.test(shop)||/^maxi$/.test(shop)){
    c.font='italic 900 40px Arial, sans-serif'
  }else if(/^zap|^pekara|^kafana|^gostionica|zlatara|poslastičarnica|пеливан/.test(shop)){
    c.strokeStyle=fg+'aa'.slice(0,bg.length===7&&fg.length===7?2:0)
    c.strokeRect(8,6,240,44);c.font='italic bold 28px Georgia, serif'
  }else if(category!==8&&serif&&label.length<14){
    c.fillRect(25,11,206,1);c.fillRect(25,44,206,1)
    c.font='bold 26px Georgia, serif'
  }
  c.shadowColor='#100a075b';c.shadowOffsetY=1;c.shadowBlur=1.15
  // Keep short names legible on wide fascias without stretching the letters.
  if(aspect>6.25)width=Math.min(width,c.measureText(line).width*6.25/aspect)
  c.fillText(line,center,29,width)
  c.shadowColor='transparent'
  const grad=c.createLinearGradient(0,0,0,56)
  grad.addColorStop(0,'#ffffff35');grad.addColorStop(.13,'#fff0')
  grad.addColorStop(.89,'#0000');grad.addColorStop(1,'#0006')
  c.fillStyle=grad;c.fillRect(0,0,256,56)
  c.restore()
}
