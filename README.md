# Dart

Dart i 3D i webbläsaren, för 2–6 spelare. Spela mot bottar i tre nivåer eller med polare via länk. Den som vinner matchen får revolvern, och den som kommer sist ställs framför tavlan.

## Köra på Render
Web Service, Language Node, Build Command `npm install`, Start Command `npm start`. Inga miljövariabler behövs.

## Köra på egen dator
`npm install` och `npm start`, öppna sedan http://localhost:3000

## Ändra i spelet
Klientkoden ligger i `src/`. Efter en ändring: `npm install --include=dev` och `npm run bundle`. Tester: `npm test`.

## Regler
101, 301 eller 501. Rakt ut eller dubbel ut. Först till 1, 2 eller 3 leg. Reglerna finns i `server/rules.js` och `server/room.js`.

## Tack till
- Figurer och rörelser: Microsoft Rocketbox (MIT), se `LICENS-Rocketbox.txt`
- 3D-motor: three.js (MIT)
- Möbler, växter och ytmaterial: Poly Haven (CC0)
- Typsnitt: Bricolage Grotesque (SIL Open Font License)
