import { ids } from './catalog';

// All people, games, and contact details in this prototype are fictional.
const entries = [
  ['maya', 'Maya Chen', 'Technical artist', '2D artist', 'Godot', 'Unity', 'Vancouver, Canada', '4 years', 'forest', 'Moonlit Grove', 'A little forest. A big adventure.', ['Exploration', 'Hand-painted', 'Single-player'], ['Cozy', 'Adventure', 'Online co-op'], 'I make little worlds you want to get lost in. Looking for a programmer to turn a cozy exploration prototype into our next favorite game.', ['Gameplay programmer', 'Sound designer']],
  ['leo', 'Leo Martínez', 'Gameplay programmer', 'Game designer', 'Unity', 'Godot', 'Austin, USA', '6 years', 'space', 'Orbital Drift', 'One ship. An entire galaxy of possibilities.', ['Roguelite', 'Space simulation', 'Pixel art'], ['Roguelike', 'Deckbuilder', 'Windows PC'], 'Systems thinker, game-jam regular, and enthusiast of satisfying movement. Let’s build something small, strange, and endlessly replayable.', ['2D artist', 'Composer']],
  ['amara', 'Amara Okafor', 'Composer', 'Sound designer', 'Unreal Engine', 'Unity', 'London, UK', '5 years', 'ocean', 'Tides of Memory', 'An underwater journey told through sound.', ['Adventure', 'Story-driven', 'Exploration'], ['Narrative adventure', 'Cozy', 'Hand-drawn'], 'I write music that feels like a place you remember. Looking for a story-led team that treats sound as part of the design.', ['Game designer', 'Writer']],
  ['jin', 'Jin Park', 'Game designer', 'Level designer', 'Unreal Engine', 'Godot', 'Seoul, South Korea', '3 years', 'desert', 'Sand & Signal', 'Find your way through a forgotten world.', ['Puzzle', 'Third-person', 'Low-poly'], ['Puzzle platformer', 'Online co-op', 'Exploration'], 'I love clever mechanics with simple rules. Currently dreaming up a co-op puzzle adventure and looking for a creative partner.', ['Gameplay programmer', '3D artist']],
  ['noor', 'Noor Hassan', 'Writer', 'Game designer', 'Ren’Py', 'Unity', 'Montréal, Canada', '2 years', 'forest', 'Letters at Dusk', 'Every letter opens a different door.', ['Visual novel', 'Branching narrative', 'Hand-drawn'], ['Interactive fiction', 'Mystery', 'Visual novel'], 'Writer of complicated characters and tiny branching worlds. Up for a game jam or a thoughtful narrative collaboration.', ['2D artist', 'Composer']],
  ['elena', 'Elena Rossi', '3D artist', 'Animator', 'Blender', 'Unreal Engine', 'Milan, Italy', '7 years', 'desert', 'Little Monuments', 'Build a home at the end of the world.', ['City builder', 'Stylized 3D', 'Sandbox'], ['Cozy', 'Farming simulation', 'Life simulation'], 'Stylized environments, expressive characters, and a soft spot for tiny houses. Looking for a small team with a clear, kind working rhythm.', ['Gameplay programmer', 'Game designer']],
  ['sam', 'Sam Brooks', 'Gameplay programmer', 'Producer', 'Godot', 'Bevy', 'Bristol, UK', '4 years', 'space', 'Circuit Breakers', 'A factory that refuses to follow the rules.', ['Automation', 'Puzzle', '2D'], ['Automation', 'Colony simulation', 'Linux'], 'I enjoy making complex systems feel friendly. Happy to join a focused hobby project or organize a weekend jam.', ['Technical artist', 'Game designer']],
  ['priya', 'Priya Shah', '2D artist', 'Animator', 'Unity', 'GameMaker', 'Pune, India', '3 years', 'forest', 'Mossbound', 'A pocket-sized quest with a lot of heart.', ['Platformer', 'Pixel art', 'Metroidvania'], ['Metroidvania', 'Action RPG', 'Pixel art'], 'Pixel artist and frame-by-frame animator. I’m looking for a programmer who cares as much about game feel as I do.', ['Gameplay programmer', 'Level designer']],
  ['kai', 'Kai Nakamura', 'Gameplay programmer', 'Technical artist', 'Unreal Engine', 'Unity', 'Tokyo, Japan', '8 years', 'space', 'Neon Ronin', 'Precision movement in a city after dark.', ['Action', 'Stylized 3D', 'Third-person'], ['Action', 'Roguelite', 'Competitive multiplayer'], 'I build responsive combat and tools that help artists shine. Interested in a compact, highly polished action prototype.', ['Animator', '3D artist']],
  ['sofia', 'Sofía Reyes', 'Game designer', 'QA tester', 'Godot', 'RPG Maker', 'Mexico City, Mexico', '1 year', 'ocean', 'Postcards from Nowhere', 'Small stories from a very strange island.', ['Role-playing', 'Exploration', 'Top-down'], ['Cozy', 'Role-playing', 'Turn-based'], 'New to making games, lifelong player. I bring organized playtests, lots of curiosity, and a tiny RPG prototype.', ['Gameplay programmer', 'Writer']],
  ['oliver', 'Oliver Reed', 'Sound designer', 'Composer', 'Unity', 'Unreal Engine', 'Melbourne, Australia', '6 years', 'desert', 'The Last Outpost', 'Listen closely. The desert is alive.', ['Survival horror', 'First-person', 'Realistic'], ['Horror', 'Immersive sim', 'VR'], 'Field recordings, interactive audio, and the occasional haunted synthesizer. Let’s make a world that sounds alive.', ['Game designer', 'Level designer']],
  ['ines', 'Inês Silva', 'Level designer', '3D artist', 'Unreal Engine', 'Godot', 'Porto, Portugal', '4 years', 'forest', 'Between the Pines', 'Follow the trail. Find your own story.', ['Walking simulator', 'Environmental storytelling', 'Exploration'], ['Adventure', 'Puzzle', 'Stylized 3D'], 'I tell stories through spaces. Looking to collaborate on atmospheric exploration games with a strong sense of place.', ['Writer', 'Gameplay programmer']],
  ['ben', 'Ben Carter', 'Producer', 'Game designer', 'Unity', 'Phaser', 'Toronto, Canada', '5 years', 'ocean', 'Pocket Regatta', 'Tiny boats. Big rivalries.', ['Racing', 'Local co-op', 'Mobile'], ['Party', 'Local co-op', 'Web browser'], 'Small scope, clear milestones, good vibes. I help teams finish their games and love making things people play together.', ['Gameplay programmer', '2D artist']],
  ['zara', 'Zara Ali', 'Technical artist', '3D artist', 'Unreal Engine', 'Unity', 'Berlin, Germany', '3 years', 'space', 'Soft Machines', 'A mechanical world with a human heart.', ['Puzzle', 'Low-poly', 'Physics-based'], ['Simulation', 'Sandbox', 'Procedural generation'], 'Shaders, procedural worlds, and weird little experiments. Looking for fellow tinkerers for a playful simulation project.', ['Gameplay programmer', 'Sound designer']],
  ['theo', 'Théo Dubois', 'Gameplay programmer', 'QA tester', 'Godot', 'GameMaker', 'Lyon, France', '2 years', 'desert', 'Dust Dash', 'Just one more run.', ['Platformer', 'Speedrunning', 'Pixel art'], ['Roguelike', 'Platformer', 'Arcade'], 'I like fast iteration and games with one really good mechanic. Available for weekend jams and small hobby projects.', ['2D artist', 'Game designer']],
  ['ada', 'Ada Williams', 'Writer', 'Composer', 'Ren’Py', 'Godot', 'Dublin, Ireland', 'New developer', 'ocean', null, null, [], ['Visual novel', 'Interactive fiction', 'Hand-drawn'], 'Moving from short stories into games. No finished titles yet, but plenty of ideas and a willingness to learn alongside a team.', ['Game designer', '2D artist']],
];

