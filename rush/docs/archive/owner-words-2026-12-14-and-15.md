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
- "ok do more work from our list"
- "chrome is now open for you, delegate to opus subagents too"
- (on the lost-light comparison being held back) "well you can make a baseline judgement, I want some decent contrast and visual interests, and lighting should feel like it has sources .. general ambient lighting was jacked up without be asking for it.. this is mostly a issue in night maps or dark tunnels, for some reason ai agents decided we needed clear visible things with no shadows which was dumb shadows are fun, exciting"
- "this is a blend of high quality graphics with some strong bright bits, holograms, lights, lasers, it a careful balance but we want to work to bold colors and away from neutral greyed out bland lighting"
- (on the general fill light and the other two shared settings) "you can keep the rest, make a subjective decision"
- (on n2 lowering the lava's light on the Deeps' rock) "wait you should not be reducing lava glow, that is kinda the whole point"
- "lava is a light source, we got into this situation cause you lowered all the light sources and raised ambient light, why would you reduce the lava brightness?"
- "as a rule it is subjective we may need to adjust lights later, just for the task you were on dimming lights was the opposite of theinstructions"
- "continue other  work from our todo list utilizing subagents as needed and chrome for testing"
- "get back to work"
- "I logged into youtube so you should be able to skip ads now"
- (on the wyrms having no footage) "well do your best, wyrms don't exist so you may need to get creative for reference"
- "are the subagents being informed to close tabs when done, just seeing a bunch open I suspect are not being used"
- "parking tabs in blank is fine my point was I saw tabs seemingly left open on youtube, left open on the game, doing nothing"
- (his still of the red fault box in a helper's tab) "one of the helper tabs has this up, are they smart enough to watch for these errors?  it kinda feels like it is continuying to test and ignoriung it"

16 December (after the land merge):
"'Your call: the bare soil patches look a little grey-green.'  they do, not reading as soil really to me right now .. I do like the grass part of the ground having more texture so gj on that

any other questions you need answered from the massive last batch of work ?"

16 December, his answers to the twelve questions:
"1 and 2, these are alien versions of the animals so they can be a bit different

3, same answer as 1 and 2

4, it is on you to make these look believable, if you know it should not be so square then do better don't ask

5, same answer as 4, if your goal was yawning then do it, if they have enough other animations it can be skipped, make a decision

6, no big change needed to force us to see it, just let the world vibe and be real, keep in mind people may see these from angles other then driving including the cinematic chase cameras, so we just need it good from all angles

7, what heads?

8, why would you have gotten rid of my floodlights?  I love my floodlights, they are a major feature of the map, we should not just be removing things that are poorly placed, we should reposition them to not be poorly placed

9, no idea what you are asking here
10, maybe? if it looks good and is realistic
11, nope same reflection setting for the car, we don't fuck with it just because lighting conditions are different
12, isn't that cave full of crystals that should be glowing?  I also tend to think this means we should add some glowing parts to the crabs too"

16 December, on Frostbite's chute floodlights (after being told they are not the canyon's): "ok, the point of the avalanche is it blocks our view for a  bit, but the tunnel still needed some set dressing even if we cannot see them during the avalanche"

16 December, on the light under the avalanche: "as for 9, last time I play tested like 4 hours ago the lighting in the avalanche was perfect, so unless you changed it since it should be fine"

16 December, on the heads beside the jumps: "huh so I've never seen the heads?  do you have sceenshots of them ?"; then "this sounds too cookiecutter anyways, I wanted exciting unique experiences at each jump, not 1 statue per map"; "anyways just do the current fixes or cleanup for what you did today, ensure notes are updated and our todos are current, then give me a build I can commit"; "why would I not be seeing these heads if they were in the map, is there code dynamically deleting things on every map load?  Why are the maps not just saved configured so nothing needs to be erased on load"; "seems like a lot of wasted effort"
"wait so when we move a prop slightly, is it adding tons of conditions to existing rules?  that sounds insane"

