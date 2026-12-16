# The owner's messages, as typed, from the end of 14 December and from 15 December 2026

These were said in the chat after the dated log (`log-2026-12-14.md`) stopped being added to. They are copied exactly, typos
included, in the order he sent them, so that a quotation of his can be checked against a file. Where a message begins with
words in single quotes, he is quoting the assistant back at it. "(image)" means the message came with a screenshot.
Nothing here is an instruction by itself: `../02-owner-rules.md` says which of his words are standing instructions, which
are decisions about one thing, and which are feedback.

## 14 December, late: the old build, the chute's stripes, the avalanche
- "do you have a copy of our html build from the 9th ?"
- "just be very careful you don't get confused and think the old sourse is our current code"
- "where cna I find this html file ?"
- (image) "so whats with these weirdly drawn stripes in the chute, they are messy, squiggly, strange"
- "the avalanche begins to dissipate before we reach the end of the chute, it could start to dissapate a little sooner since
  there are props above the chute to see but while it is active the whiteout conditions are preferred .. just asking us to
  adjust the timing"
- "if you wanted to bring in the whispy snow and keep it at the end that the other build had, we can have that soo start -> [
  my preferred style from old build ] [ transition / dissapate towards whispy from new build for a bit ] [THEN original
  dissapate point from my old build where the avalance starts to reduce and snow storm slowly lessons]"
- "if those lines were snow that whatever agent did this work simply did not understand the astehtic of the game, those blue
  lines on the track were awful"
- "'no painted bands or decorative stripes on road or wall surfaces' not sure if that is a rule, it just made no sense here at
  all, it added nothing narritively and it made this section not fit with the rest of the course"
- "if it WERE to be ice, it needed much better graphics, we've been going for high quality closer to realism feeling for
  textures and surfaces"
- (two images of the old build) "this is the original both during and right as soon as the overhead lets up but there is still
  snow"
- (image) "the current.. feels .. different"
- "like I can see further"
- "and there is less snow"
- (image) "and here is current ocne the top goes, no snow"
- "wait the snow on the whole map was reduced too, the falling snow ?"
- "'Your "current" screenshots were from kaitlyncallow.com…' I don't need those quotes on current or the attitude, I deployed
  the latest before testing, screw off"
- (image) "why is it liek there is multiple cars .. like I am being blurred to have a few overlaid offset.. you can see it in
  screenshot"
- "also just not seeing the snow, are we walking the same thing, the snow particles? there was more in the old build and just
  like nothing in this during the tunnel"
- (image) "you knwo what this blur issue is not snow related"
- (image) "here I am parked, it is like the most fucked up shadow"
- "ok so it was a resolution scale issue? but youy said you changed the snow style too.. if you patched the scale issue would
  that not have been enough ?"
- "I was at 200%"
- "so they would have been far too big on low res settings in the past?"
- "similar quesiton, if someone adjusts the zoom level on your browser does that mess with the game at all?"
- "and you put the snowfflake changes back, just kept the res scale fix?"
- "when I toggle cameras mid race I find there is stutter when it switches to cockpit view, why is that?"
- "I feel like I am well out of the avalanchut a few seconds before the distance fog fades, it is lingering longer then it
  should"

## 14 December, late: headlamps, the ring in the fog
- "the snow seems better I think  an old issue that kinda persists is for some reason the car is being lit up by it's own
  headlights which makes no sense, they should be shining in front of the car, maybe some reflective light coming back but the
  lighting suggests we are projecting light from more center of the car instead of in front"
- (image) "this earlier screenshot shows it"
- "the car should be behind the lgiht, no ?"
- "I always read that scene has the car entered the tunnel, avalanch started, it got darker, and the light part was the cars
  headlights"
- "we really should be able to have headlamps on bright maps what fi I drive through a dark tunnel ?"
- (image) "'The fog is white' your explaination does not explain the bright rings, why is the fog not more uniform if that was
  true?"
- "it is clearly much darker behind the car"
- "ok, and the avalance darkens the tunnel, and if you extend that fog to the camera or something, it makes no sense for it to
  hard cut off and make a line"
