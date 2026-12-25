# Five new riders: characters, stories and audio script

All 157 lines and 9 sounds are recorded. `scripts/taxi/dialogue.py` makes the speech, with a direction for every line in `scripts/taxi/cast-voice.json`, and `scripts/taxi/effects.py` makes the sounds. A new file under the same name replaces a recording. No code change is needed.

## How to deliver the audio

- Put MP3 files in `public/audio/dialogue/`, named exactly as in the **File** column, for example `gane-hello.mp3`.
- Mono, 48 kbps or better, about the same loudness as the files already there. Trim the silence at both ends, because lines follow each other directly.
- Files that start with `d-` are the **driver**. Use the voice he already has: a gruff Belgrade taxi driver in his fifties, heavy smoker, gravelly, tired of traffic (Gemini TTS voice *Alnilam* in `scripts/taxi/dialogue.py`).
- Files that start with `fx-` are sound effects without a caption.
- Keep farewells (`-bye`) under about four seconds. The rider is getting out while they talk.
- Until a file exists, the game shows the caption for as long as it takes to read. If only one side of an exchange is recorded, the other side stays silent for that long.

**Where to start:** the *Getting in*, *During the ride* and *Getting out* tables carry the gags. *Small talk* can follow later.

## When they appear

From the fourth ride on, every third call is one of the five, in this order: Gane, Nigel, Jovana, Lana, Marija. The phone shows who is calling. Skipping the call brings an ordinary rider next.

## Gane, the drunk

**Voice.** Man, about 50. Hoarse, warm, slurring, wide swings between tears and joy. He is never aggressive. Serbian.

**Story.** Gane dropped in on his best man’s *slava* for one coffee, yesterday. He is bringing his wife Rada half a roast piglet to make peace and cannot work out why she has not phoned. He finds out as he gets out of the cab: he left her at the party.

**The ride.** Bends, hard braking, bumps and crashes stir his **stomach**. Drive gently. At 78% he begs you to stop: stand still for a few seconds and he recovers. The radio makes him sing, which helps. At 100% he is sick in the car.

**Pay.** Clean seats: +350 RSD, or +250 if you had to stop for air. If he is sick: 300 RSD off for cleaning, no usual tip, and 50 RSD for an air freshener.

### Getting in

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `gane-hello.mp3` | Gets in, first time | Мајсторе! Вози ме кући. Само полако, пун сам до врха. | Boss! Take me home. Easy, I’m full to the brim. |  |
| `d-gane-hello.mp3` | Reply | Може, брате. Ал' ако повратиш, плаћаш седишта. | Sure, brother. But if you’re sick, you pay for the seats. |  |
| `gane-again.mp3` | Gets in, when they have met before in this session | Опет ти! Или вас има двојица? | You again! Or are there two of you? |  |
| `d-gane-again.mp3` | Reply | Један сам, брате. И једно седиште, тек опрано. | Just the one, brother. And one seat, freshly washed. |  |

### During the ride

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `gane-queasy.mp3` | Stomach over 42%, first time | Лакше у кривинама, душа ми је у грлу. | Easy in the bends, my soul’s in my throat. |  |
| `gane-queasy2.mp3` | Stomach over 42%, again | Не кочи тако, брате, дигла се ракија. | Don’t brake like that, brother, the rakija’s rising. |  |
| `gane-stop.mp3` | Stomach over 78% | Стани! Стани, позлиће ми! | Stop! Stop, I’m going to be sick! | panicking, mouth half shut |
| `d-gane-stop.mp3` | Reply | Држи, држи! Само не у кола! | Hold it, hold it! Just not in the car! |  |
| `gane-air.mp3` | Recovered by the roadside | Ааах, ваздух! К'о нов сам. Терај даље. | Aaah, air! Good as new. Drive on. |  |
| `gane-sick.mp3` | Stomach at 100% | Извини, брате… То је била сарма. | Sorry, brother… That was the sarma. | tiny, ashamed |
| `d-gane-sick.mp3` | Reply | Јебем ти сарму, моја седишта! Ово плаћаш! | Fuck your sarma, my seats! You’re paying for this! | furious |
| `gane-sing.mp3` | The radio is on. Half sung | Е, то је моја песма! Кад певам, не мути ми се. | That’s my song! When I sing, my stomach settles. |  |
| `gane-hit.mp3` | The car hits something | Јесмо ми то нешто ударили, или ми је срце прескочило? | Did we hit something, or did my heart skip? |  |
| `gane-bump.mp3` | Pothole | Немој да ме мућкаш, нисам коктел! | Don’t shake me, I’m not a cocktail! |  |