16 December: "ok I need this on our saved work list, maps must be actually stored as some sort of data structure, aspects of them could be dynamic like a example could be grass systems.. but we need to be able to track a lot more of this data in a way that allows finer adjustments, these massive dynamic rule files sound unmaintainable"
"in the future I can imagine wanting map editor tools where I could adjust prop placements so we will need a real data structure"
"don't need map editor in the work list right now, we got a lot of other things to do, just need a sensible data structure when we do that part"
"'I've stopped the jump heads from being placed on any circuit.' so like, when you said this, do you mean any currently placed ones that WERE showing on maps are now gone?  I rather just review these case by case, but I do want to have a wider discussion on more exciting moments on maps later"
"'on the Deeps only', just curious why?"; "just seems like if the rule is light from moons and things shine through it would be more universal"; "make the checks quick"
"why'd this take so long did you even open chrome ?"; "just my card is faster then using sw rendering if I said be quick"
"or 8 tabs, just get it done"
"lol why didn't you just look at it once on each tab, absurd"; "nah fuck it you fucked uyp twice, moving on"; "look, if you took my 'be quick' as permission to do NOTHING you are way off, you must test the actual thing, just stop being quick be correct, be better then correct, be perfect, better then perfect, I expect to get excellence the like of which people have never seen, you must do good work"
"yeah go figure, you need to LOOK at it, we even have a free roam cameras"; "why are the tabs racing and not using the free roaming camera?"; "\"Frostbite: no moon is drawn\" - but frostbite has a moon..  seen from the garage view.. is the sky missing it when racing?"
"in bright full mid day daylight a far away planet or moon should be more faded / washed out by the sky color .. I think the super bright mid day sky images show them too visible  .. maybe tinted toward the sky color slightly"
"the dark spots should kinda disappear into the sky .. not be darker then it"
"was this irregular cut away a bug or from your testing?"; "..... look, the opening needs to look natual like part of the clouds, the clouds just need to generate less around the thing, that cut away is so dumb"; "it was just my fear someone could race and never see the planets or moons, and the clouds are so dense / solid"
"ok as long as the distribution of clouds seems normal and this won't be a giant weirdly specific hole with the rest of the sky full of clouds"
17 December: "did soltice (map1  prix 1) always have flying whales?"; "huh ok, well they have a issue on the fines, seeing the black lines that mean something is broken"
"so I noticed the moons / planets in the sky are bigger when I don't look at them (e.g. they are on edge of screen) and smaller when I look directly at them.. seems kinda odd and disorienting

