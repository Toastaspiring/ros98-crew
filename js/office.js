// Everything somebody in the office can be and do. The words on the left are those of the game
// (Office/Shared/Config and Office/Server/Crew/Acts); tools/voices/build.py checks that it knows them all.

// how they walk: a name, a hint, studs a second
export const WALKS = {
  Cartoony: ['Bouncy', 'springs in the shoes', 6.2],
  Rthro: ['In a hurry', 'already late', 7.4],
  Toy: ['Toy', 'stiff little legs', 5.8],
  Zombie: ['Half asleep', 'Monday, all week', 4.4],
  Stylish: ['Catwalk', 'people should look', 6.4],
  Elder: ['Old and careful', 'my back!', 4.2],
  Bubbly: ['Full of sugar', 'skips through life', 7.2],
  Superhero: ['Hero', 'chest first', 6.6],
  Astronaut: ['Moon walk', 'hardly any gravity', 5.6],
  Oldschool: ['Classic', 'like Roblox in 2008', 6],
  Ninja: ['Sneaky', 'nobody heard a thing', 6.8],
  Robot: ['Robot', 'left. right. left.', 5.4],
  Levitation: ['Floating', 'feet are for others', 4.8],
  Pirate: ['Pirate', 'the floor is a ship', 6.8],
  Knight: ['Knight', 'in heavy armour', 5.6],
  Werewolf: ['A bit wild', 'it was full moon', 5.8],
};

export const GESTURES = {
  Agree: 'nods a lot', Disagree: 'shakes the head', Shrug: 'shrugs', Point: 'points at things', Haha: 'laughs', Applaud: 'claps',
  Beckon: 'waves you closer', Tilt: 'tilts the head', Shy: 'gets shy', Confused: 'is confused', Bored: 'is bored', Happy: 'is happy',
  Celebrate: 'celebrates', RockOn: 'rocks', KeepingTime: 'grooves', SideToSide: 'steps from side to side', Shuffle: 'shuffles', Louder: 'wants it louder',
  Bodybuilder: 'shows muscles', Greatest: 'is the greatest', Godlike: 'floats in glory', Fashionable: 'poses', FastHands: 'does magic hands', Robot: 'does the robot',
  Sneaky: 'sneaks', Salute: 'salutes', Curtsy: 'curtsies', QuietWaves: 'calms everybody down', Stadium: 'does the stadium wave', Tantrum: 'has a tantrum',
  Dizzy: 'gets dizzy', Cower: 'hides',
};
/** Everything a body can do in a special moment. */
export const MOVES = { Hello: 'waves', HighWave: 'waves with the whole arm', ...GESTURES };
export const GREETINGS = { Hello: 'a normal wave', HighWave: 'a big wave', QuietWaves: 'a slow, calm one', Salute: 'a salute', Curtsy: 'a curtsy', Shy: 'very shy', Point: 'finger guns', RockOn: 'rock on!', Tilt: 'only a nod', Sneaky: 'sneaks away', Beckon: 'come here!' };

// what there is to do, and where
export const PLACES = [
  ['Work', { work: 'Sits at a computer', meeting: 'Goes to meetings', whiteboard: 'Draws on the whiteboard', servers: 'Checks the servers', phone: 'Is on the phone', copy: 'Copies things', front: 'Sits at the reception', shredder: 'Shreds secrets' }],
  ['Kitchen', { coffee: 'Coffee', water: 'Gossip at the water cooler', donuts: 'Donuts', fridge: 'Looks into the fridge', toaster: 'Toast', microwave: 'Microwave', vending: 'Vending machine', stool: 'Sits at the high table' }],
  ['Chill', { sofa: 'Sofa', armchair: 'Armchair', beans: 'Bean bag', arcade: 'Arcade', radio: 'Radio, and dancing', book: 'Reads a book', fish: 'Watches the fish', window: 'Looks out of the window' }],
  ['Around', { roof: 'Up on the roof', walk: 'Walks around', plants: 'Waters the plants', cat: 'Pets the boss', board: 'Reads the pinboard', faces: 'Looks at photocopied faces', wash: 'Washes hands', toilet: 'Toilet' }],
];
export const ACTS = Object.assign({}, ...PLACES.map(([, acts]) => acts));
// how often: never, rarely, normal, often, all the time
export const OFTEN = [0, 0.3, 1, 2.5, 6];
export const HOW_OFTEN = ['never', 'rarely', 'sometimes', 'often', 'all the time'];