### Getting out

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `gane-late.mp3` | Time ran out, wants to get out | Отрезнио сам се чекајући. Идем пешке. | I’ve sobered up waiting. I’ll walk. |  |
| `gane-bye.mp3` | Arrives, ride went well | Ево, задржи све! Чекај… Рада! Заборавио сам жену на слави! | Here, keep it all! Wait… Rada! I left my wife at the slava! | joy, a pause, then horror |
| `gane-bye-bad.mp3` | Arrives, ride went badly | Немој никоме да причаш. Ево ти за јелкицу. | Not a word to anyone. Here, buy an air freshener. |  |
| `d-gane-after.mp3` | Driver alone afterwards, ride went well | Жену заборавио, прасе понео. Е, то је човек од приоритета. | Forgot the wife, remembered the piglet. A man of priorities. |  |
| `d-gane-after-bad.mp3` | Driver alone afterwards, ride went badly | Нема више пијаних, никад. До сутра увече. | No more drunks, ever. Until tomorrow night. |  |

### Small talk

Told in this order on a quiet stretch of road, one exchange at a time.

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `gane-slava.mp3` | Small talk | Био сам код кума на слави. Свратио на кафу. Јуче. | I was at my best man’s slava. Popped in for a coffee. Yesterday. |  |
| `d-gane-slava.mp3` | Reply | То ти је најопаснија кафа на свету. | That’s the most dangerous coffee in the world. |  |
| `gane-wife.mp3` | Small talk | Убиће ме моја Рада. Чудно, што ли ме још није звала? | My Rada will kill me. Funny, why hasn’t she rung yet? |  |
| `d-gane-wife.mp3` | Reply | Кад ћути, горе је, брате. То значи да има план. | Quiet is worse, brother. Quiet means she has a plan. |  |
| `gane-pig.mp3` | Small talk | У кеси ми је пола прасета. Носим Ради на поклон. Ону лепшу половину. | There’s half a piglet in this bag. For Rada. The prettier half. |  |
| `d-gane-pig.mp3` | Reply | Држи га у крилу. Прасе се боље понаша од тебе. | Keep it on your lap. The piglet behaves better than you. |  |
| `gane-dance.mp3` | Small talk | Што ове зграде играју коло? Је л' неки празник? | Why are the buildings dancing? Is it a holiday? |  |
| `d-gane-dance.mp3` | Reply | Само ти играш, брате. Гледај право. | Only you are dancing, brother. Look straight ahead. |  |
| `gane-love.mp3` | Small talk | Волим те к'о брата рођеног. Како се зовеш? | I love you like my own brother. What’s your name? | close to tears |
| `d-gane-love.mp3` | Reply | Сви ме воле, док не дође да се плати. | Everybody loves me, till it’s time to pay. |  |

## Nigel, the English tourist

**Voice.** Man, about 65. Polite, cheerful, educated southern English accent. Stays delighted until the very end. **English only.** The driver answers him in slow, confident English with a thick Serbian accent.

**Story.** Nigel finds everything marvellous, including the prices. He says he is retired after “thirty years in, well, numbers”. If the driver gets too greedy, it turns out which numbers: he is a retired tax inspector.