export const developers = entries.map((e, index) => ({
  id: e[0], name: e[1], roles: [e[2], e[3]], engines: e.slice(4, 6).filter(engine => engine !== 'Blender'),
  location: e[6], experience: e[7], theme: e[8], availability: index % 3 === 0 ? '5–10 hours / week' : index % 3 === 1 ? '10–20 hours / week' : 'Weekends',
  madeTagIds: ids(...e[11]).filter(id => !['environmental-storytelling', 'mobile'].includes(id)), wantTagIds: ids(...e[12]),
  bio: e[13], seekingRoles: e[14], collaboration: ['Hobby project', 'Game jam', 'Indie project'][index % 3],
  projects: e[9] ? [{ id: `${e[0]}-project`, title: e[9], description: e[10], url: `https://example.com/games/${e[0]}`, theme: e[8], tagIds: ids(...e[11]).filter(id => !['environmental-storytelling', 'mobile'].includes(id)) }] : [],
  contacts: { email: `${e[0]}@example.com`, discord: `${e[0]}_demo`, portfolio: `https://example.com/creators/${e[0]}` },
}));

export const developerById = Object.fromEntries(developers.map(person => [person.id, person]));

export const initialProfile = {
  id: 'me', name: 'Alex Morgan', bio: 'Gameplay programmer looking for kind, curious people to build a small indie game with. Big fan of exploration, clever systems, and finishing what we start.',
  roles: ['Gameplay programmer'], engines: ['Godot', 'Unity'], location: 'Toronto, Canada', experience: '2 years',
  availability: '5–10 hours / week', collaboration: 'Hobby project', seekingRoles: ['2D artist', 'Game designer'],
  madeTagIds: ids('Platformer', 'Pixel art', 'Single-player'), wantTagIds: ids('Cozy', 'Adventure', 'Online co-op'),
  theme: 'space', projects: [{ id: 'my-first-project', title: 'Small Steps', description: 'A little platformer made over a very caffeinated weekend.', url: 'https://example.com/games/small-steps', theme: 'space', tagIds: ids('Platformer', 'Pixel art') }],
  contacts: { email: 'alex@example.com', discord: 'alex_demo', portfolio: 'https://example.com/creators/alex' },
};

export function createInitialState() {
  return JSON.parse(JSON.stringify({
    version: 1, profile: initialProfile, filters: { roles: [], engines: [], genreIds: [] }, passes: [],
    requests: [
      { id: 'incoming-amara', sender: 'amara', recipient: 'me', pitch: 'Your exploration prototype sounds lovely. I’d love to create an ambient soundtrack for it. Fancy building a small vertical slice together?', status: 'pending', createdAt: '2026-12-03T15:00:00Z' },
      { id: 'incoming-jin', sender: 'jin', recipient: 'me', pitch: 'I have a two-player puzzle concept and think your programming skills would be a great fit. Want to try a weekend prototype?', status: 'pending', createdAt: '2026-12-02T14:00:00Z' },
      { id: 'connection-priya', sender: 'me', recipient: 'priya', pitch: 'I love the animation in Mossbound. Let’s explore a small platformer together!', status: 'accepted', createdAt: '2026-12-01T12:00:00Z' },
    ],
  }));
}