- "but like, make it fade"
- "I doubt we have the tokens to do extensive changes here this may be too much to change"
- "'The headlamps switch on by the kind of track section' why are we doing stupid logic by type of track section this
  implementation is terrible and as bad as all the other bad implementation issue you keep making where you attach things to
  tracks that shouldn't be, can't we just have some measure of brightness for a area and it turns on if it is not bright enogh
  ?"
- "like I guess it could be a value stored near or with track segments but not based on the type of segment"
- "cause that makes no sense, it could be a value baked in ? like we calc and store it somehow.. or is runtime fine? what is
  performant? you decide the best path"
- "just make a plan for next time about this"
- "well section based logic is dumb what if I chose to move a thing to suddenly be in a cave, would you edit the rule for that
  seciton and it fucks over every map? think more about this, don't have a narrow view when planning"

## 14 December, end: the documentation, rules against feedback, Firefox, animals
- "is the handoff document good and up to date if I moved to a new chat>"
- "'but it's 3,600 lines, too long for a new chat to read through' why? like why can't a chat just read it I got no limit to
  tokens or time"
- "so you are telling you you wrote a usel;ess handoff document"
- "why not break it up to dif documents and organize it in a folder?"
- "'and it has grown into a dated log of every change' full logs of every change is a dumb way to establish our core goals and
  functionality, why is it a changelog?"
- "you are supposed to be keeping our documentation up to date it is equally there for you as it is for other agents, you are
  dropping the ball BIG TIME here"
- "every time you condense you lose vital context if the documents are neglected you forget, how do you know you did not
  forget thousands of things? fix your documents"
- "'your rules, each once are you absolutely certain these are rules, not just things I said when giving feedback, but rules?"
- "'always debug against Firefox' to be clear I wanted you to reference firefox documentation and uniqu requirements ofr webgl
  instead of just igoring it exists, often you'ds be like oh surprise firefox works different, like why you neglecting such a
  vital part of the web?"
- "it si absurd when I have a issue and you keep saying cannot reproduce, but you just are not even thinking about firefox"
- ""Animals must move as animals" and "crowds must not be humans only" these are rules, you cannot halfass animal animations
  .. you keep giving me animals that are basically statues and it is pissing me off"
- ""Dressing must add to the story" this is a rule, every level needs a narritive and all prop decisions stem from it"
- "honestly like 90% of the animals fail that ruel today you have basically not even tried to do them properly"
- "they may 'move' a little, but look stiff as hell, and not like real animals, you should be finding reference videos and
  doing proper movements, how do animal legs move, how do wings move, stop giving me slop"
- "'One limit you should know: I can't play video. 'find a way you say can't too much and fuck you for it, stop saying can't
  you are just being lazy"
- "you could look at every single frame of a video and check the movement cycles, other ai models are looking at video just
  fine"
- "this is like when you kept saying you can't see changes cause you just blatently refused to load up and look at those maps,
  why you so dimissive latelyt?"
- "ok so work lean = be ABSOLUTELY DOG SHIT AT YOUR JOB now? do better, stop forcing that"
- "there is a balance, you were doing liek 30 min of testing for every change before when it could have been a simple check,
  not full regression checks every time.. when I said lean.. but decided lean meant NEVER CHECK ANYTHING"
- "so were you being lean just now when doing documentation is that how we got arguing so much?"
- "ok you are forbidden from being like that you are useless to me if you cut corners or take cheap paths, why would I want a
  junior dev when I said you are supposed to be a 10x high tier super engineer?"
- "'daytime headlamps I published today switch on in the whiteout' yeah but the headlamps would be hitting the snowy fog so
  visiblity will be bad regardless"
- "car wakes in water is from Rapids"
- "'and I've taken the line out of the rendering file where I'd wrongly put it' like other maps may get water so it is not
  rapids only"

## 15 December
- "we got limitless tokens again, get back to work and cut no corners do your job, and use subagents, and you know I will
  reject work below our quality level .. finish your documentation cleanup in full then get to work on finishing the
  headlight work, the avalanch fixes, then whatever was priority next from our last session"
- "I know this may be confusing but you don't need to explicitly check firefox for every change we do, I need it working in
  chrome too. Just, when we are debugging a issue firefox must immediately be considered"