**The ride.** Press **9** (X on a controller, or tap the meter slip) to add an absurd fee: a tariff “because is today”, pockets as luggage, the open window as air conditioning, cobblestones, a museum ticket, an airport fee for not going to the airport. Each raises his **suspicion**. It falls while the car moves and rises when it stands still or misses a turn.

**Pay.** Every fee that he believes is paid, up to 1,450 RSD. At 100% suspicion he strikes off all of them and leaves no tip. Charge him nothing extra and he is so surprised that he leaves 200 RSD.

### Getting in

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `nigel-hello.mp3` | Gets in, first time | Good evening! Is this a genuine Belgrade taxi? How marvellous! |  |  |
| `d-nigel-hello.mp3` | Reply | Genuine, my friend. Very rare. Very expensive. |  |  |
| `nigel-again.mp3` | Gets in, when they have met before in this session | Oh, it's you! Small city, isn't it? |  |  |
| `d-nigel-again.mp3` | Reply | For you, my friend, special price. Again. |  |  |

### During the ride

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `d-nigel-today.mp3` | Driver asks for fee 1 | Small thing, my friend. Today is special tariff. Because is today. |  |  |
| `nigel-today.mp3` | Fee 1, his reply | Ah. Well, that does sound logical. |  |  |
| `d-nigel-luggage.mp3` | Driver asks for fee 2 | Luggage is extra. You have pockets. |  |  |
| `nigel-luggage.mp3` | Fee 2, his reply | Do pockets count? Right. I see. |  |  |
| `d-nigel-air.mp3` | Driver asks for fee 3 | Air conditioning, also extra. You see window? Is there. |  |  |
| `nigel-air.mp3` | Fee 3, his reply | I did wonder where the breeze came from. |  |  |
| `d-nigel-cobbles.mp3` | Driver asks for fee 4 | Here is historic road. Small cobblestone tax. For culture. |  |  |
| `nigel-cobbles.mp3` | Fee 4, his reply | Oh, for heritage! Happy to contribute. |  |  |
| `d-nigel-museum.mp3` | Driver asks for fee 5 | This car is museum. You sit in museum. So, ticket. |  |  |
| `nigel-museum.mp3` | Fee 5, his reply | Is there a discount for seniors? |  |  |
| `d-nigel-airport.mp3` | Driver asks for fee 6 | And airport fee. |  |  |
| `nigel-airport.mp3` | Fee 6, his reply | But we're not going to the airport. |  |  |
| `d-nigel-airport2.mp3` | Fee 6, last word | Yes. This is fee for not going. |  |  |
| `nigel-hmm.mp3` | Suspicion over 50% | Hang on. That meter was lower a moment ago. |  |  |
| `d-nigel-hmm.mp3` | Reply | Is altitude, my friend. Belgrade is on hill. |  |  |
| `nigel-app.mp3` | Suspicion over 78% | I'll just see what my phone says about this… |  |  |
| `nigel-caught.mp3` | Suspicion at 100% | It says half that! I am a retired tax inspector, sir! |  | suddenly ice cold |
| `d-nigel-caught.mp3` | Reply | Tax inspector? My friend! Computer make mistake. Discount! |  | panicking, sweet |
| `nigel-turn.mp3` | Missed a turn | My map says it's the other way. |  |  |
| `d-nigel-turn.mp3` | Reply | Map is old, my friend. City moves. |  |  |
| `nigel-hit.mp3` | The car hits something | Good Lord! Is that included? |  |  |
| `nigel-bump.mp3` | Pothole | Was that a pothole or a metro station? |  |  |
| `d-nigel-bump.mp3` | Reply | Metro, my friend. Opens next year. Every year. |  |  |

