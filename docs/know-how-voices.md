# Cab conversations on ordinary rides

Seventy-seven lines, 86 recordings. The driver has 46 and each of the four passengers has 10. Three reactions are said by all four passengers, so those are recorded four times.

## What is needed

- **Files:** MP3, mono, 48 kbps or better, in `public/audio/dialogue/`, named exactly as in the **File** column.
- **Sound:** about as loud as the files already there, a dry close voice, no music, no room echo and no car noise. The game adds the rest.
- **Trim** the silence at both ends. Question, answer and reaction are played one after the other.
- **Length:** most lines run three to six seconds, and none should pass ten.
- **Language:** Serbian, ekavian, Belgrade accent. Read the Cyrillic line only. *Meaning* and *Delivery* are not spoken.
- **Consistency:** use the same voice for all of a person's lines, and the voice they already have in the game. The table below names it.

Until a file exists the game shows its caption. No code change is needed when one is added or replaced.

## Voices

The voices already in the game are Google Gemini TTS (`google/gemini-3.8-flash-tts`). With another tool, compare with an existing file so that nobody changes voice in the middle of a ride.

| Prefix | Who | Gemini voice | Style prompt | Compare with |
| --- | --- | --- | --- | --- |
| `d-` | The driver | Alnilam | A gruff Belgrade taxi driver in his fifties, a heavy smoker with a gravelly voice, tired of traffic. | `d-money.mp3` |
| `f-` | Younger woman | Aoede | A lively Belgrade woman in her late twenties, a taxi passenger. | `f-horoscope.mp3` |
| `f2-` | Older woman | Sulafat | A warm, chatty Belgrade woman in her fifties, a taxi passenger. | `f2-ajvar.mp3` |
| `m-` | Younger man | Achird | A friendly Belgrade man in his thirties, a taxi passenger. | `m-bitcoin.mp3` |
| `m2-` | Older man | Rasalgethi | A grumbling but likeable Belgrade man in his sixties, a taxi passenger. | `m2-chess.mp3` |

Add this to every style prompt, followed by the note from the **Delivery** column:

> Speaking casually inside a car, the way people really talk, not reading aloud. Native Serbian speaker from Belgrade, natural ekavian Serbian pronunciation and stress, clear č, ć, š, ž, đ and rolled r.

## All at once with the script

`scripts/taxi/dialogue.py` records the missing files through OpenRouter with these voices, prompts and delivery notes, then trims and levels them. It needs `OPENROUTER_API_KEY`, and `FFMPEG` when ffmpeg is not on the PATH. It works out what is missing from the raw takes in `.cache/cab-voices`, so on a fresh copy of the repository name the clips to record:

```sh
python3 scripts/taxi/dialogue.py d-posters f-posters
```

Naming a clip that exists records it again. `npm test` fails until all 86 files are there.

## The driver

He answers the passenger, whose line is in the second column.

### Politics

