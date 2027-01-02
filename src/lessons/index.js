// Every lesson, and which file each topic is in: its pictures are packed by file.
import heart from './heart.js';
import airway from './airway.js';
import medical from './medical.js';
import wounds from './wounds.js';
import bones from './bones.js';
import outdoors from './outdoors.js';
const FILES = { heart, airway, medical, wounds, bones, outdoors };
export const LESSONS = Object.assign({}, ...Object.values(FILES));
export const packOf = (id) => Object.keys(FILES).find((f) => FILES[f][id]);