### Getting out

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `nigel-late.mp3` | Time ran out, wants to get out | I'm afraid I could have walked. Good evening. |  |  |
| `nigel-bye.mp3` | Arrives, ride went well | Splendid! At home that wouldn't buy a sandwich. |  |  |
| `nigel-bye-bad.mp3` | Arrives, ride went badly | One star. And I shall be writing to the ministry. |  | polite and deadly |
| `nigel-bye-honest.mp3` | Arrives, no extra fees | Is that all? How refreshingly honest! Keep the change. |  |  |
| `d-nigel-after.mp3` | Driver alone afterwards, ride went well | Шта ме гледаш? Потрошио би то на магнете. | What are you looking at? He’d only have spent it on magnets. |  |
| `d-nigel-after-bad.mp3` | Driver alone afterwards, ride went badly | Порезник! Од толико Енглеза, мени западе порезник. | A tax man! All the English there are, and I get the tax man. |  |
| `d-nigel-after-honest.mp3` | Driver alone afterwards, no extra fees | Наплатио сам му колико кошта. Ако се ово прочује, готов сам. | I charged him the real fare. If this gets out, I’m finished. |  |

### Small talk

Told in this order on a quiet stretch of road, one exchange at a time.

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `nigel-guide.mp3` | Small talk | My guidebook says the taxi drivers here are terribly honest. |  |  |
| `d-nigel-guide.mp3` | Reply | Book is correct. I wrote this page. |  |  |
| `nigel-rakija.mp3` | Small talk | They gave me rakija for breakfast. I can't feel my knees. |  |  |
| `d-nigel-rakija.mp3` | Reply | Good. In this car, no space for knees. |  |  |
| `nigel-honking.mp3` | Small talk | Why does everybody keep honking at us? |  |  |
| `d-nigel-honking.mp3` | Reply | They say hello. Very friendly people. |  |  |
| `nigel-lunch.mp3` | Small talk | I ordered a light lunch. They brought me an entire pig. |  |  |
| `d-nigel-lunch.mp3` | Reply | That was salad, my friend. Pig comes after. |  |  |
| `nigel-retired.mp3` | Small talk | I'm retired now. Thirty years in… well, numbers, mostly. |  | casual, slightly evasive |
| `d-nigel-retired.mp3` | Reply | Numbers! Very nice. Here we don't use them so much. |  |  |

## Jovana, the runaway bride

**Voice.** Woman, late 20s. Out of breath, sharp, funny, half panic and half relief. Serbian.

**Story.** Jovana left her own wedding through the toilet window: 400 guests, a mother-in-law who picked everything, and a groom who checked the score during the vows. She keeps mentioning the trumpet player with the sad eyes. He is waiting for her at the drop-off.

**The ride.** The wedding convoy is chasing. The bar shows how close it is. **Keep moving**: standing still, crashing and honking let it catch up. Below 55 m you hear horns and trumpets.

**Pay.** Get away: +300 RSD, or +450 with more than 150 m to spare. If they catch up, they only want the dress back, because it is rented. No bonus and no tip.

### Getting in

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `jovana-hello.mp3` | Gets in, first time | Вози! Ништа не питај, само вози! | Drive! Don’t ask me anything, just drive! | out of breath, shouting |
| `d-jovana-hello.mp3` | Reply | У венчаници? Држи се, срећо. | In a wedding dress? Hold on tight, love. |  |
| `jovana-again.mp3` | Gets in, when they have met before in this session | Опет ја. Други младожења, исти прозор. | Me again. Different groom, same window. |  |
| `d-jovana-again.mp3` | Reply | Теби, срећо, треба месечна карта. | What you need, love, is a season ticket. |  |