| File | Answers | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-posters.mp3` | Гледам ове плакате. Сви се смеше, а нико не каже шта ће да уради. | Док се смеши, тражи глас. Кад престане да се смеши, значи да је изабран. | While he’s smiling, he wants your vote. When he stops, he’s been elected. | Matter-of-fact, a short pause before the second sentence. |
| `d-promise.mp3` | Пред изборе су нам обећали нов лифт. Сад неће ни уз степенице да се попну. | То вам је политика, госпођо. Обећање иде горе, а ви пешке. | That’s politics, madam. The promise goes up, and you go on foot. | Mock-solemn, then dry on the last three words. |
| `d-coalition.mp3` | Објасни ми ове коалиције. Јуче се свађали, данас се грле! | То ти је к'о свадба, брате. Нико се не воли, а сви гледају у коверте. | It’s like a wedding, brother. Nobody’s in love, and everyone’s eyeing the envelopes. | Explaining something obvious, a grin on 'envelopes'. |
| `d-left.mp3` | Ја више не знам ко је левица, а ко десница. | Лако је то, шефе. Дају леви мигавац, скрену десно и паркирају се на тротоару. | Easy, boss. They signal left, turn right and park on the pavement. | Counting off the three moves one by one, deadpan. |
| `d-minister.mp3` | His own story | Возио сам једном помоћника министра. Тражио рачун и за бакшиш. Тај ће далеко да догура. | I drove a deputy minister once. Wanted a receipt for the tip. That man will go far. | Storytelling, a pause before 'That man will go far', with real admiration. |
| `d-budget.mp3` | His own story | Државни буџет ти је к'о мој новчаник. Сви знају колико је било, а нико не зна где је отишло. | The state budget’s like my wallet. Everyone knows how much was in it, nobody knows where it went. | Shrugging, slows down at the end. |

### Conspiracy theories

| File | Answers | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-sofa.mp3` | Само сам наглас рекла кауч, и сад ми телефон показује само каучеве! | Слуша те, срећо. Зато ја свом сваке ноћи шапућем: паре, паре. Још ништа. | It’s listening, love. Every night I whisper to mine: money, money. Nothing yet. | Lowers his voice, whispers 'money, money', then a flat, disappointed 'nothing yet'. |
| `d-metro.mp3` | Педесет година причају о том метроу. Ајде, реци ми, шта је стварно доле? | Метро је одавно готов, госпођо. Возе се само одабрани. Јесте ли их икад видели у гужви? | The metro’s long finished, madam. For the chosen few. Ever seen them stuck in traffic? | Quiet and absolutely certain, as if passing on classified information. |
| `d-lights.mp3` | Како то да мене увек ухвати црвено? Увек! | Седи један човек у подруму и има дугме. Возио сам га једном. Само ћути и смешка се. | There’s a man in a basement with a button. I drove him once. He just sat there smiling. | Low and mysterious, slow, a chill on the last sentence. |
| `d-socks.mp3` | Ево, објасни ми ово. У машину уђу две чарапе, а изађе једна. | А погледај ти, шефе, ко прави машине, а ко чарапе. Иста улица. Ја ништа нисам рекао. | Look who makes the machines, boss, and who makes the socks. Same street. I said nothing. | Suspicious and hushed, then quick innocence on 'I said nothing'. |
| `d-bermuda.mp3` | His own story | Бермудски троугао? То ти је Славија, брате. Уђе човек у подне, и још се врти. | The Bermuda Triangle? That’s Slavija, brother. A man drives in at noon and he’s still going round. | Laughing question, then dead serious about Slavija. |
| `d-weatherman.mp3` | His own story | Метеоролог тачно зна да ће киша. Него му шурак продаје кишобране, па каже сунчано. | The weatherman knows it’ll rain. But his brother-in-law sells umbrellas, so he says sunny. | Revealing a scandal, dry on 'sunny'. |

### Theology

