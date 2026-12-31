// Toronto places: what each looks like. See README.md in this folder. One line per place here, and one in data.js.
import * as nathan from './nathan.js';
import * as nathanrink from './nathanrink.js';
export const TORONTO_BUILD = {
  nathan: nathan.build,
  nathanrink: nathanrink.build,
};
export const TORONTO_NEEDS = {
  nathan: nathan.needs,
  nathanrink: nathanrink.needs,
import * as harbour from './harbour.js';
import * as site from './site.js';
export const TORONTO_BUILD = {
  harbour: harbour.build,
  site: site.build,
};
export const TORONTO_NEEDS = {
  harbour: harbour.needs,
  site: site.needs,
};