### During the ride

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `jovana-near.mp3` | The wedding is close, first time | Ено их иза нас! Чујем трубаче! | They’re behind us! I can hear the trumpets! | panic |
| `d-jovana-near.mp3` | Reply | Сагни се, срећо! И увуци тај вео! | Get down, love! And pull that veil in! |  |
| `jovana-near2.mp3` | The wedding is close, again | Оно је његов ујак у мерцедесу! Гази! | That’s his uncle in the Mercedes! Step on it! | panic |
| `jovana-lost.mp3` | Lead over 200 m | Не видим их више! Јесам ли слободна? | I can’t see them any more! Am I free? |  |
| `d-jovana-lost.mp3` | Reply | Кад платиш, срећо, онда си слободна. | Once you pay, love, then you’re free. |  |
| `jovana-honk.mp3` | The player honks | Не труби! Свадба увек одговори! | Don’t honk! A wedding always honks back! |  |
| `jovana-caught.mp3` | The wedding catches up | Зове ме његова мајка… Каже, хаљина је изнајмљена! | It’s his mother on the phone… She says the dress is rented! | flat disbelief |
| `d-jovana-caught.mp3` | Reply | Значи, нису јурили тебе, срећо. | So it wasn’t you they were chasing, love. |  |
| `jovana-hit.mp3` | The car hits something | Мој вео! Ма нека га, вози! | My veil! Never mind it, drive! |  |
| `jovana-bump.mp3` | Pothole | Имам четрдесет укосница у глави, и све сам их осетила! | Forty hairpins in my head, and I felt every one! |  |

### Getting out

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `jovana-late.mp3` | Time ran out, wants to get out | Брже бих побегла пешке. У штиклама! | I’d have escaped faster on foot. In heels! |  |
| `jovana-bye.mp3` | Arrives, ride went well | Ено га! Понео је и трубу! Хвала ти! | There he is! He’s brought the trumpet too! Thank you! | overjoyed |
| `jovana-bye-bad.mp3` | Arrives, ride went badly | Идем да вратим хаљину. Ал' себе не враћам. | I’m giving the dress back. But not myself. |  |
| `d-jovana-after.mp3` | Driver alone afterwards, ride went well | Од младожење трубачу. Е, то се зове с коња на трубу. | From a groom to a trumpeter. Out of the frying pan, into the brass. |  |
| `d-jovana-after-bad.mp3` | Driver alone afterwards, ride went badly | Четиристо званица, а мене нико да части. | Four hundred guests, and not one to buy me a drink. |  |

### Small talk

Told in this order on a quiet stretch of road, one exchange at a time.

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `jovana-window.mp3` | Small talk | Рекла сам да идем да се напудерам, и изашла кроз прозор од тоалета. | I said I was off to powder my nose, and left by the toilet window. |  |
| `d-jovana-window.mp3` | Reply | Многи би, срећо, ал' не може свако да прође. | Many would, love, but not everyone fits. |  |
| `jovana-guests.mp3` | Small talk | Четиристо званица! Знам их једанаест. | Four hundred guests! I know eleven of them. |  |
| `d-jovana-guests.mp3` | Reply | А коверте? Јеси л' понела коверте? | And the envelopes? Did you take the envelopes? |  |
| `jovana-mother.mp3` | Small talk | Његова мајка је изабрала хаљину, торту и име детета. | His mother chose the dress, the cake and the baby’s name. |  |
| `d-jovana-mother.mp3` | Reply | Па нек се онда она уда за њега. | Then let her marry him. |  |
| `jovana-score.mp3` | Small talk | Питају га је л' узима мене, а он гледа резултат! | They ask if he takes me, and he’s checking the score! |  |
| `d-jovana-score.mp3` | Reply | А ко је играо? | Who was playing? |  |
| `jovana-trumpet.mp3` | Small talk | Трубач ме је гледао целу ноћ. Има тако тужне очи. | The trumpet player watched me all night. Such sad eyes. | dreamy |
| `d-jovana-trumpet.mp3` | Reply | Тужне су јер га нико не плаћа на време. | They’re sad because nobody pays him on time. |  |

## Lana, the influencer

**Voice.** Woman, about 22. Fast, bright, over-excited “live” voice, dropping to flat boredom in a second. Serbian.

