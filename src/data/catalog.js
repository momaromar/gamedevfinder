export const CATEGORIES = [
  { id: 'genre', label: 'Genres & subgenres' },
  { id: 'gameplay', label: 'Gameplay & modes' },
  { id: 'visual', label: 'Visual styles' },
  { id: 'perspective', label: 'Perspectives' },
  { id: 'platform', label: 'Platforms' },
];

const groups = {
  genre: ['Action', 'Action-adventure', 'Adventure', 'Arcade', 'Arena shooter', 'Battle royale', 'Beat ’em up', 'Bullet hell', 'Card battler', 'City builder', 'Cozy', 'Creature collector', 'Deckbuilder', 'Detective', 'Dungeon crawler', 'Educational', 'Escape room', 'Exploration', 'Farming simulation', 'Fighting', 'First-person shooter', 'Fishing', 'Flight simulation', 'Grand strategy', 'Hack and slash', 'Hidden object', 'Horror', 'Idle', 'Immersive sim', 'Interactive fiction', 'Life simulation', 'Management', 'Metroidvania', 'MOBA', 'Music', 'Mystery', 'Narrative adventure', 'Open-world adventure', 'Party', 'Physics puzzle', 'Platformer', 'Point-and-click', 'Puzzle', 'Puzzle platformer', 'Racing', 'Real-time strategy', 'Rhythm', 'Roguelike', 'Roguelite', 'Role-playing', 'Action RPG', 'Japanese RPG', 'Tactical RPG', 'Sandbox survival', 'Shoot ’em up', 'Simulation', 'Social deduction', 'Soulslike', 'Space simulation', 'Sports', 'Stealth', 'Strategy', 'Survival', 'Survival horror', 'Tactical shooter', 'Tower defense', 'Trading simulation', 'Turn-based strategy', 'Vehicle combat', 'Visual novel', 'Walking simulator', 'Word game', 'Automation', 'Colony simulation', 'Cooking', 'Crafting', 'Dating simulation', 'Programming puzzle', 'Roguelike deckbuilder', 'Text adventure'],
  gameplay: ['Single-player', 'Online co-op', 'Local co-op', 'Competitive multiplayer', 'Asynchronous multiplayer', 'Massively multiplayer', 'Split-screen', 'Couch multiplayer', 'Cross-play', 'Turn-based', 'Real-time', 'Sandbox', 'Procedural generation', 'Open world', 'Level-based', 'Story-driven', 'Branching narrative', 'Permadeath', 'Resource management', 'Base building', 'Physics-based', 'User-generated content', 'Speedrunning', 'Short sessions', 'Persistent world', 'Nonviolent'],
  visual: ['Pixel art', 'Low-poly', 'Hand-drawn', 'Hand-painted', 'Stylized 3D', 'Realistic', 'Voxel', 'Cel-shaded', 'Minimalist', 'Retro 3D', 'ASCII', 'Monochrome', 'Watercolor', 'Claymation', 'Paper craft', 'Vector art', 'Neon', 'Stop-motion', 'Pre-rendered', 'Mixed media'],
  perspective: ['First-person', 'Third-person', 'Top-down', 'Isometric', 'Side-scrolling', 'Fixed camera', 'Over-the-shoulder', '2D', '2.5D', '3D', 'Text-based'],
  platform: ['Windows PC', 'macOS', 'Linux', 'Web browser', 'Android', 'iOS', 'Nintendo Switch', 'PlayStation', 'Xbox', 'Steam Deck', 'VR', 'AR', 'Tabletop'],
};

export function tagId(label) {
  return label.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const aliases = {
  'role-playing': ['rpg', 'role playing', 'roleplaying'],
  'action-rpg': ['arpg', 'action role-playing'],
  'japanese-rpg': ['jrpg', 'japanese role-playing'],
  'tactical-rpg': ['trpg', 'tactical role-playing'],
  'first-person-shooter': ['fps'],
  'real-time-strategy': ['rts'],
  'massively-multiplayer': ['mmo', 'mmorpg'],
  'online-co-op': ['coop', 'cooperative', 'co-op'],
  'local-co-op': ['coop', 'cooperative', 'co-op'],
  'windows-pc': ['pc', 'computer', 'desktop'],
  'web-browser': ['html5', 'browser'],
  'vr': ['virtual reality'],
  'ar': ['augmented reality'],
  'moba': ['multiplayer online battle arena'],
};

export const CATALOG = Object.entries(groups).flatMap(([category, labels]) =>
  labels.map(label => ({ id: tagId(label), label, category, aliases: aliases[tagId(label)] || [] }))
);
export const TAGS_BY_ID = Object.fromEntries(CATALOG.map(tag => [tag.id, tag]));
export const ids = (...labels) => labels.map(tagId);
export const ROLES = ['Gameplay programmer', 'Game designer', 'Technical artist', '2D artist', '3D artist', 'Animator', 'Sound designer', 'Composer', 'Writer', 'Level designer', 'Producer', 'QA tester'];
export const ENGINES = ['Unity', 'Unreal Engine', 'Godot', 'GameMaker', 'Bevy', 'RPG Maker', 'Ren’Py', 'Phaser', 'Custom engine'];

export function searchCatalog(query, category = 'all') {
  const normalize = text => text.toLowerCase().replace(/[-’']/g, ' ').replace(/\s+/g, ' ').trim();
  const needle = normalize(query);
  return CATALOG.filter(tag => (category === 'all' || tag.category === category) &&
    [tag.label, ...tag.aliases].some(term => normalize(term).includes(needle)));
}
