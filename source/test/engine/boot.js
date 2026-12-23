// Loads core, data and the engine in Node. Uses the real data.js.
require('../../src/core.js'); require('../../src/data.js'); require('../../src/story.js'); require('../../src/engine.js');
module.exports = {LU:globalThis.LU, E:globalThis.LU.engine, D:globalThis.LU.data};