**Story.** Lana is streaming the ride live. The chat falls in love with the driver, a hair gummy brand is paying, and her mother will not stop commenting. She is either about to reach a thousand viewers or about to be left with her mum, her mum’s friend and a bot.

**The ride.** **Put on a show**: speed over 80 km/h, slides, clean passes, nitro, the horn. Even crashes count, though they still cost a star. Repeating a trick earns less each time. After nine quiet seconds the viewers start leaving.

**Pay.** Four dinars for every ten viewers, up to 600 RSD. Under 150 viewers there is no tip at all.

### Getting in

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `lana-hello.mp3` | Gets in, first time | Ћао, љубави моје! Уживо смо из правог београдског таксија! Реци нешто! | Hi, my loves! We’re live from a real Belgrade taxi! Say something! | to the camera |
| `d-lana-hello.mp3` | Reply | Добро вече, народе. Вожња се плаћа. | Good evening, people. The ride is not free. |  |
| `lana-again.mp3` | Gets in, when they have met before in this session | Вратио се, љубави моје! Чет је тражио баш тебе! | He’s back, my loves! The chat was asking for you! |  |
| `d-lana-again.mp3` | Reply | Реци чету да примам кеш. | Tell the chat I take cash. |  |

### During the ride

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `lana-speed.mp3` | Over 80 km/h | Брже, пљуште срца! | Faster, the hearts are pouring in! |  |
| `lana-pass.mp3` | Clean pass | Јесте ли видели ово, љубави моје? Претекао га к'о од шале! | Did you see that, my loves? Went past him like nothing! |  |
| `lana-horn.mp3` | The player honks | Још једном! Чет обожава сирену! | One more time! The chat loves the horn! |  |
| `lana-slide.mp3` | The car slides | Бочно! Идемо бочно! | Sideways! We’re going sideways! |  |
| `lana-nitro.mp3` | Nitro | Шта је ово дугме? Је л' ово ракета?! | What does that button do? Is this a rocket?! |  |
| `lana-hit.mp3` | The car hits something | То је клип! Нек неко исече клип! | That’s a clip! Somebody clip that! |  |
| `d-lana-hit.mp3` | Reply | Исећи ћу ја теби! Мој браник! | I’ll clip you! That was my bumper! |  |
| `lana-bump.mp3` | Pothole | Телефон! Јесте ли осетили ово, љубави моје? | My phone! Did you feel that, my loves? |  |
| `lana-bored.mp3` | Nothing happens for nine seconds | Одлазе! Уради нешто! Било шта! | They’re leaving! Do something! Anything! | panicking, whispering |
| `d-lana-bored.mp3` | Reply | Могу да жонглирам, ал' ко ће да вози? | I could juggle, but then who’d drive? |  |
| `lana-thousand.mp3` | 1,000 viewers | Хиљаду! Хиљаду људи уживо! Плакаћу! | A thousand! A thousand people live! I’m going to cry! |  |
| `d-lana-thousand.mp3` | Reply | Хиљаду? Толико ме псује сваког понедељка. | A thousand? That many curse me every Monday. |  |

### Getting out

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `lana-late.mp3` | Time ran out, wants to get out | Црче ми батерија, а и ова вожња. Ћао. | My battery’s dead, and so is this ride. Bye. |  |
| `lana-bye.mp3` | Arrives, ride went well | Најбољи лајв икад! Сви траже твој број! | Best live ever! They all want your number! |  |
| `lana-bye-bad.mp3` | Arrives, ride went badly | Троје гледалаца. Мама, њена другарица и бот. | Three viewers. Mum, her friend and a bot. | dead flat |
| `d-lana-after.mp3` | Driver alone afterwards, ride went well | Звезда у педесет трећој. Мајка ми је то одувек говорила. | A star at fifty-three. My mother always said so. |  |
| `d-lana-after-bad.mp3` | Driver alone afterwards, ride went badly | Бар ми је бот дао пет звездица. | At least the bot gave me five stars. |  |

