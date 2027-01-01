# Beaconfall

An original single-player feudal conquest game for the browser. Six houses each hold one beacon on the isle of Skerrane. Light all six in your colours to win.

Take lands, raise a host, fight field battles, besiege keeps, raid by night and ride in the tilt. It works with keyboard, mouse or touch, and saves in your browser.

## Play

Open `index.html` in a browser. There is nothing to install or build. Fonts come from Google Fonts, with fallbacks when offline.

## Options

- Rival lords: Gentle, Fair or Ruthless. This changes their income, skill, how often they attack and how tough keep guards are.
- Your keep: a random one of the six each war.
- Isle: Small (14 lands), Medium (18) or Large (25). There are always six keeps.

## Tactics

| Tactic | Beats | Loses to |
|---|---|---|
| Charge | Turn the flank, engines | Hold the line |
| Hold the line | Charge | Turn the flank |
| Turn the flank | Hold the line | Charge |
| Loose engines | None | Charge |

## Siege shots

| Shot | Aim for | Effect |
|---|---|---|
| Boulder | The wall | Knocks down one of six courses; each standing course gives defenders 12% |
| Firepot | The yard | Kills about an eighth of the defenders |
| Wasp jar | The yard | Takes 8 points off the defenders' strength bonus, up to 40 |

## Skills

| Skill | Used in | Effect |
|---|---|---|
| Command | Field battles | Each point adds 10% of base damage |
| Lance | Tilts | Steadier lance and a larger dead-centre spot |
| Blade | Raids and rescues | More damage per hit |

## Files

- `index.html`: page, map, court actions and events
- `rules.js`: map, economy, combat maths and rival lords (no DOM)
- `scenes.js`: battle, siege, raid and tilt scenes, art and sound
- `rules.test.js`: rules check, run with `node rules.test.js`

## Release

Push a version tag and GitHub Actions tests the game, then deploys it to GitHub Pages:

```
git tag 1.1
git push origin 1.1
```