export const SHIFTS = {
  early: ['Early bird', 'First one in, first one out.', '7 to 15'],
  day: ['Nine to five', 'A very normal person.', '9 to 17'],
  late: ['Late riser', 'Morning starts at noon.', '12 to 20'],
  night: ['Night owl', 'Comes when the others go home. Best music.', '19 to 4'],
  always: ['Lives here', 'Nobody has ever seen them go home.', 'day and night'],
};

export const APPS = { luau: 'Code', notepad: 'Notes', prompt: 'White text on black', explorer: 'Folders', calculator: 'Calculator', mines: 'Mines', patience: 'Patience', snake: 'Snake' };

export const TRAITS = {
  chatty: ['Talking', 'not before noon', 'hello hello hello', ['silent', 'quiet', '', 'chatty', 'unstoppable']],
  social: ['Other people', 'please go away', 'the more the better', ['shy', 'reserved', '', 'friendly', 'huggable']],
  lazy: ['Breaks', 'what is a break?', 'works between breaks', ['tireless', 'busy', '', 'relaxed', 'gloriously lazy']],
  nerve: ['When the servers burn', 'finishes the coffee', 'runs in circles', ['ice-cold', 'calm', '', 'jumpy', 'easily panicked']],
};

// who speaks for them as long as there is no recording: Roblox's artificial voices
export const ROBOTS = { 1: 'British, male', 2: 'British, female', 3: 'American, male', 4: 'American, female', 5: 'American, male, softer', 6: 'American, female, softer', 7: 'Australian, male', 8: 'Australian, female', 9: 'Old computer', 10: 'Even older computer', 11: 'TV host' };

export const JOBS = ['Senior stapler engineer', 'Vice president of naps', 'Chief button presser', 'Cloud therapist', 'Keyboard dentist', 'Snack logistics', 'Undo specialist', 'Head of being early', 'Printer whisperer', 'Meeting survivor', 'Bug collector', 'Pixel polisher', 'Password forgetter', 'Coffee tester', 'Lift philosopher', 'Assistant to the cat', 'Font police', 'Cable untangler', 'Deadline decorator', 'Sticky note architect', 'Weather in the server room', 'Beige consultant', 'Mouse trainer', 'Spreadsheet poet', 'Professional maybe', 'Inventor of Mondays', 'Donut quality', 'Roof manager', 'Window gazer', 'Loading bar supervisor', 'Head of the other thing', 'Human resource, singular'];

// the scenes: how many lines there should be, how many there may be, and what to think of
export const SCENES = {
  hey: [1, 3, 'Very short. A greeting, a noise, a nickname.'],
  hello: [1, 4, 'Who are you, and what should they know about you?'],
  again: [1, 3, 'You remember them. Are you happy about it?'],
  chat: [3, 10, 'Whatever is on your mind. Opinions, complaints, secrets.'],
  work: [1, 3, 'You talk to yourself, or to the screen.'],
  cat: [1, 2, 'The boss is a cat. What do you think of him?'],
  melt: [1, 3, 'Fire! Do you scream, give orders, or make tea?'],
  bye: [1, 2, 'The last thing you say before the lift closes.'],
};
export const ORDER = Object.keys(SCENES);

// ------------------------------------------------------------------ moments: when something certain happens
// with whom, and what can happen then
export const WHO = { player: 'a player', friend: 'a certain player', anycrew: 'a colleague', crew: 'a certain colleague', boss: 'the boss', me: 'nobody (I am alone)' };
const PLAYER = { talk: 'talks to me', near: 'comes close', join: 'comes into the office', wave: 'waves at me', dance: 'dances near me', laugh: 'laughs next to me', cheer: 'cheers', chair: 'wants my chair' };
const PASSES = { near: 'walks by' };
export const EVENTS = { player: PLAYER, friend: PLAYER, anycrew: PASSES, crew: PASSES, boss: PASSES, me: { do: 'am there' } };
export const TIMES = { any: 'at any time', morning: 'in the morning', noon: 'around noon', afternoon: 'in the afternoon', evening: 'in the evening', night: 'at night', start: 'right after I arrived', end: 'just before I go home', fire: 'while the servers burn' };
export const DAYS = { any: 'on any day', monday: 'on a Monday', friday: 'on a Friday', weekend: 'at the weekend', december: 'in December', halloween: 'on Halloween', newyear: "on New Year's Eve", date: 'on a certain date' };
export const ODDS = { always: 'every time', often: 'mostly', rare: 'now and then', once: 'only once per visit' };
export const PLACE = {
  work: 'at a computer', meeting: 'in a meeting', whiteboard: 'at the whiteboard', servers: 'in the server room', phone: 'on the phone', copy: 'at the copier', front: 'at the reception', shredder: 'at the shredder',
  coffee: 'at the coffee machine', water: 'at the water cooler', donuts: 'at the donuts', fridge: 'at the fridge', toaster: 'at the toaster', microwave: 'at the microwave', vending: 'at the vending machine', stool: 'at the high table',
  sofa: 'on the sofa', armchair: 'in the armchair', beans: 'in the bean bag', arcade: 'at the arcade', radio: 'at the radio', book: 'at the bookshelf', fish: 'at the fish tank', window: 'at the window',
  roof: 'on the roof', walk: 'on the way somewhere', plants: 'at the plants', cat: 'next to the boss', board: 'at the pinboard', faces: 'at the wall of faces', wash: 'at the sink', toilet: 'on the toilet',
};
export const MOMENTS = 14; // so many at most