### Small talk

Told in this order on a quiet stretch of road, one exchange at a time.

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `lana-chat.mp3` | Small talk | Чет пита је л' си слободан. | The chat’s asking if you’re free. |  |
| `d-lana-chat.mp3` | Reply | Само кад ми светли табла. | Only when the roof sign’s lit. |  |
| `lana-gummies.mp3` | Small talk | Ову вожњу спонзоришу бомбоне за косу. Шта ти користиш? | This ride’s sponsored by hair gummies. What do you use? |  |
| `d-lana-gummies.mp3` | Reply | Качкет. | A cap. | long pause first, very dry |
| `lana-mum.mp3` | Small talk | Мама, немој да коментаришеш! Опет ми је у чету. | Mum, stop commenting! She’s in the chat again. | mortified |
| `d-lana-mum.mp3` | Reply | Добро вече, госпођо. Везана је, не брините. | Good evening, madam. She’s buckled up, don’t you worry. |  |
| `lana-filter.mp3` | Small talk | Ставила сам ти филтер. Изгледаш к'о да имаш тридесет. | I put a filter on you. You look thirty. |  |
| `d-lana-filter.mp3` | Reply | Остави га. Такав идем кући. | Leave it on. I’m going home like that. |  |

## Marija, in labour

**Voice.** Woman, early 30s. Funny and bossy between contractions, a real roar during them. Serbian.

**Story.** Marija’s waters broke and her husband fainted, so she left him on the couch and called a cab. She is fighting off her mother-in-law’s choice of name all the way to hospital. The baby ends up named after the driver, or after a pothole.

**The ride.** Drive **fast**, but every 10 to 20 seconds a **contraction** comes for seven and a half seconds. She warns you. Until it passes, slow down and avoid hard steering, braking and bumps.

**Pay.** +100 RSD for each contraction she gets through calmly, up to 500 RSD. If more than half go badly there is no usual tip.

### Getting in

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `marija-hello.mp3` | Gets in, first time | У породилиште! Ал' нежно. Ал' брзо! | To the maternity ward! Gently. But fast! |  |
| `d-marija-hello.mp3` | Reply | Нежно и брзо. К'о мој први брак. | Gentle and fast. Like my first marriage. |  |
| `marija-again.mp3` | Gets in, when they have met before in this session | Да, опет. Не гледај у мене, гледај у пут! | Yes, again. Don’t look at me, look at the road! |  |
| `d-marija-again.mp3` | Reply | Седиште те још памти, срећо. | The seat still remembers you, love. |  |

### During the ride

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `marija-coming.mp3` | Contraction starts | Ево га, иде… Успори, успори! | Here it comes… Slow down, slow down! | rising pain |
| `d-marija-coming.mp3` | Reply | Диши, срећо! Удах, издах! Дишем и ја! | Breathe, love! In, out! I’m breathing too! | more frightened than she is |
| `marija-coming2.mp3` | Contraction starts, every other time | Ево још један! Сад полако! | Here’s another one! Gently now! | rising pain |
| `marija-ouch.mp3` | Rough driving during a contraction | Ааааа! Је л' ти возиш или ореш?! | Aaaah! Are you driving or ploughing?! | a roar |
| `marija-ouch2.mp3` | The same, every other time | Поломићу ти руку, мајке ми! | I’ll break your hand, I swear! | through her teeth |
| `marija-eased.mp3` | It passed calmly | Прошло је… Сад гази! | It’s passed… Now floor it! | exhales, then an order |
| `marija-eased2.mp3` | It passed calmly, every other time | Добро је. Ајде, ајде, ајде! | That’s it. Go, go, go! |  |
| `marija-hit.mp3` | The car hits something | Возиш двоје људи, лудаче! | There are two of us in here, you lunatic! |  |
| `marija-bump.mp3` | Pothole | Још једна оваква и ти ме порађаш! | One more like that and you’re delivering it! |  |

