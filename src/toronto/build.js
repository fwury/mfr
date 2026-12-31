// Toronto places: what each looks like. See README.md in this folder. One line per place here, and one in data.js.
import * as nathan from './nathan.js';
import * as nathanrink from './nathanrink.js';
import * as harbour from './harbour.js';
import * as site from './site.js';
import * as subway from './subway.js';
import * as queenwest from './queenwest.js';
import * as greathall from './greathall.js';
import * as kensington from './kensington.js';
import * as bluffs from './bluffs.js';
import * as condo from './condo.js';
import * as rouge from './rouge.js';
import * as library from './library.js';
import * as cathedral from './cathedral.js';
import * as gurdwara from './gurdwara.js';
import * as concerthall from './concerthall.js';

const ALL = { nathan, nathanrink, harbour, site, subway, queenwest, greathall, kensington, bluffs, condo, rouge, library, cathedral, gurdwara, concerthall };
export const TORONTO_BUILD = Object.fromEntries(Object.entries(ALL).map(([k, m]) => [k, m.build]));
export const TORONTO_NEEDS = Object.fromEntries(Object.entries(ALL).map(([k, m]) => [k, m.needs]));
