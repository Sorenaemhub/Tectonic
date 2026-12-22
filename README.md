# Tectonic

[Spil Tectonic](https://sorenaemhub.github.io/Tectonic/) på dansk. Hvert område skal indeholde tallene fra 1 til områdets størrelse. Ens tal må ikke røre hinanden, heller ikke diagonalt.

Under **Nyt spil** kan du vælge niveau og fortsætte tidligere spil. Brug piletaster, 1–5 og Delete, eller tryk på felterne og talknapperne. Noter slår kandidattilstand til og fra.

## Installation

Åbn siden online og vent på **Offline klar**. På iPhone vælger du Del → Føj til hjemmeskærm i Safari. I Chrome på Android vælger du ⋮ → Installér app. Åbn også den installerede app online første gang. Vælg Opdatér, når en ny udgave er klar.

Spil gemmes i IndexedDB i den aktuelle browserprofil. Sletning af browserdata eller lagerpres kan fjerne dem. Brug ét vindue ad gangen. Appen synkroniserer ikke mellem enheder.

## Udvikling

Testet med Node 26.15.1 og Python 3.9.6. Fra projektmappen køres

```sh
npm ci
python3 -m unittest discover -s tools
npm run validate
npm run lint
npm test
npm run build
npm run e2e
npm run preview
```

Brug Chrome lokalt til browsertest. CI bruger Chrome via Playwright. Åbn http://127.0.0.1:4180/Tectonic/ for at teste produktionsudgaven. Bygget danner også Tectonic.html til direkte lokal brug med separat lager. Installation kræver webudgaven. Brug npm run dev til udvikling uden offlinefunktion.

## Opgaver

```sh
python3 tools/generate.py --count-per-level 50 --seed 20261222 --max-attempts 10000 --timeout-per-puzzle 10 --output public/puzzles
python3 tools/validate.py --input public/puzzles
```

Hæv antallet for at tilføje opgaver. Brug en tom outputmappe til reproduktion. Generatoren danner kantforbundne områder, søger efter en løsning og fjerner starttal, så længe løsningen er entydig. Første søgning kasserer kandidater efter 5000 forgreninger. Timeout afbryder kørslen. Kun validerede pakker erstatter biblioteket.

Niveauet er den laveste strategi, som kan fuldføre opgaven. Let bruger entydige kandidater, Middel tilføjer skjulte entydige kandidater, Svær tilføjer par og fælles naboer, og Ekspert kræver søgning. Steps tæller gennemløb og branches tæller afprøvede grene.

## Udgivelse

Vælg GitHub Actions under Settings → Pages. Push til main udgiver dist efter vellykkede tests. Pull requests kører kun test. Se [testrapporten](TEST.md) og [kørslerne på GitHub](https://github.com/Sorenaemhub/Tectonic/actions) for resultater og commit-ID.