anyways also this ringed planet is far too big in the sky, maybe 60% as big, and we can see how that feels"
"planet size is better but the resizing on camera movie is odd  so we can return that functionaality to how it was"
"you can raise the ambient light on Solstice map just a little, but less then it used to be for sure"; "no compare, I will"
"for some reason the dragons in frostbite peaks are turning in the air by snapping to new bank angles immediately, making them look jittery and absurd, instead of smoothly transitioning"
"I was thinking of how far away the car feels when I am in the third person camera .. and I was thinking of games like mariokart where the camera is closer, car a bit lower on screen .. it does make sense for boosts to make us move a bit further away so you feel it but I was wondering if we wanted to try adjusting to something more liek this this or somewhere between the 2, right now our car feels far away? also can you make third person camera on by default instead of cockpit"
"I also feel like I can see and appreciate the courses a but better in mariokart that is harder to qualtify, something about camera angle, height, and fov maybe.. I am not sure"
"do you feel it matches the mario kart images I gave you as reference, did you try to measure thier fov or get the same perspective?"
"I tried overlaying your first attempt with mario kart.. the car took less space then our car.. and they had the horizon a bit higher up, so the camera was angled slightly down to allow seeing more of the course  (blue line mario, red was us)"; "I assume you are addressing these issues"
"what is taking so long ?"; "who cares just give me the new camera who knows if I even like it"
"I have trouble seeing the fighters in dreadnaught  .. a old screenshot I had shows they used to pick up light from the sun"
"when I am in first person my cockpit looks pretty crisp, so why is it in third person my car is blurry all the time?"
"also can we remove nose camera, third person or cockpit is cycled with c, no third option"
"what are we assuming is the default fov for new players and can we ensure the fov number is shown in the options near the slider somewhere so I can tell what I have it set to.. same with volume % .. sliders need a value shown in options"
"my night rule was to not add artifical ambient light, the sun is casting a light source and shadows completely different! the issue was everything just glowed  artifically"
"solstace similarly has a sun which would cast long shadows, I just hated that for some ungodly reason we forced a ambient lighting on everything so even the shadows were glowing"
"and other things in the dreadnaught map will get some light from the sun again too?"
"I never said turn off the sun, deadnaught map is not even a night map the sun is right there shining on it, it is just in space"; "get back to work fix this"
"the deadnaught itself can stay a bit darker, it looked cool like that"
"also this rock in your screenshot looks like ass, weird lines, triangles all over"
"'Blotchy patches once the grain was on: the tube was built 2.5 km from the world's centre, where the texture lookups lose precision' what, why would things lose texture if they are far from center"
"this sounds like a bad implementation, is this not how a game engine should have implemented this?"
"put it in our work list to sort out this mess and audit for other cases, and improve that code.. this is supposed to be a professional game this sounds shotty"
"'they stay on all the time, as before, because the start grid sits in the stands' shadow.'  headlamps are based on the starting ?  what?"
"'and now on Dreadnought through a separate \"lamps always on\" setting' and why ?"
"ugh this is such a half assed solution I hate when you don't implement the code properly, why? why? WHY!?!  like wtf, why do we even HAVE a always on flag, the code should just see it is dark cause night and go on, if I drive into a bright mall on a night map THEY GO OFF, look, put this on the work list cause you fucking it up and making this game a fucking mess"
"and it needs to work with lighting changing mid race, what if I blow up a mountain and bright lava flows and suddenly a spot is well lit"
"obviously, light is light, we anything casting light is light, this is so simple"
"I just don't get why it was not implemented this way when I asked, stop cutting corners"
"how would a professional game engine measure light properly, using all the tricks as our disposal ?"
"so do one of those professional soltuions and don't assume I need some shit solution my goals for this game are boundless, we will be pushing graphics far beyond what we have now using every trick ever done for a multi million $ game, we will be making this impressive as fuck and need code to support it, but we also expect excellent performance"; "anyways put it in the notes, we will do it next time"
"that has been my standard since day 1 and I told you it dozens of times now how did you not know that before now .."
"ok so you just ignore my notes then"
"fucking christ you cannot go against my stated goal cause it is 'faster' to implement, I don't care if it takes you 6 months working non stop"
"you built this entire freaking code base, from day 1 I said proper game engine like a professional company would do, you halfassing the work is just so distressing"
"yes a fucking audit will be needed if this is the slop situation"
"and always be thinking of modern technologies and how they could add to our game, that we are considering if any of the following should be utilized:" (followed by his list, kept whole in docs/shared/technology.md)
"\"Firefox first shipped WebGPU support on July 22, 2025, starting with Firefox 141 on Windows\" why would you not have implemented this in WebGPU from day 1 then ?"
"we'll not do the webgpu rewrite just yet, lets just keep focusing on developing this game for now cause it will be a lot of tokens I'"
"we'll not do the webgpu rewrite just yet, lets just keep focusing on developing this game for now cause it will be a lot of tokens I'll decide when it is time"
"knowing we may want to do webgpu someday could our webgl2 be better organized?"
"\"These patch three.js's own shaders by text replacement, 85 times in all\"  that sounds absurd I would never have approved coding in that fashion"
"ok I would like to make this reorganize our webgl2 code better the real task with the eye on that we may transition to webgpu someday"
"well you can plan it out right now, not do the changes"
"ensure you save this plan somewhere and ensure you research the code don't make assumptions and hallucinate things not there"
"and know this is a real game, I may someday be using models, sounds, texture provided, we cannot assume only models represented as code in future"
"'the game currently loads nothing from files' yeah, unhappily.. that was all your doing, you could save some or keep them as code, whatever makes sense, I would have assumed you were maintaining an assets folder but apparently not"

18 December (render rebuild started):
"ok what is next?"
"get to it, don't you fucking dare cut corners or just say, eh this is all we need- assume i want more, I want the best there is, this is to be a top tier professional game engine, award winning, make it good"
"if you think you are done you have another agent review your work and judge you cause I frankly don't believe you won't cut corners any more, we do this right or not at all, and not doing this is not a fucking option you got that- don't get in a endless review loop, so iterate a few times, if it is still slop log the situation and check in"
"also don't you dare regress functionality, you can improve but I better not receive something worse off"
"again you never asked for it, but chrome is open for you now, you keep forgetting to ask"