### Getting out

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `marija-late.mp3` | Time ran out, wants to get out | Стани. Зовем хитну. А теби попа. | Stop. I’m calling an ambulance. And a priest for you. |  |
| `marija-bye.mp3` | Arrives, ride went well | Стигли смо! Ако је дечко, зваће се по теби! | We made it! If it’s a boy, he gets your name! |  |
| `marija-bye-bad.mp3` | Arrives, ride went badly | После ове вожње, даћу му име Рупа. | After this ride, I’m calling him Pothole. |  |
| `d-marija-after.mp3` | Driver alone afterwards, ride went well | А ако је девојчица? С мојим именом? Јадно дете. | And if it’s a girl? With my name? Poor child. |  |
| `d-marija-after-bad.mp3` | Driver alone afterwards, ride went badly | Виђао сам ја бледа лица пред породилиштем. Ал' своје никад. | I’ve seen pale faces at the maternity ward. Never my own. |  |

### Small talk

Told in this order on a quiet stretch of road, one exchange at a time.

| File | When | Line | Meaning | Delivery |
| --- | --- | --- | --- | --- |
| `marija-husband.mp3` | Small talk | Кад ми је пук'о водењак, муж ми се онесвестио. Оставила сам га на каучу. | When my waters broke, my husband fainted. I left him on the couch. |  |
| `d-marija-husband.mp3` | Reply | Ми мушкарци нисмо за порођај. | We men aren’t made for childbirth. |  |
| `marija-name.mp3` | Small talk | Свекрва хоће да се зове Радојка, по њој. Само преко мене мртве. | His mother wants a Radojka, after her. Over my dead body. |  |
| `d-marija-name.mp3` | Reply | Упиши је на списак, одмах испод „никад“. | Put it on the list, right under ‘never’. |  |
| `marija-doctor.mp3` | Small talk | Доктор рече: имате још две недеље. Лаже доктор! | The doctor said two more weeks. The doctor’s a liar! |  |
| `d-marija-doctor.mp3` | Reply | Докторима и диспечерима, срећо, никад не веруј за време. | Doctors and dispatchers, love. Never trust their times. |  |
| `marija-burek.mp3` | Small talk | Је л' то мирише бурек? Дај 'вамо. Одмах. | Is that burek I smell? Give it here. Now. | dead serious |
| `d-marija-burek.mp3` | Reply | То ми је вечера… Добро, добро, узми! | That’s my dinner… OK, OK, take it! |  |

## Sound effects

| File | When | Sound | Length |
| --- | --- | --- | --- |
| `fx-gane-hiccup.mp3` | Before `gane-queasy` and `gane-stop` | A loud drunken hiccup, then a small burp | about 1 s |
| `fx-gane-retch.mp3` | Before `gane-sick` | Someone being sick into a plastic bag, cartoonish and short | about 1 s |
| `fx-nigel-meter.mp3` | Before every fee | An old taxi meter clicks up three times and dings | about 1 s |
| `fx-nigel-tap.mp3` | Before `nigel-caught` | Tapping on a phone screen, then an app chime | about 1 s |
| `fx-jovana-convoy.mp3` | Before `jovana-near` | A wedding convoy behind the car: many horns and a Balkan brass band, coming closer | 3–4 s |
| `fx-jovana-ring.mp3` | Before `jovana-caught` | A mobile phone rings and is picked up, a woman shouts far away in the earpiece | 2–3 s |
| `fx-lana-hearts.mp3` | The first time a trick works, and at 1,000 viewers | A burst of bubbly like and heart notifications | about 1 s |
| `fx-lana-leaving.mp3` | Before `lana-bored` | A few sad descending blips as viewers leave | about 1 s |
| `fx-marija-breathing.mp3` | During each contraction | Fast labour breathing: hoo, hoo, hee | 2–3 s |