| File | Answers | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-sin.mp3` | Је л' грех кад псујеш у саобраћају? Питам за другарицу. | Ако је у себи, мали грех. А на Газели се рачуна к'о молитва. | Under your breath, a small one. On Gazela it counts as a prayer. | Wise as a village priest, a grin on Gazela. |
| `d-fasting.mp3` | Постим, а комшиница ми донела прасетину. Шта сад? | Гостопримство је старије од поста, госпођо. Поједите због ње, не због себе. | Hospitality is older than fasting, madam. Eat it for her sake, not yours. | Solemn and priestly, as if giving absolution. |
| `d-saint.mp3` | Ком свецу да се молим за паркинг? | Светом Николи, он чува путнике. Ал' за Врачар ти треба цео календар. | Saint Nicholas, he looks after travellers. But for Vračar you’ll need the whole calendar. | Helpful and serious, then a resigned laugh on the calendar. |
| `d-heaven.mp3` | Реци ти мени, мајсторе, има ли таксиста у рају? | Како да нема, шефе. У цркви људи дремају, а код мене у колима се сви моле. | Of course there are. In church people doze off. In my cab they all pray. | Proud, slows down for 'they all pray'. |
| `d-patience.mp3` | His own story | Кажу, Јов је био стрпљив. Све изгубио, а није се жалио. Ал' Јов није возио Немањином у пет. | Job was patient, they say. Lost everything and never complained. But Job never drove down Nemanjina at five. | Respectful, almost a sermon, then a sigh on the last sentence. |
| `d-noah.mp3` | His own story | Ноје ти је био први таксиста. Примио све, два по два, и то по киши. И нико му није дао бакшиш. | Noah was the first taxi driver. Took everyone, two by two, in the rain. And nobody tipped him. | Warm storytelling, bitter on the missing tip. |

### Law

| File | Answers | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-landlord.mp3` | Газда хоће да ме избаци до петка. Може ли он то? | Имаш ли уговор? Имаш. Е, онда му лепо кажи: члан први, покажи ми где то пише. | Got a contract? Good. Tell him: article one, show me where it says that. | Self-appointed lawyer, slow and important, enjoying himself. |
| `d-cottage.mp3` | Нас три сестре, а једна викендица. Коме ће да припадне? | По закону, свакој по трећина. А у пракси, адвокату. | By law, a third each. In practice, the lawyer. | Official for the law, a pause, then dry on 'the lawyer'. |
| `d-fine.mp3` | Добио сам казну за паркинг. Могу ли да се жалим? | Можеш, брате. Код њих има рок, а мени се жали докле год хоћеш. | You can, brother. They have a deadline. To me you can complain as long as you like. | Encouraging, then warm and joking. |
| `d-fence.mp3` | Осамнаест година се судим с комшијом око ограде. | Осамнаест? Па та парница вам је пунолетна, шефе. Може и да гласа. | Eighteen? Then that lawsuit’s an adult, boss. It can vote. | Mock surprise, then impressed. |
| `d-judge.mp3` | His own story | Возио сам једном судију. Пита ме кад стижемо. Рекох: рочиште се одлаже до пролећа. | I drove a judge once. He asks when we’ll get there. I said: adjourned until spring. | Storytelling, puts on a courtroom voice for the adjournment. |
| `d-iknowaguy.mp3` | His own story | Имаш три врсте права, брате: писано, неписано, и имам ја човека. | There are three kinds of law, brother: written, unwritten, and ‘I know a guy’. | Counting on his fingers, a pause, then smug on 'I know a guy'. |

### Gossip

| File | Answers | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-secret.mp3` | Заклела сам се да никоме нећу да кажем. Е, слушај сад! | Причај слободно, срећо. Ја сам гроб. Гроб са двадесет вожњи дневно. | Go ahead, love. I’m a grave. A grave with twenty fares a day. | Reassuring and grave, then cheerful about the twenty fares. |
| `d-newcar.mp3` | Она из броја дванаест купила нов ауто. А муж јој на минималцу! | Муж јесте, госпођо. Ал' зубар није. | The husband is, madam. But the dentist isn’t. | Quiet, a long pause between the two sentences, very dry. |
| `d-bestman.mp3` | Кум ми се разводи. Још нико не зна. | Знам од уторка, брате. Возио сам јој кофере. | I’ve known since Tuesday, brother. I drove her suitcases. | Casual, no surprise at all. |
| `d-barber.mp3` | Код берберина све чујем пре него новине. | А шта мислиш, шефе, од кога чује берберин? Ја га возим. | And who d’you think tells the barber, boss? I drive him. | Calmly topping him, satisfied on 'I drive him'. |
| `d-wig.mp3` | His own story | Возио сам једну певачицу, не смем да кажем коју. Ни коса није њена, ни муж. Само дугови. | I drove a singer, can’t say which. The hair’s not hers, nor the husband. Only the debts. | Lowered voice, relishing it, a small laugh on 'debts'. |
| `d-source.mp3` | His own story | Новине имају изворе, а ја имам задње седиште. Њихови лажу, а моји још и плате. | The papers have sources, I have a back seat. Theirs lie. Mine pay as well. | Proud professional, stressing 'mine'. |

### Football

| File | Answers | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-offside.mp3` | Дечко не прича са мном због дербија. Шта је уопште тај офсајд? | То ти је, срећо, кад стигнеш на ручак пре супе. Па те врате. | It’s when you turn up for lunch before the soup, love. And they send you back. | Patient teacher, pleased with the comparison. |
| `d-bench.mp3` | Унук ми тренира фудбал. Само седи на клупи. | То му је најбоље место, госпођо. Кад изгубе, он није крив. | Best seat there is, madam. When they lose, it’s not his fault. | Comforting, as if it were a great honour. |
| `d-coach.mp3` | Јеси л' гледао репрезентацију? Ко бира ове играче? | Имамо милионе селектора, брате, а они нашли једног који то није. | This country has millions of coaches, brother, and they found the one man who isn’t. | Agreeing completely, incredulous at the end. |
| `d-mud.mp3` | У моје време се играло у блату, за сендвич. | И трчали су, шефе! А ови данас имају милионе, и падну од промаје. | And they ran, boss! Today’s lot have millions, and one draught knocks them over. | Joining in with gusto, contempt for today's players. |
| `d-betslip.mp3` | His own story | Тринаест парова на тикету, дванаест прошло. А тринаести? Нула нула, у Финској. | Thirteen matches on my slip, twelve came in. The thirteenth? Nil-nil, in Finland. | Hope building to the twelfth match, then a crushed, bitter 'nil-nil, in Finland'. |
| `d-referee.mp3` | His own story | Ја бих био одличан судија. Све видим, никад не грешим, и навикао сам да ми псују мајку. | I’d make a great referee. I see everything, I’m never wrong, and I’m used to people cursing my mother. | Boasting, then resigned good humour on his mother. |

