// What people say. One exchange per line, turns split by " / ", first speaker first.
//   farm>soldier: only when a farmer opens to a soldier.   farm: farmer opens to anyone.   no prefix: anyone.
//   {a|b} picks one. [realm] [foe] [ruler] [heir] [cause] [ally] [season] [next] [you] [n] and so on are filled
//   from the world by talk.js, and an exchange whose slot has nothing to say is never chosen.
// Kinds of speaker: noble soldier farm craft sea trade host holy sage poor guest folk.
const manuscripts = { talk: {
war: `
{Have you heard?|So it's true.} [foe] again. / {They say|My cousin says} it's over [quarrel]. / It's always over something. / And it's always us who carry it.
My brother's boy has been called up. / How old? / Nineteen. He was pleased about the boots. / God keep him.
Flour's up again. / It'll be up till the war's down. / And after that they'll think of another reason.
They've taken two more horses from the lower farm. / Did they pay? / They gave him a paper. / You can't plough with a paper.
Did you hear the guns last night? / I thought it was thunder. / So did I, till it kept time.
How long can it go on? / Till [foe] is tired, or we are. / I was tired in the first week.
They've put a list up by the gate. / Is there anyone from our street? / I didn't dare read past the first column.
farm: They want a tenth more grain for the army. / Will you give it? / I'll give it. I'd like somebody to tell my children what they'll eat instead.
farm>soldier: You'll keep them off the fields, won't you? / We'll try. / Try before harvest, if you can.
soldier: Stand easy while you can. / Is something coming? / Something's always coming. [foe] doesn't sleep.
soldier: You keep your rifle cleaner than your face. / My face has never jammed.
soldier: Which way did the patrol go? / East, along the river. They were due an hour ago. / Give them till dark. Then we go and look.
soldier: Did you ever see one of theirs up close? / Once. He was as frightened as I was. / What did you do? / We both walked backwards.
soldier>noble: The line holds, [lady]. / At what price? / I'd rather tell you that indoors.
noble: My father says it will be finished by [next]. / Did he say which [next]? / You are not to repeat that at table.
noble: The envoy from [foe] would not even sit. / Then he had nothing to offer. / Or he was afraid the chair would hear it.
noble>soldier: Tell me honestly, captain. Can we hold? / If they come by the road, yes. If they come by night, ask me in the morning.
trade: Nobody's insuring carts on that road any more. / Not at any price? / At a price, yes. You'd do better to buy the cart twice.
trade: War's good for business, they say. / Whose? / I keep asking that. Not mine.
sea: We ran without lamps the last two nights. / For fear of [foe]? / For fear of our own guns. They shoot at anything that moves.
holy: We've dug six more in the north corner. / Ours? / Does it matter, down there?
craft: They want four hundred horseshoes by the end of the week. / Can you do it? / I can do three. They'll get four and wonder why the horses limp.
poor: Funny thing. They've a coin for every soldier now. / They'll find you a uniform if you ask. / I had one. This is what it bought me.
sage: Every one of these wars is about a road or a river. I've got the maps. / And who wins? / The river, usually.
guest: Is it safe to travel south? / It was on Tuesday. / And today? / Today I'd take the train.
`,
battle: `
{Did you hear?|They're saying} [winner] took the field. / And [loser]? / What's left of them went home.
You could see the smoke from the hill. / I didn't look. / No. I wish I hadn't.
They brought the wounded through at dawn. / Many? / I stopped counting carts at thirty.
soldier: You were there, weren't you? / I was. / What was it like? / Loud. And then it wasn't.
noble: [winner] will want terms now. / And we shall hear them politely. / We always hear them politely.
farm: That was good barley, that field. / It'll grow back. / Aye. It'll grow very well.
holy: I shall need more candles. / For the dead? / For the ones who come and sit. They don't like the dark now.
`,
peace: `
It's quiet these days. / Don't say it aloud. / I'm only saying it's quiet.
You can walk to [ally] and back and nobody asks your name. / I remember when they'd ask it with a pike.
soldier: Nine weeks without a shot. I've taken up whittling. / What are you making? / Smaller sticks.
noble: [ally] sent apples. A whole wagon. / What do they want? / Perhaps they had too many apples.
trade: When the road's open, you can sell anything. / What came in? / Lemons. Nobody knows what to do with them.
farm: They've let my eldest go home for the ploughing. / That's worth more than a medal. / He got one of those as well. It's on the dog.
`,
hungry: `
There was a line outside the baker's before it was light. / Did you get any? / Half a loaf. It was the outside half.
The storehouse is as good as empty. / Who told you? / I helped sweep it.
You've got thin. / We've all got thin. You've just not looked in a glass.
farm: [realm] ate more than it grew this time. / Whose fault is that? / The frost's. But you can't hang a frost.
noble: We've cut the table to two courses. / The town has cut it to none. / Then we shall cut ours again.
trade: I could ask twice the price for bread. / Would you? / I've to live here afterwards.
poor: You'll all find out what I know now. / What's that? / Drink water first. Then the bread seems bigger.
holy: We'll open the kitchen again on Friday. / With what? / With whatever comes on Thursday.
host: No meat tonight, I'm sorry. / What is there? / Turnip. And I can do it three ways, if you're polite.
`,
plenty: `
farm: The barn door won't shut. / Is it broken? / It's full! I've barley up to the owl.
farm: Best year since my father's time. / Don't tell the tax man. / I told him it was the worst. He's been counting my chickens.
The bread's got cheaper. / And bigger. / I saw. I bought two out of surprise.
trade: Everyone's selling, nobody's buying. / That's plenty for you. / I'd never thought I'd be sick of the sight of cheese.
host: Eat, eat! It'll only go to the pigs. / I've had three plates. / Then the pigs can wait.
noble: The granaries are full. / Then we might mend the bridge. / We might even mend the roof.
`,
sick: `
Don't stand so close. / I'm well! / So was my neighbour.
There's [n] of them down with it now. / Is there no herbs left? / A few. They're keeping them for the children.
She's got the window open day and night. / They say air helps. / They say a lot of things. She's sitting up, though.
holy: I've sat with four since yesterday. / And? / Three of them asked for soup this morning. I count that as an answer.
sage: Boil the water. / All of it? / All of it. I've said so for eleven years. They think I'm fond of kettles.
farm: The doctor came by. / What did he say? / He said rest. I asked him who'd milk.
soldier: Half the barracks is coughing. / And the other half? / Listening.
`,
heir: `
They rang the bell for the old one. / So it's [ruler] now. / Same crown, different head.
What do you make of [ruler]? / Too early. Ask me when the taxes come.
noble: [ruler] hasn't slept since the coronation. / Nor has [heir], I'm told. For other reasons. / Lower your voice.
host: Everyone's had a drink on [ruler]'s health. / Has anyone paid? / They've drunk to that as well.
sage: I've written the name of [ruler] at the bottom of the page. / Is there room for one more? / There's always room for one more. That's the trouble with pages.
`,
unrest: `
Somebody wrote on the palace wall. / What did it say? / They'd scrubbed it by the time I came. They missed the word "bread".
They were shouting in the square till midnight. / What about? / By midnight they'd forgotten, but they were still angry.
soldier: I don't like the look of that crowd. / It's four people. / It was two a moment ago.
noble: They used to wave when I rode through. / They still do. / Not with the whole hand.
trade: I've bought shutters. / Expecting weather? / Expecting neighbours.
craft: They cut the wage and raised the hours. / Did you say anything? / I put my hammer down. It said it for me.
`,
rain: `
{Look at it.|Will you look at that.} / It's only water. / It's water in my boots.
You're soaked! / I noticed. / Come in under here, there's room.
I hung the washing out this morning. / In this? / It wasn't this, this morning.
Is it easing off, do you think? / No. / You might have lied.
farm: That's what we needed. / You said that yesterday. / Yesterday it was. Today I'd like it to stop.
farm: Smell that? That's the ground drinking. / All I smell is wet sheep. / That's part of it.
soldier: Two hours of this on the wall. / You've got a cloak. / I've got a wet cloak. It's worse than none.
noble: I'm told that rain is good for the complexion. / Who told you that? / A gardener. I believe he meant roses.
trade: Mind the cloth! Get the cover on! / I've got it, I've got it. / Who buys wet wool? Nobody buys wet wool.
sea: Call this rain? / What do you call it? / Damp.
poor: There's a dry spot by the baker's chimney. / Is it warm? / It's mine. But there's room for two.
craft: Roof's holding. / You sound surprised. / I built it.
guest: They told me the weather was charming here. / It is. You've just come on the wrong side of it.
`,
storm: `
Did you see that? / See it? I felt it in my teeth.
Come away from that tree! / It's dry under here. / It won't be when it's on fire.
Count after the flash. / One, two, thr... / That's near enough. In, now.
farm: The cows knew. They've been lying down since noon. / Cows are always lying down. / Not all facing the same way.
sea: No boat goes out in that. / Old Bryn went. / No boat with sense goes out in that.
soldier: You're holding a steel pike in a thunderstorm. / It's regulations. / Then hold it further from me.
holy: My grandmother used to say it was the angels moving furniture. / And what do you say? / I say they've bought a larger wardrobe.
`,
snow: `
It's lying. / It was gone by noon last time. / Not this one. Listen how quiet it is.
Mind the step, it's all ice. / I found that out already. / Is that why you're standing like that?
I can't feel my fingers. / Put them under your arms. / They're somebody else's fingers. / Under your arms!
farm: Snow's a good blanket. The seed likes it. / I'm glad somebody does. 
farm: I had to dig for the gate this morning. / And the sheep? / They'd walked over it. Stood there looking at me.
soldier: Look, fox. Right past the sentry box. / Who was on duty? / The fox, by the look of it.
noble: When I was small we sledged on a silver tray. / And were you caught? / My mother was sitting behind me.
trade: One pair of mittens left! / How much? / Look out of the window and guess.
poor: They let me sleep in the stable tonight. / That's good of them. / It's the horse I thank. He moved over.
sea: Ice on the ropes. You climb with your elbows. / Why go up at all? / Because somebody has to knock it off.
`,
fog: `
Who's there? / Me. / That's no help. / It's Dara, from the corner!
I walked past my own house twice. / In your state? / In this fog!
You can hear the bell but you can't tell where. / That's the church. / Which side of us is it? / That's what I'm asking.
sea: You steer by sound on a day like this. / What do you listen for? / Cows. If you hear a cow, turn round.
soldier: I challenged a post this morning. / Did it answer? / It didn't know the password either.
farm: It'll burn off by noon. / And if it doesn't? / Then it wasn't that sort of fog.
`,
wind: `
Hold on to your hat. / That was my hat. / It's going to [ally], by the look of it.
It's got into the chimney again. / Does it howl? / It sings. Badly.
sea: She's backing north. / Is that bad? / For us or for the ones out there?
craft: Two tiles down since breakfast. / Whose roof? / Everybody's. I'm not complaining.
farm: It'll flatten the barley. / It might turn. / It might. I've been telling it so all morning.
trade: Hold the awning! No, the other end! / I've only got two hands! / Then use your foot!
`,
heat: `
There isn't a breath. / Sit down. You've gone red. / I was born red.
The dog's lying in the horse trough. / And the horse? / He's looking for the owner.
farm: Ground's cracked so wide I lost a spoon in it. / How do you lose a spoon in a field? / Soup.
noble: I'd give an acre for some ice. / There's an ice house, ma'am. / Then why are we standing here?
soldier: Who decided on black wool? / Somebody who sits in the shade.
host: Cold beer! It was cold! Reasonably cold! / I'll take it.
guest: How do you bear it? / Slowly.
`,
fair: `
{Lovely day.|What a day.} / Don't trust it. / I'm not trusting it, I'm standing in it.
Have you seen the light on the hills? / I see it every day. / And do you look?
Come and sit a minute. / I've things to do. / They'll still be things in a minute.
farm: You could dry hay on a day like this. / Then why aren't you? / I'm letting it think it's got away with it.
noble: We ought to dine outside. / Your aunt was stung by a wasp the last time. / Precisely.
soldier: Nice day for it. / For what? / For nothing. I meant nothing. It's a nice day for nothing.
poor: Best roof in the kingdom, that. / What? / The sky. You can't fault it. Not today.
sea: Flat as a plate out there. / You don't look happy. / You can't sail a plate.
`,
morning: `
You're up early. / I never went down. / What, all night? / The baby's got teeth. All of them, by the sound.
Is there any coffee left? / There's something brown left.
trade: Help me with this shutter. It sticks. / It stuck yesterday. / That's how I know it.
host: Breakfast's on! / What is there? / Eggs. / And? / More eggs.
farm: Cows don't care what day it is. / What day is it? / I don't know. Ask somebody without cows.
soldier: Anything in the night? / An owl. / Friend or foe?
`,
evening: `
Going home? / If they've left me any supper. / Come by us, there's always soup.
Look at that sky. / Red. Fair tomorrow. / Or something's burning. / You're cheerful company.
My feet are done. / What did you walk? / From the gate to the river, four times. I kept forgetting the bucket.
trade: That's me. I'm shutting. / Did you sell much? / I sold a man his own hat back.
craft: Leave it. It'll still be broken tomorrow. / That's what worries me.
host: Sit anywhere that hasn't got somebody in it. / And if they all have? / Then make a friend.
soldier: Who's got the watch? / You have. / I had it yesterday. / And you were so good at it.
noble: I can hear them singing in the square. / Shall I close the window? / No. Leave it. I like to know they do.
`,
night: `
Did you hear that? / It's the cat. / We haven't got a cat. / Then we have now.
You ought to be in bed. / So ought you. / I'm fetching my husband. / So's his mother.
soldier: All's well. / Is it? / It's what we shout. It's never meant anything.
soldier: See that light? / It's a star. / It moved. / Then it's not a star. Keep looking at it.
poor: Warmest wall in town, this. The oven's behind it. / Doesn't he mind? / He leaves the ends of the loaves out. He says it's for the birds.
sage: There. The third from the left. It was fainter last month. / What does that mean? / It means I've finally cleaned the lens.
sea: You sleep badly ashore. / Why? / It keeps still.
`,
spring: `
First swallow. Over the smithy. / One doesn't make a summer. / It's never made it alone. It's a start.
farm: Ewe's had three. / Three! And all standing? / Two standing. The third's got opinions about it.
I've got the window open for the first time. / And? / I can hear what the neighbours think of us.
noble: The gardener has planted four hundred bulbs. / And how many came up? / He's asked me not to count.
`,
summer: `
The children have gone to the lake. / By themselves? / With the dog. The dog's got more sense.
farm: Hay's in on the top field. / And the bottom one? / The bottom one's still arguing.
noble: They're bathing at the beach, quite openly. / In what? / In the sea, mother.
sea: Water's warm enough to fall in. / Did you? / I was pushed. But I'd have gone.
`,
autumn: `
I found chanterelles. / Where? / I found them, I said. 
farm: Apples! Take some, take a sack. / I had a sack yesterday. / Then you know what they're like.
Leaves are down early. / Hard winter, then. / You say that every year. / And every year there's a winter.
craft: Everyone wants his stove mended today. / It's the first cold night. / It was cold last year as well. I remember because they all came today.
`,
winter: `
Dark by four. / It'll turn soon. / It has to. I'm nearly out of candles.
farm: Nothing to do but mend. / And what have you mended? / I've made a list.
We're burning the old fence. / And in the spring? / In the spring I'll be warm enough to build a new one.
host: Shut that door! Were you born in a barn? / In a stable. / Then you'll know what a draught is!
`,
blast: `
What in God's name was that? / It came from over there. / Then we're going over there.
My windows! / Never mind the windows, are you hurt? / I'm not sure. I can't hear you.
My ears are still ringing. / What? / I said my ears! / What?
soldier: That wasn't thunder. / Powder? / Powder. And not one of ours. Eyes open.
trade: Every jar on the top shelf. / Any left? / The empty ones.
farm: The hens won't lay for a week now. / Is that all you think of? / You think of something else on an empty plate.
`,
murder: `
There's been a killing. / Where? / Not a stone's throw from here. In the daylight. / Lord. Get the children in.
Did anyone see who did it? / Everyone did. Nobody'll say so.
soldier: What did he look like? / Travelling cloak. Walked off as if nothing had happened. / That's the part they always remember.
holy: They've asked me to say a few words over him. / What will you say? / His name. He ought to have that.
Lock your door tonight. / I've never locked it. I don't know that it's got a key. / Then push the table against it.
`,
fire: `
Can you smell burning? / That's not a chimney. / No. That's not a chimney.
Buckets! Has anyone sent for buckets? / They're coming up from the river!
It went up like straw. / It was straw. / That's what I'm telling you!
`,
wreck: `
A ship's gone down. / Whose? / Does it matter? Get the boats out.
sea: She broke her back. I saw the bow come up. / Did they get off? / Some. You always count the ones you know first.
There's timber washing in all along the beach. / Leave it a day. / Why? / In case it's not only timber.
trade: There was salt on that ship. / There were men on that ship. / I know. I know there were. I'm sorry.
`,
eye: `
What's that thing up there? / A bird. / Birds don't click.
There it is again. It looked at me. / It's a machine. / Machines can look at you now?
soldier: Something small, flying, no feathers. / Whose is it? / If I knew that I'd know whether to shoot.
`,
wyrm: `
It flew over the ridge at noon. You could hear the wings. / Did it take anything? / A sheep. It always takes the good ones.
farm: Hang a bell on them, my grandfather said. / To frighten it off? / So you know which way they went.
soldier: What do we do if it lands? / Whatever it wants.
`,
train: `
Is it late? / It's always late. / Then it's on time.
Have you got the tickets? / You had the tickets. / I gave them to you with the sandwiches. / I've eaten the sandwiches.
Do you remember when it was two days by cart? / I remember my back.
First time I rode it I held on to the seat the whole way. / And now? / Now I hold on with one hand.
craft: She's losing steam at the second valve. / You can hear that from here? / I can hear it in my sleep.
farm: They say it frightens the milk out of the cows. / Does it? / They come to the fence to watch it.
guest: Which side has the view? / The left. / Going or coming? / That's a very good question.
sea: No tiller, no sails, and you can't get off. / It's only an hour. / That's what they told Jonah.
`,
repair: `
Who broke it? / Nobody. / Nobody's been busy this week.
At last. There's been a gale in there since yesterday. / He says he's four more to do before supper.
craft: Hold your end up. / I am. / Then why is it on my foot?
craft: You can always tell a window I've set. / How? / You can't see it.
craft: That's the third time I've glazed this one. / Same stone? / Same boy.
trade: What does a pane cost now? / More than the last one. It always does.
farm: At home we'd put a sack in it. / And see out how? / You go to the door.
soldier: They shoot, and he comes round with putty. / Somebody has to win.
noble: One had grown used to the draught. / One's doctor had not.
poor: Pity. It was the only window I could reach into.
`,
pit: `
What did that? / Don't ask. Walk round it.
craft: You fill it, it sinks. You fill it again. / And then? / Then it rains, and you've a pond.
farm: They'd plant shells sooner than turnips. / Turnips come up quieter.
`,
spa: `
{Have you tried the hot pool?|The hot pool is heaven.} / I went pink as a ham. / It suits you.
They took my clothes and gave me this. / It's a robe. / It's a curtain with a belt.
My doctor sent me. / For your chest? / For his peace, I think.
I've done nothing since breakfast. / And how is it? / Exhausting.
host: The changing rooms are to the left, ladies on the far side. / And the towels? / Warm, and on the shelf.
noble: One forgets that one has shoulders. / Until now? / Until Marguerite stood on them. She calls it massage.
trade: Four crowns for a bath! / It's not a bath, it's a cure. / I can be dirty for nothing.
soldier: I've not been this clean since I was christened. / How does it feel? / Suspicious.
`,
factory: `
craft: Mind your sleeves by that wheel. / I know. / So did Owen.
craft: You have to shout in there. / WHAT? / That's how you know a foundryman. He shouts at supper.
craft: She's pouring at the turn of the hour. Stand clear. / How hot is it? / Hot enough to forget you were there.
craft: Look at that. Not a flaw in it. / What will it be? / A gun, I expect. It could have been a bell.
It never stops, that hammer. / You stop hearing it. / I'd like to stop hearing it before I'm deaf.
trade: They turn out more in a day than my father did in a year. / Better? / More, I said.
`,
museum: `
What is it supposed to be? / It says "Untitled". / They might have thought of something.
sage: That handle is not original. / How can you tell? / I fitted it.
guest: Don't touch it. / I wasn't. / Your finger was on its way.
Look how small the shoes were. / Perhaps they were small people. / Perhaps they only kept the small shoes.
noble: That is my great-great-grandfather. / He looks stern. / He'd just been told what the painting cost.
soldier: Did they really fight in that? / That's the light one. / No wonder they were always kneeling.
`,
glasshouse: `
It's like walking into somebody's mouth. / That's the palms. They like it wet.
sage: That one flowers for a single night. / Which night? / I've missed it nine years running.
farm: All that glass, and they grow things you can't eat. / There's a lemon. / One!
`,
tower: `
How many floors? / Go to the top and count. / I counted to the ninth and sat down.
craft: Steel all the way up. The stone's only clothes. / Will it stand? / Longer than we will.
farm: What do they do up there all day? / Look down, I should think.
`,
mill: `
craft: Wheel's low today. / It wants rain. / Everyone upstream wants the same rain.
farm: How fine can you do it? / Fine as you like. / Fine enough that my wife stops talking about the last lot.
`,
market: `
trade: Fresh this morning! / That fish is looking at me. / That's how you know it's fresh!
How much for the cabbage? / Two. / Two! For that? / It's a good cabbage. / It'd have to be able to sing.
farm>trade: You gave me less last week. / Last week they were bigger. / They're the same onions! They've come back with me!
trade: You break it, you've bought it. / It was cracked already. / It's cracked from people picking it up.
Did you want a bag? / I'll carry it. / It's soup bones. / I'll have the bag.
soldier>trade: I'll take the brown one. / That's a chicken. / I'll take the brown chicken.
noble>trade: And what does one do with this? / It's a sieve, miss. / Yes, but what does one do with it?
trade: He tried to pay with a button. / Did you take it? / It was a nice button.
`,
castle: `
noble: Do stand up straight. They're looking. / They're always looking. / That's why we're always standing.
noble: I have been measured for the same dress three times. / Has it changed? / I have. It's the waiting.
noble: Could one simply walk out of the gate, do you suppose? / And go where? / That is the part I haven't got to.
noble: Whom have they put me beside at dinner? / The ambassador. / The one who breathes? / They all breathe, your highness.
soldier: Her highness is on the battlements again. / Doing what? / Looking at the train.
soldier: Two hundred and six steps. / You've counted? / There's nothing else to do with them.
host: The good silver, not the other silver. / They're the same. / They are not the same, and she'll know.
`,
harbour: `
sea: Three hands short and the tide won't wait. / Take the cook. / I'd rather drown fed.
sea: You splice like a farmer. / I was a farmer. / Then you splice very well.
sea: Where are you bound? / Isenreach, with salt. / Wrap up. The deck'll be white before you see land.
Did you ever want to go out there? / Once. / What happened? / I went.
trade: That crate says "fragile". / I put it down gently. / I heard you put it down from the other quay.
`,
army: `
soldier: Keep the dressing. Eyes front. / My boot's come undone. / Then march round it.
Look at them all. / They look so young. / They are.
soldier: Eat when you can, sleep when you can. / And when can we? / Not now.
`,
hero: `
That's the one. / Who? / Don't point. From the fighting at the road. [you].
They say [you] walked through it without a scratch. / They say that about everyone till they've met them.
soldier: That's [you] over there. / Shorter than I thought. / Everyone is.
`,
feared: `
Don't look round. / Why? / It's [you]. Keep walking.
He's the one who did it. / In the market? / Hush! He's got ears.
soldier: That's him. / You're sure? / Would you like to go and ask?
`,
family: `
How's your mother? / Better. She's complaining again. / Thank heaven.
He's asked for her hand. / And what did she say? / She said she'd need the hand for work, but he could have the rest.
Is that the little one? / That's the middle one. The little one's under the table.
My son wants to work on the railway. / It's good money. / He wants to wave the flag. It isn't the money.
She still sets a place for him. / After all this time? / It's no trouble, she says. It's only a plate.
You've got your father's ears. / I'd rather have had his boat.
We've not spoken since the wedding. / Which wedding? / Ours.
farm: The girl can already reap a straight row. / How old is she? / Eleven. She does it to annoy her brother.
noble: My brother has learned a new piece on the piano. / Is it good? / It's long.
`,
work: `
You look worn out. / I've carried the same stone four times. / Why? / They keep changing their minds.
craft: Pass me the small one. / This? / Smaller. / This? / That's a spoon.
craft: He wants it cheap, quick and strong. / Which will you give him? / Two of them. I've told him to choose.
craft: Good tool, that. / It was my grandfather's. / Same handle? / Third handle, second head. Same axe.
farm: There's a stone in that field that comes up every spring. / Dig it out. / I've dug it out for thirty years. I think it likes me.
trade: Count it again. / I've counted it twice. / And did you get the same? / No.
host: Table by the window wants his bill. / He's not eaten yet. / He's seen the soup.
soldier: What did you do before? / Baker. / Why did you leave? / Early mornings.
sage: I've lost my spectacles. / They're on your head. / Those are the other ones.
holy: The bell rope's fraying. / I could splice it. / Could you? I've been pulling very humbly.
`,
gossip: `
Did you hear about the miller? / Which part? / There are parts?
I'm not one to talk. / No. / But since you ask.
He's bought a new hat. / With what money? / That's exactly what I said.
They were seen by the river. / Together? / Well, she was on one side and he was on the other. But they were looking.
Somebody's been at my plums. / It'll be birds. / Birds don't fold the net back up.
noble: One hears that the Duchess has pawned her pearls. / Those she's wearing? / Look closely. They float.
host: The gentleman in number four hasn't left his room for three days. / Is he ill? / He asked for ink. And ham.
`,
food: `
What's that smell? / Onions. / Is it for anybody? / It's for me. But I'll cut it in two.
She puts nutmeg in it. / In stew? / I didn't say it was right.
Best pie I ever had was in Skeld. / Better than your wife's? / Is she behind me?
host: Taste that. / It wants salt. / It's had salt. / Then it wants a drink with it.
soldier: What is it today? / Grey. / Again? / It was brown on Sunday. That was the gravy.
`,
idle: `
Do you ever think about it? / About what? / All of it. / Not before supper.
My knee says rain. / Your knee said rain all last week. / It was right on Thursday.
I had it in my hand a moment ago. / What? / If I knew that I'd know where to look.
You're standing on my shadow. / Does it hurt? / It's the principle.
When I was your age we walked. / Where to? / Everywhere. That's why nobody went anywhere.
I dreamt I could fly. / Was it nice? / I was late for something.
poor: I had a house once. / What happened to it? / Nothing. It's still there. It's me that moved.
sage: Do you know how old that hill is? / Old? / You've no idea. Nor had I, till I hit it with a hammer.
noble: What do people do in the afternoons? / They work, your highness. / Every afternoon?
sea: Whale off the point this morning. / Big? / I didn't ask it.
holy: I had a man in tears today. / What had he done? / Peeled the onions for the kitchen. But we talked.
` },

// ---- One person alone, half aloud ----
mutter: {
repair: `craft: Easy. Easy... There she sits.|craft: Bit more putty. Never enough putty.|craft: Measure twice. I did measure twice.|Mind the splinters.`,
pit: `craft: In you go. And you. And you.|That wasn't there last week.`,
rain: `{Typical.|Of course it is.} The one day I leave the cloak.|farm: That's it. Drink up, drink up.|soldier: Two more hours. Two more hours.|trade: Not on the wool. Not on the wool!`,
snow: `Cold, cold, cold.|farm: Where did I put that shovel? Under the snow. Naturally.`,
heat: `Shade. Shade would do.|I ought to have been born a fish.`,
fog: `It was here yesterday. A whole street.`,
war: `Please let there be a letter today.|soldier: Left at the mill, right at the ford. If the ford's still there.`,
hungry: `Half today, half tomorrow. Half today...`,
night: `I locked it. Did I lock it?|soldier: Nothing. Nothing. Nothing. Owl.`,
any: `Now, what did I come out for?|Eggs, candles, thread. Eggs, candles... thread.|I should have said... no. No, it was right not to.|Four and four is eight, less two for the cart...|craft: Come on. Come on, you stubborn thing. There.|farm: You're no good, are you? No. You're coming out.|noble: Shoulders back. Chin up. Think of something pleasant.|sage: If that is the root, then this must be... no. No, it's a stain.|trade: Nineteen, twenty, twenty-one. Where's twenty-two?|host: Table two, soup. Table five, patience.|holy: And forgive the man who built this step.|sea: One hand for the ship, one for yourself.|poor: Spare a crust? No? Mind how you go, then.|guest: It must be this way. It was this way on the map.` },

// ---- To the player, in passing ----
greet: {
folk: `{Morning|Good day|Hello there}.|You're not from round here, are you?|{Nice cloak.|That's a fine cloak.} Warm, is it?|Mind the step there.|If you're looking for the market, follow the noise.`,
farm: `{Day to you.|How do.}|Shut the gate behind you, would you?|You've got good boots. You'd be some use in a field.`,
craft: `{Afternoon.|Hello.} Don't touch that, it's hot.|Mind your head.|Looking for work? No? Pity.`,
trade: `Have a look, looking's free!|Something for the road? I've bread, rope, powder.|You've the face of someone who needs a hat.`,
host: `{Welcome.|Good day, and welcome.} Come in, come in.|You look as if you could do with something hot.|Come and sit. It costs nothing to sit.`,
reception: `Good day, and welcome to the Grand Meridian. The pools are through the hall.|Welcome. You'll find towels and changing rooms on your left.|Good evening. Shall I have your boots seen to? They seem to have travelled.`,
soldier: `Move along, now.|{Traveller.|Freeman.}|Keep that thing pointed at the ground and we'll get on.|Quiet today. Keep it that way.`,
noble: `Good day. You may walk with us as far as the gate.|Have you come far? You have the look of the road about you.|How refreshing. Somebody who doesn't bow.`,
sea: `Ahoy. Looking for passage?|Mind the ropes. They bite.`,
holy: `Peace to you.|The door's always open. It's the hinge.`,
sage: `Ah! You wouldn't happen to have seen a small brown notebook?|Don't step there. No, there. Thank you.`,
poor: `Spare a crust, friend?|You've a kind face. Has anyone told you? They will, for a penny.`,
guest: `Excuse me, is this the way to the station?|Isn't it marvellous? I'm writing to everyone about it.` },
greetWhen: {
rain: `{You're drenched!|You'll catch your death.} Get under a roof.|Lovely weather, if you're a duck.`,
snow: `Keep moving, or you'll freeze to the spot.`,
night: `{Late to be out.|You're out late.} Mind how you go.|soldier: Who goes there? Ah. Carry on, then.`,
hurt: `{You're bleeding!|Good God, you're hurt.} Sit down before you fall down.|You want to have that seen to.|soldier: Get that wound bound, before you leave half of yourself on the road.`,
armed: `Could you put that away? There are families here.|Expecting trouble? Or bringing it?|soldier: Weapons away inside the town, if you please.|trade: Buying or robbing? I'd like to know which face to put on.|noble: Must you carry that? We do have people for it.`,
mounted: `That's a handsome animal.|Slow down through here, would you?|farm: He's favouring the near hind. Have a look at that shoe.`,
friend: `[you]! {Good to see you.|There you are.}|It's [you]! Come here, let me shake your hand.|soldier: [you]. It's an honour.|noble: [you]. We had hoped you would come.`,
hated: `We don't want your sort here.|You've got a nerve, coming back.|soldier: I know your face. Give me a reason.`,
flag: `A white flag? Well. That takes some nerve.|soldier: Keep it up where we can see it.`,
crouch: `Have you lost something?|Are you all right down there?|What are you creeping about for?|soldier: I can see you, you know.`,
stare: `Can I help you?|What are you looking at?|Have I got something on my face?|noble: It is customary to speak, or to go away.|soldier: Move along.` },

// ---- With a gun in the face. First words, then as it lasts, then when it is lowered ----
aim: {
timid: `Don't! Please, don't!|Oh God. Oh God, please.|I haven't done anything! Please!|Take it! Take whatever you like!|trade: The money's in the box! Take the box!|noble: Please. My father will pay. Whatever you ask, he'll pay.|farm: I've children. I've three children.`,
steady: `Easy. Easy, now. Put it down.|All right. My hands are here. You can see my hands.|You don't want to do that.|host: Let's all just... stay calm. Nobody needs to be hurt.|holy: If you must, you must. But look at me while you do it.|sage: I'd ask you to consider this carefully.|noble: Lower that. You are speaking to the crown.`,
bold: `Are you out of your mind? Put that down!|Go on, then! In front of everyone!|craft: Point that somewhere else, or I'll bend it round your neck.|sea: I've had bigger things pointed at me. Put it away.|farm: You point that at a man, you'd better know why.|noble: How dare you!`,
soldier: `Lower your weapon! Now!|Drop it! Drop it!|Put it down. I won't ask twice.` },
aimLong: { timid: `Please... please let me go.|I won't tell anyone. I swear it.`, steady: `My arms are getting tired. So are yours.|Whatever it is, we can talk about it.`, bold: `Well? Do it or don't!`, soldier: `Last warning!|To arms! To arms!` },
aimEnd: { timid: `Thank you. Thank you. Oh, thank you.|I need to sit down.|My legs. I can't feel my legs.`, steady: `Good. That's good. Now go.|Don't ever do that to me again.`, bold: `That's what I thought.|You want your head looked at.`, soldier: `Now walk away. Slowly.|Next time I shoot first.` },
gasp: `Look out, he's got a gun!|Somebody fetch the guard!|What is he doing?|He's going to shoot!|soldier: You there! Lower it!`,
shot: `Get down!|Who's shooting?|Inside! Everyone inside!|soldier: Contact! Where did that come from?`,
corpse: `Is he... is he dead?|Somebody help him!|Oh no. No, no, no.|soldier: Man down! Find whoever did this!|holy: Stand back. Let me see him.`,
sky: `Did you see that? They came out of the sky!|Good God. Where did you drop from?|Do you often arrive like that?`,
// Behind a lit window.
indoors: {
evening: `Sit down, it's getting cold. / I'm coming. / You said that when it was hot.|Who's had the last of the butter? / It wasn't me! / I haven't said what happened to it yet.|Elbows. / Grandfather does it! / Grandfather is ninety.|And then the wolf said... / You said it was a bear! / It was dark.`,
war: `Any letter? / Not today. / Tomorrow, then. / Tomorrow. Eat something.|They'll not take him, will they? / He's sixteen. / They took the Marsh boy at sixteen.`,
night: `Are you asleep? / Yes. / I heard something. / So did I. It was you.|Move over. / I am over. / That's the wall. / That's what I'm telling you.`,
rain: `It's coming in again. / Get the pan. / The pan's full. / Then get the other pan.`,
hungry: `Is that all there is? / I've eaten already. / You always say that. / Eat.` },
// ---- Asked directly, with E. Something worth knowing, said the way that person would say it ----
tell: {
repair: `craft: {Panes|Windows}. If it's broken in [realm], I hear of it. Some I get to by noon, some have to wait for the glass.|craft: Stand clear of the ladder, if you would.|If a window breaks here somebody comes. Not always the same day.`,
pit: `craft: Filling in what the guns leave. There's more every year.`,
war: `We're at war with [foe]. Stay off the border unless you've business there.|It's [foe] again. Over [quarrel], they say.|soldier: [foe] is out there, and they don't ask questions. If you must cross, put up a white flag.|farm: They want my grain for the war. I'd sooner they had my mother-in-law.|noble: The war with [foe] concerns [quarrel]. It always does concern something small.|trade: Powder and bandages. That's what sells since [foe] marched.`,
battle: `[winner] beat [loser] in the field. I'd not want to be either of them tonight.|soldier: [loser] broke. [winner] holds the ground, for what it's worth.`,
peace: `Roads are open. You can go as far as [ally] and nobody will stop you.|soldier: No war just now. I sleep with my boots off.`,
hungry: `There's little to eat in [realm]. If you've food to spare, take it to the storehouse.|farm: The harvest failed us. I've nothing to sell, and I'm sorry for it.`,
plenty: `You've come at a good time. The granaries are full.|farm: We've never had such a year. Here, look at the size of that.`,
sick: `Keep away from the crowds. There's [n] of us ill.|holy: Many are sick. If you know your herbs, we would be glad of them.`,
heir: `[ruler] wears the crown now. The bells rang half the night.|noble: [ruler] has inherited. We are all being very careful what we say.`,
unrest: `People are angry here. I'd not mention the crown in a tavern.`,
rain: `Wait it out under a roof. It'll be all puddles by the gate.|farm: Rain's good. Tell that to my knees.|sea: Wet above, wet below. That's all a sailor knows.`,
storm: `Get away from the trees, for heaven's sake.|sea: Nobody sails in this. Ask me tomorrow.`,
snow: `Up on the heights it's to your waist. Keep to the trodden path.|farm: The beasts are in, the wood's in, and I'd be in if I'd any sense.`,
fog: `Go slowly. You can walk off the quay in this and not know it till you're wet.`,
heat: `Keep to the shade and drink. The well's cold.`,
night: `You should find a bed. The inn takes anyone with two crowns.|soldier: Town's asleep. You ought to be.`,
blast: `Something went up, not far from here. My ears are still singing.`,
murder: `Someone's been killed. I'd bar my door if I were you.|soldier: There's been a murder. If you saw anything, now's the time.`,
wreck: `A ship went down. You can see the masts, if the water's clear.`,
train: `The train stops at every station and waits for nobody. You can walk right through it.|Sit on the left. That's the side with the sea.`,
spa: `Change first, then the hot pool, then the cold one. Then you'll want to be left alone.`,
factory: `They pour iron every hour. Watch, but don't stand in the way.`,
museum: `Look as long as you like. Just don't lift anything. The bell is very loud.`,
glasshouse: `The palms are from the south. They'd be dead in a week outside.`,
tower: `Take the lift up. On a clear day you can see the war from there.`,
market: `Everything's got a price, and it's never the first one they say.`,
castle: `noble: You may look at the tapestries. The moths have had the best ones.|soldier: Hands off the silver and you'll have no trouble.`,
any: `There's a skiff west of town. Swim alongside and climb in.|Sleep at the inn and you'll wake to better weather. Sometimes.|South of the Long Meadow it's all jungle. There are tigers. I've seen the scratches.|You can see the whole valley from the ridge above the railway.|farm: The river wheel grinds for anyone who asks. Tell them I sent you, and pay for it yourself.|craft: If it's iron you want, go to the works by the railway. If it's good iron, come to me.|trade: Prices go by who's hungry. Buy where they've plenty, sell where they haven't.|host: Come to the counter if you're hungry. Supper's still warm.|soldier: Keep your blade in its sheath inside the walls and we'll be friends.|noble: Have you seen the valley from the battlements? One forgets how small the war is.|sea: Follow the gulls and you'll find fish. Follow the captain and you'll find a tavern.|holy: Beyond the altar the old road still runs beneath the hills.|sage: Even the stars have tides. I've measured them. Nobody asked me to.|poor: A crust, or a coin, or just a word. I'm not proud.|guest: Have you tried the ferry? You can see the whole bay.` } };