- "chrome is now open and ready for subagents anytime too"
- "Continue from where you left off."
- "could I get a breakdown of tokens used and processing time for the last batch of work I did with the fable agent, I want to
  understand how I used 50% of ym weekly limit in only 1 hour"
- "'each reading 30–40 KB doc files, eleven reports and the source over and over' were they organizing the documents or was it
  making every helper read all source in full ?"
- "So this could have been managed better?"
- "many helpers at ocne is fine if it is getting work done, I just wanted to know if the helpers were not using tokens
  optimally.. obviously we need them to understand relevant context"
- "ok can you make a plan for improving this, then rework the documents as needed and try to ensure we can be a bit more
  effecient"
- "were the subagents used earlier opus or fable subagents, cause my prior instructions was to use opus subagents"
- "well it can use a fable subagent if a task is complex enough it would need it but opus should be used generally"
- "ic, there is a high likelihood future maps will have other surface types"
- "well, if I define sand I may want to use sand on multiple maps"
- "something broke the main menu car preview at the bottom, there is black outlines around the flame behind the car"
- "same issue inside garage"
- "it also doesn't really feel like it is coming out of the engines like it is rendering behind them somehow"
- "that last screenshot you took in your working record shows the black draw in front of the exhause .. so it is layered wrong, was this fixed and you just never took a screenshot ?"
- "also I assume any fix you do is for all 4 cars, and if this code is shared elsewhere in the game you must verify you didn;t break the other things, like spaceships.. no regression"
- "something wrong here looks like it is drawing overtop / not coming out of them again"
- "why did you not just ask for chrome before working ?"
- "on now"
- "why is the flame for the 3 engine car bouncing in and out seperating from the car making big caps ?"
- "my much older version of the game had the flames like this .. more solid, at some point they were made I guess, nicer?  but they feel like they are bouncing out too far from the car now"
- "like the flame could get longer, but why would the base / origin point have been bouncing away from the car, fire does not do that"
- "'Your old cones were shorter and more solid than these. Do you want the flames shortened' I said they are much too long now"
- "if they are shorter they need to be visible"
- (garage, with a screenshot of the old one) "can you work on reimagining the garage screen?  I feel like it could be much cooler, maybe even be in a futurey garage space (no map rendering in the background), our car spinning on a pedestal .. and I hate how we show the 'selected' car atm, cause it has a weird gradient background that cuts off   .. and the color selection could look better, just completely reimaging it.. for now our only options are cars and colors but maybe someday we do some more customization options.. but streamline it for now we only have those .. also keep the theme, the 4 cars represent the 4 planets who came together for this race"
- "I need to shut down so you will lose chrome, I'll be on a dif pc later"
- "no bs like a world on fire, minimize descriptions.. should the planet out thw window not just be the planet of each car?  whu the mismatcj between that and the planet on the right.. and then the one on the right is redundant"
- "the planets would be dif sizes also some have moons refer to what we did for skys in levelz"
- "the garage room needs alot more stuff should lool spacy and functional, tools, machines, hoses, glowy shit"
- "why planet name top right why not car name"
- "some of those machines better animate a little, subtle, slow.. some lights on, some slow blinks, etc"
- "also this better work for pc but also mobile sizes, phone, tablet, portrait and landscape"
- "why do the car buttons look less vibrant then the car on the pedestal?"
- "also why does the planet in the window for wishbone have a weird strip on it?"
- "is the moon in the firebrand window how we did the moon style in the sky?  e.g. same pattern... it looks too close or too big, something looks off"
- "on my second pc, here is a working folder same as before" / "you also have chrome now"
- "I don't get why you are changing the planet I never tasked you to redesign the planet, just include it.. the planet design was established in the starfall map already"
- "the ringed planet feels a bit too close right now compaired to it's size in the sky when on the planet surface"
- "are you trying to force drawing a atmosphere layer on the panets?  it is making thier shapes less crisp"
- (with a still of the Wishbone window and a line drawn across it) "if I said I wanted to be closer to each planet, in orbit, wanna try?  also it'd be nice if it felt like they were ever so slowly rotating, not perfectly still..  also the big blue planet is massive, like neptune or something, so it can fill the window more kinda like this"
- "the ringed planet is super big and super far so hopefully really slow"
- "clicking garage takes too long to load, add it to the main game loading before menu is shown" / "and can it be cleaned up or optimized to load faster? make suggestions"
- "we are orbiting too fast, and the planet can rotate ever so slowly but we should be stationary, stuff in distance should not move position"
- "the window does not read as a window, it feels like I am looking at a tv or projected screen, make it come accross as more windowy somehow.. maybe rounded corners, some details to read as a space window.. I am not sure how to improve it but something is not making it read correctly"
- "the car turning causes shiney reflections to sparkle and gleam but they are a bit much, tooo much"
- "the pedestal has a rotating light, moving far too fast"
- "also does the ngiht sky have some faint stars?"
- "the window edges look liek they are slowly moving why is a window itself not stationary?"
- "just have us standing perfectly still in the room"
- (of the crane's hook block, with a crop of it) "I don't kow what this is but it just reads as a floating speaker to me, looks odd"
- "remove the car labels from the buttons, move the bit car label top right to bottom right"
- (a card beside the car on the pedestal) "I complained about this ocne already and you did not fix it.. the car here.. see how it is very red why si the small button not the exact same, it looks pale and depressing"
- "to be clear, I would expect the same colors for all examples, score screens, preview in menu, buttons, trophys"
- "also ideally, when racing, would be weird if the car changed color when I got into the actual race.."
- "it does look more like a window but these exaggerated lines can go" / "maybe reduce the white blur at the edges intensity slightly"
- "I hate the transition of the planets when I click between cars it is not good at all, we can try just instant swap for now.. if that doesn't feel right we can try a hyperspace jump ro something"
- "they don't see equal still.. the tires are not glowing in the buttons  but they are in the garage"
- "also the headlamps are dif colors in the button and agrage, I don't get this why is 'car' not defined 1 way in code how we ending up with different colors and shit"
- "ok nm not all the cars have same headlamp color? apparently?" / "I think headlamps can all use the same color for each car"
- "when I do instant swap for planets btw, the stars should change.. they'd have a dif night sky"
- "kinda weird the moons are in the same spots and identical sizes"
- "should the planets not get just slightly dif sizes since we'd orbit from similar but different distances .. small differences"
- "lighting direction feels a bit inconsistent, assuming there is 1 star.. e.g. the earthlike and it's near by ringed planet.. should be lite from similar directions"
- "the new ice planet lighting direction isn't right it feels less like ice being dark on top..  it's moon will need to be a bit more visible I think"
- (naming High Orbit's storm giant) "like hihg orbit is.. high orbit over a planet of some sort" / "Maelor"
- (renaming Pyre) "pyre nees a better name too on the nose," / "Kessra"
- "could we add a faint nebula in the space background of Maelor maybe ?" / "we'd want this in all Maelor maps too"
- "like it could be Maelor High Orbit  instead of just high orbit"
- "loading screen can just be maelor" / "and menu"
- "bit too much nebula"
- "slightly speed up the rotation of the planet we are in orbit off, slightly"
- (menu car, black box round its flame again) "yo we worked on this earlier why is the black outline back on the main menu?"
- "you should have chrome access moving forward but only test things in 1 tab at a time on this laptop for now I am on bettery"
- "why would we cap?  if someone has a 4k monitor they get a 4k game"
- "it would respect our dynamic render, rende scale, all the options we have"
- (Maelor seen from Starfall, free camera) "maelor has a kinda strong dark outline when I look at it .. also I think stars are drawing overtop of it"
- (asked whether hiding the star dust over Maelor is easy) "would that be easily done?"
- "but only where I am seeing planet, if a road is over the planet I'd like to see tgem where to road is"
- (his still of Solstice's ringed planet at night, an arrow at its dark side) "I see stars through planets / moons in the sky"
- "this is while driving"
- (on the list item about the moon) "3 was about the clouds seemingly curving around the moon, there was a weird interaction there"
- "and if some space is cut out near the moon, cut more beyond so it feel normal, moon only looks bizarre"
- "work on some more things from our list when you finish those using subagents too, delegating"
- "so the item was to REMOVE the stupid roofs over the avalanch tunnel and you just lowered them?  what was in the notes"
