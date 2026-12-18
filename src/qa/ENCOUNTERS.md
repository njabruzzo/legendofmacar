# Book I encounter checks

From the repository root, run `node src/qa/encounter-matrix.js --quick` for twenty solo arenas and two complete journeys. Run `node src/qa/encounter-matrix.js > /tmp/macar-results.json` for 480 arenas and six journeys. The commands use only Node and write JSON to standard output. A death, unfinished arena or failed campaign causes a nonzero exit. The smaller regression in `npm test` also checks that the simulator counts escorts out of rune range.

Each floor starts with a fresh solo expedition at the floor’s entry level. The first floor uses the ruby door. The others begin 7.8 metres south of the boss room centre. The simulator follows the first living foe in the encounter, including enemies outside the current aim cone. A fight ends after the last foe dies and outstanding projectiles resolve. The limit is 1,000 ticks of 20 ms. Seeds start at 173 and increase by 67 for each of 24 trials.

- The mixed build advances for 0.36 seconds, spaces attacks by at least 0.92 seconds and switches to melee when focus runs out.
- The Lore build trains up to rank three as points allow, casts on cooldown, waits out rune wards and moves north under the Matron’s mark.
- Both report actual HP lost, awards, elapsed seconds, remaining foes and projectiles. These scripts do not represent human win rates. Compare the same floor, seed and build before and after changing a rule.

The full journeys use the shared campaign test with seeds 482, 22 and 777. They recruit the party, traverse all ten floors, alternate exit types, reload during combat and require seven teeth and seven strikes. The Lore variant trains on arrival. Its route and fighting policy otherwise match the untrained journey.

To replay an individual case, run `node -e "console.log(require('./src/qa/encounter-matrix').fight(9,173,'lore'))"`. Check any unusual result in the browser with the same party, positioning and controls before tuning the encounter.

## Guarded vault journey

Run `node --test src/first-person/VaultJourney.test.js` to take a recruited party through all 52 vaults and the Book I ending on seed 482. The route uses movement, combat, camping and interactions from the campaign test. It reloads after each room search and chest, then checks that the chest stays gone and another search grants no supplies or experience. It uses known map coordinates, so it measures reachability and save continuity without testing human discovery or difficulty.