// to steal from
export const IDEAS = [
  { who: 'player', on: 'talk', time: 'night', lines: ['You are still here, too? Nobody tells us to go home. I like it.', 'At night the printer hums a different song.'] },
  { who: 'player', on: 'chair', lines: ['Take it. It was judging me anyway.'] },
  { who: 'player', on: 'talk', at: 'roof', time: 'evening', lines: ['Shh. The sun is going down. They draw it again every day.'] },
  { who: 'player', on: 'dance', move: 'KeepingTime', lines: ['Finally! Somebody who understands the assignment.'] },
  { who: 'player', on: 'near', at: 'toilet', lines: ['There is a door. It is a very good door.'] },
  { who: 'player', on: 'talk', time: 'fire', move: 'Shrug', lines: ['It is fine. How are you, though?'] },
  { who: 'player', on: 'talk', day: 'friday', lines: ['It is Friday. Whatever it is, it can wait until it is not my problem.'] },
  { who: 'player', on: 'join', time: 'morning', move: 'HighWave', lines: ['Good morning! You are the first one who smiled.'] },
  { who: 'player', on: 'laugh', move: 'Confused', lines: ['Was it my hair? Be honest.'] },
  { who: 'boss', on: 'near', move: 'Salute', lines: ['Good morning, sir. You look fluffy today, sir.'] },
  { who: 'boss', on: 'near', at: 'work', lines: ['Not the keyboard. Please, sir. Not the keyb... asdfghjkl.'] },
  { who: 'anycrew', on: 'near', time: 'morning', at: 'coffee', lines: ['Do not speak. Not yet.'] },
  { who: 'anycrew', on: 'near', time: 'end', lines: ['See you tomorrow! Unless one of us wins something.'] },
  { who: 'me', on: 'do', at: 'microwave', lines: ['Three... two... one... Why is it always cold in the middle?'] },
  { who: 'me', on: 'do', at: 'window', time: 'night', lines: ['One light over there. Somebody else is working late. Hello, stranger.'] },
  { who: 'me', on: 'do', time: 'end', lines: ['Lights, keys, dignity. All there.'] },
];
// conversations: 0 is you, 1 is the other one
export const TALKS = [
  { at: 'donuts', lines: [[0, 'Was that the last donut?'], [1, 'What donut?'], [0, 'You have sugar on your nose.'], [1, 'That is my nose.']] },
  { at: 'coffee', time: 'morning', lines: [[0, 'Do not speak. Not yet.'], [1, 'I said nothing.'], [0, 'You were thinking loudly.']] },
  { at: 'toaster', lines: [[0, 'Are you talking to the toaster?'], [1, 'No. It was talking to me.'], [0, 'What does it want?'], [1, 'Bread. It is always bread.']] },
  { at: 'copy', lines: [[1, 'Is it broken again?'], [0, 'It is not broken. It is resting.'], [1, 'I also need to rest.'], [0, 'Get in line.']] },
  { at: 'roof', time: 'evening', lines: [[0, 'Do you think somebody draws all of this?'], [1, 'Then they gave me the wrong hair.'], [0, 'I think they were in a hurry.']] },
  { at: 'window', time: 'night', lines: [[0, 'Everybody went home.'], [1, 'Finally. Shall we turn up the radio?'], [0, 'I was hoping you would say that.']] },
  { at: 'servers', lines: [[0, 'Is it supposed to blink like that?'], [1, 'Which one?'], [0, 'All of them.'], [1, 'Then yes.']] },
  { at: 'fish', lines: [[0, 'He is looking at me.'], [1, 'He is a fish.'], [0, 'He knows what I did.'], [1, 'What did you do?'], [0, 'Nothing. He is a fish.']] },
];
export const TALK = 8; // lines in a conversation, at most
