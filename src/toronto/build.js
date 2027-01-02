// Toronto places: what each looks like. See README.md in this folder. One line per place here, and one in data.js.
import { freshSheets } from './parts-downtown.js';
import { keepDry } from '../market.js';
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
import * as gym from './gym.js';
import * as climbing from './climbing.js';
import * as foodcourt from './foodcourt.js';
import * as curling from './curling.js';
import * as airport from './airport.js';
import * as aquarium from './aquarium.js';
import * as backyard from './backyard.js';
import * as ballpark from './ballpark.js';
import * as beachesjazz from './beachesjazz.js';
import * as bigonbloor from './bigonbloor.js';
import * as cabbagetown from './cabbagetown.js';
import * as carnival from './carnival.js';
import * as casaloma from './casaloma.js';
import * as cathedral from './cathedral.js';
import * as chinatown from './chinatown.js';
import * as concerthall from './concerthall.js';
import * as cottage from './cottage.js';
import * as danforth from './danforth.js';
import * as distillery from './distillery.js';
import * as dowest from './dowest.js';
import * as eatoncentre from './eatoncentre.js';
import * as exhibition from './exhibition.js';
import * as ferry from './ferry.js';
import * as gerrard from './gerrard.js';
import * as gurdwara from './gurdwara.js';
import * as highpark from './highpark.js';
import * as highway from './highway.js';
import * as library from './library.js';
import * as market from './market.js';
import * as mosque from './mosque.js';
import * as museum from './museum.js';
import * as nuitblanche from './nuitblanche.js';
import * as orchard from './orchard.js';
import * as royalalex from './royalalex.js';
import * as ruralroad from './ruralroad.js';
import * as sankofa from './sankofa.js';
import * as skatepark from './skatepark.js';
import * as stadium from './stadium.js';
import * as streetcar from './streetcar.js';
import * as trainhall from './trainhall.js';
import * as village from './village.js';
import * as winterwoods from './winterwoods.js';
import * as zoo from './zoo.js';

const ALL = {
  nathan,
  nathanrink,
  harbour,
  site,
  subway,
  queenwest,
  greathall,
  kensington,
  bluffs,
  condo,
  rouge,
  gym,
  climbing,
  foodcourt,
  curling,
  airport,
  aquarium,
  backyard,
  ballpark,
  beachesjazz,
  bigonbloor,
  cabbagetown,
  carnival,
  casaloma,
  cathedral,
  chinatown,
  concerthall,
  cottage,
  danforth,
  distillery,
  dowest,
  eatoncentre,
  exhibition,
  ferry,
  gerrard,
  gurdwara,
  highpark,
  highway,
  library,
  market,
  mosque,
  museum,
  nuitblanche,
  orchard,
  royalalex,
  ruralroad,
  sankofa,
  skatepark,
  stadium,
  streetcar,
  trainhall,
  village,
  winterwoods,
  zoo,
};
export const TORONTO_BUILD = Object.fromEntries(Object.entries(ALL).map(([k, m]) => [k, keepDry((...a) => { freshSheets(k); return m.build(...a); })]));
export const TORONTO_NEEDS = Object.fromEntries(Object.entries(ALL).map(([k, m]) => [k, m.needs]));
