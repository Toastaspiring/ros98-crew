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
