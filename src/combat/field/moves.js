// Catalogue slot is permanent across balancing passes and roster order changes.
// Each entry owns its lifetime, optional material properties, launch and tick.
// Returning true from tick replaces automatic steering for exactly this tick.
import { shore } from "./shore";
import { grove } from "./grove";
import { twins } from "./twins";
import { upland } from "./upland";
import { guardians } from "./guardians";
export const moves = { ...shore, ...grove, ...twins, ...upland, ...guardians };
