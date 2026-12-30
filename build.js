// Bundles everything into one offline HTML file: dist/TheInfiniteWorld.html
// Usage: npm install && npm run build
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');

// These are plain scripts that share one scope, so the order matters.
const order = [
  'core',         // constants, noise, terrain height, renderer
  'environment',  // sky, water, clouds, weather
  'world',        // trees, ruins, caves, islands, NPCs, creatures
  'audio',        // sound effects and the pre-rendered music
  'story',        // game state, memory fragments, endings
  'touch',        // mobile controls
  'player',       // character, camera, input, interaction
  'extras',       // sky rings and the guide wisp
  'main',         // quality settings, intro, game loop
];

const three = fs.readFileSync(path.join(root, 'node_modules', 'three', 'build', 'three.min.js'), 'utf8');
const game = order.map(n => read('src', n + '.js')).join('\n');
const html = read('src', 'index.template.html')
  .replace('/*THREE*/', () => three)
  .replace('/*GAME*/', () => game);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'TheInfiniteWorld.html'), html);
console.log('Built dist/TheInfiniteWorld.html (' + Math.round(html.length / 1024) + ' KB)');