### Medicine

| File | Answers | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-headache.mp3` | Гуглала сам главобољу. Пише да имам још три дана. | Не гуглај, срећо. Попиј воде и наспавај се. Преглед је двеста динара. | Don’t google, love. Drink some water and get some sleep. That’s two hundred for the consultation. | Caring uncle, then brisk and businesslike about the price. |
| `d-backache.mp3` | Боле ме леђа, ево овде, кад се сагнем. | Па немојте да се сагињете, госпођо. Тако сам излечио пола Дорћола. | Then don’t bend down, madam. I’ve cured half of Dorćol like that. | Confident doctor's voice, entirely serious. |
| `d-fever.mp3` | Имам температуру. Тридесет седам и један. Мислим да је ово крај. | Мушкарац, па тридесет седам и један? То је озбиљно, брате. Је л' ти мајка обавештена? | Thirty-seven one, in a man? That’s serious, brother. Has your mother been told? | Grave concern, played completely straight. |
| `d-doctors.mp3` | Био сам код три доктора. Добио три дијагнозе. | Узми средњу, шефе. Тако ја бирам и мајсторе. | Take the middle one, boss. That’s how I choose mechanics. | Practical advice, no hesitation. |
| `d-science.mp3` | His own story | Наука ћути о промаји. А лепо видиш: прозор отворен, врат укочен. Шта им још треба? | Science says nothing about draughts. But look: window open, neck stiff. What more do they want? | Prosecutor's tone, lays out the proof, rising at the end. |
| `d-granny.mp3` | His own story | Баба ми је доживела деведесет осму. Ракија споља за прехладу, изнутра за живце. | My gran lived to ninety-eight. Rakija on the outside for colds, on the inside for nerves. | Fond and proud, like a family recipe. |

### Retired replies

These four recordings remain in the archive. The driver now gives the matching answer to every question.

| File | Line | Meaning | Delivery |
| --- | --- | --- | --- |
| `d-dunno.mp3` | Немам појма, срећо. Питај ме нешто за карбуратор. | No idea, love. Ask me something about carburettors. | Honest shrug, brightens up on the carburettor. |
| `d-dunno2.mp3` | Није то мој ресор. Ја само возим. | Not my department. I just drive. | Short and official, like a clerk closing the window. |
| `d-dunno3.mp3` | Не знам. Ал' питаћу Жику, он све зна. | I don’t know. But I’ll ask Žika, he knows everything. | Embarrassed, then hopeful. |
| `d-dunno4.mp3` | Овај… да. То јест, не. За шта се добија бакшиш? | Er… yes. I mean, no. Which one gets a tip? | Panicking and stumbling, then hopeful on the tip. |

## Younger woman

Files start with `f-`. The first seven open a conversation. The last three react to a good answer.

| File | Line | Meaning | Delivery |
| --- | --- | --- | --- |
| `f-posters.mp3` | Гледам ове плакате. Сви се смеше, а нико не каже шта ће да уради. | All these posters. Everyone’s smiling and nobody says what they’ll do. | Amused and a little fed up, looking out of the window. |
| `f-sofa.mp3` | Само сам наглас рекла кауч, и сад ми телефон показује само каучеве! | I said ‘sofa’ out loud once, and now my phone shows me nothing but sofas! | Outraged and a bit spooked, stressing 'sofas'. |
| `f-sin.mp3` | Је л' грех кад псујеш у саобраћају? Питам за другарицу. | Is it a sin to swear in traffic? Asking for a friend. | Sweetly innocent, obviously asking for herself. |
| `f-landlord.mp3` | Газда хоће да ме избаци до петка. Може ли он то? | My landlord wants me out by Friday. Can he do that? | Worried and angry, talking fast. |
| `f-secret.mp3` | Заклела сам се да никоме нећу да кажем. Е, слушај сад! | I swore I wouldn’t tell a soul. So, listen to this… | Hushed and excited, bursting on 'listen to this'. |
| `f-offside.mp3` | Дечко не прича са мном због дербија. Шта је уопште тај офсајд? | My boyfriend’s not speaking to me over the derby. What even is offside? | Annoyed with him, truly puzzled by the rule. |
| `f-headache.mp3` | Гуглала сам главобољу. Пише да имам још три дана. | I googled my headache. It says I’ve got three days left. | Dramatic, half joking, half worried. |
| `f-impressed.mp3` | Мајсторе, па ти си за телевизију! | Boss, you should be on television! | Delighted, half laughing. |
| `f-impressed2.mp3` | Чекај, који си ти факултет завршио? | Hang on, which university did you go to? | Surprised and suspicious, then amused. |
| `f-impressed3.mp3` | Е, знаш да на то никад нисам помислила? | You know, I never thought of it like that. | Slow and thoughtful, really struck by it. |

## Older woman

Files start with `f2-`. The first seven open a conversation. The last three react to a good answer.

| File | Line | Meaning | Delivery |
| --- | --- | --- | --- |
| `f2-promise.mp3` | Пред изборе су нам обећали нов лифт. Сад неће ни уз степенице да се попну. | Before the election they promised us a new lift. Now they won’t even climb the stairs. | Indignant neighbour, speeding up on the stairs. |
| `f2-metro.mp3` | Педесет година причају о том метроу. Ајде, реци ми, шта је стварно доле? | Fifty years they’ve been talking about that metro. Go on, what’s really down there? | Leaning in, conspiratorial, wants the secret. |
| `f2-fasting.mp3` | Постим, а комшиница ми донела прасетину. Шта сад? | I’m fasting, and my neighbour’s brought me roast pork. Now what? | Guilty and tempted, already half decided. |
| `f2-cottage.mp3` | Нас три сестре, а једна викендица. Коме ће да припадне? | Three of us sisters and one cottage. Who gets it? | Heavy sigh, a family quarrel that has gone on for years. |
| `f2-newcar.mp3` | Она из броја дванаест купила нов ауто. А муж јој на минималцу! | Her from number twelve bought a new car. And her husband’s on minimum wage! | Scandalised whisper that gets louder. |
| `f2-bench.mp3` | Унук ми тренира фудбал. Само седи на клупи. | My grandson plays football. All he does is sit on the bench. | Disappointed, protective grandmother. |
| `f2-backache.mp3` | Боле ме леђа, ево овде, кад се сагнем. | My back hurts, right here, when I bend down. | A small groan as she shows where it hurts. |
| `f2-impressed.mp3` | Мајсторе, па ти си за телевизију! | Boss, you should be on television! | Delighted, half laughing. |
| `f2-impressed2.mp3` | Чекај, који си ти факултет завршио? | Hang on, which university did you go to? | Surprised and suspicious, then amused. |
| `f2-impressed3.mp3` | Е, знаш да на то никад нисам помислила? | You know, I never thought of it like that. | Slow and thoughtful, really struck by it. |

## Younger man

Files start with `m-`. The first seven open a conversation. The last three react to a good answer.

| File | Line | Meaning | Delivery |
| --- | --- | --- | --- |
| `m-coalition.mp3` | Објасни ми ове коалиције. Јуче се свађали, данас се грле! | Explain coalitions to me. Yesterday they were fighting, today they’re hugging! | Honestly baffled, louder on 'today they're hugging'. |
| `m-lights.mp3` | Како то да мене увек ухвати црвено? Увек! | Why do I always get a red light? Always! | Exasperated, the second 'always' louder. |
| `m-saint.mp3` | Ком свецу да се молим за паркинг? | Which saint do I pray to for a parking space? | Joking, but a little desperate. |
| `m-fine.mp3` | Добио сам казну за паркинг. Могу ли да се жалим? | I got a parking fine. Can I complain? | Annoyed, hopeful at the end. |
| `m-bestman.mp3` | Кум ми се разводи. Још нико не зна. | My best man’s getting divorced. Nobody knows yet. | Confiding, lowered voice. |
| `m-coach.mp3` | Јеси л' гледао репрезентацију? Ко бира ове играче? | Did you watch the national team? Who picks these players? | Furious fan the morning after a defeat. |
| `m-fever.mp3` | Имам температуру. Тридесет седам и један. Мислим да је ово крај. | I’ve got a temperature. Thirty-seven point one. I think this is the end. | Weak and tragic, as if on his deathbed. |
| `m-impressed.mp3` | Мајсторе, па ти си за телевизију! | Boss, you should be on television! | Delighted, half laughing. |
| `m-impressed2.mp3` | Чекај, који си ти факултет завршио? | Hang on, which university did you go to? | Surprised and suspicious, then amused. |
| `m-impressed3.mp3` | Е, знаш да на то никад нисам помислио? | You know, I never thought of it like that. | Slow and thoughtful, really struck by it. |

## Older man

Files start with `m2-`. The first seven open a conversation. The last three react to a good answer.

| File | Line | Meaning | Delivery |
| --- | --- | --- | --- |
| `m2-left.mp3` | Ја више не знам ко је левица, а ко десница. | I can’t tell any more who’s left and who’s right. | Tired grumble, a sigh first. |
| `m2-socks.mp3` | Ево, објасни ми ово. У машину уђу две чарапе, а изађе једна. | Explain this. Two socks go into the machine, and one comes out. | Laying out the evidence, one sock at a time. |
| `m2-heaven.mp3` | Реци ти мени, мајсторе, има ли таксиста у рају? | Tell me, boss, are there any taxi drivers in heaven? | Playful old man, teasing. |
| `m2-fence.mp3` | Осамнаест година се судим с комшијом око ограде. | I’ve been suing my neighbour over a fence for eighteen years. | Proud and stubborn, almost a boast. |
| `m2-barber.mp3` | Код берберина све чујем пре него новине. | At the barber’s I hear everything before the papers do. | Smug, he is the best-informed man in town. |
| `m2-mud.mp3` | У моје време се играло у блату, за сендвич. | In my day they played in the mud, for a sandwich. | Nostalgic, chest out. |
| `m2-doctors.mp3` | Био сам код три доктора. Добио три дијагнозе. | I went to three doctors. Got three diagnoses. | Fed up, stressing the number three both times. |
| `m2-impressed.mp3` | Мајсторе, па ти си за телевизију! | Boss, you should be on television! | Delighted, half laughing. |
| `m2-impressed2.mp3` | Чекај, који си ти факултет завршио? | Hang on, which university did you go to? | Surprised and suspicious, then amused. |
| `m2-impressed3.mp3` | Е, знаш да на то никад нисам помислио? | You know, I never thought of it like that. | Slow and thoughtful, really struck by it. |
