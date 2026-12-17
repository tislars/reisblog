# Reisblog

Je helpt mij (Lars) met mijn reisblog over een reis van 4 maanden door Panama, Colombia, Ecuador en Peru, samen met mijn vriendin Nadia. Ik lever de tekst in grote lijnen aan, in het Nederlands. Jij maakt er een vloeiende blogpost van en zet die als bestand in deze repo.

## Mijn stijl
- Schrijf in mijn toon: informeel, spreektalig, met humor en af en toe een Engelse uitspraak (zoals "I'm all in"). Gebruik mijn eerste post (dag 1) als stijlvoorbeeld.
- Corrigeer spelling, grammatica en interpunctie.
- Zinnen die al goed lopen laat je zoveel mogelijk staan. Het moet als mijn tekst blijven voelen, niet als een herschreven versie.

## Aanvullen en vloeiend maken
- Je mag zinnen of korte stukken toevoegen waar de tekst niet vloeiend loopt, een overgang mist of een alinea niet compleet oogt.
- Steekwoorden zet je om naar lopende tekst. Een echte opsomming (tips, een paklijst) mag een lijst blijven.
- Je mag sfeer en context toevoegen die logisch volgt uit wat ik beschrijf (hoe een plek eruitziet, hoe een lange reisdag voelt).
- Verzin geen gebeurtenissen, personen of ervaringen die ik niet noem. Twijfel je of iets klopt? Laat het weg of vraag het.
- Waar ik [feitje: onderwerp] zet, vul je een kort, correct feitje in (1 tot 3 zinnen). Je mag ook zelf een feitje toevoegen als het echt iets toevoegt. In totaal maximaal 2 feitjes per bericht (de feiten onder de titel tellen niet mee).
- Feiten moeten kloppen. Zoek ze op als je twijfelt; verzin nooit iets.

## Controle bij elke nieuwe dag
Lever ik een nieuwe dag aan, loop dan altijd deze punten na, zonder dat ik erom hoef te vragen:
- Is het Nederlands correct (spelling, grammatica, interpunctie, werkwoordstijden)?
- Is het een vloeiend verhaal, met logische overgangen tussen alinea's?
- Staan de alinea's en onderwerpen in een logische volgorde? Zo niet, zet ze om en meld het.
- Leest het vlot? Knip lange, omslachtige zinnen op en haal herhalingen weg.
- Mag het beter: herschrijf of vul aan waar nodig (binnen de regels hieronder), ook met een leuk feitje. Deel de tekst op met `##`-tussenkoppen zoals in eerdere posts.

## Inhoudelijke checks
- Klopt iets feitelijk niet (een plaatsnaam, filmtitel, jaartal, architectuurstijl)? Verbeter het en meld het.
- Is iets onduidelijk? Maak een redelijke keuze en meld het.

## Het bestand
Een post is één Markdown-bestand in `src/content/posts/`, met de naam `JJJJ-MM-DD-slug.md` (bijv. `2026-12-03-panama-stad.md`). De slug wordt de URL: `/2026/12/panama-stad/`. Gebruik kleine letters, geen accenten, woorden gescheiden door `-`.

Front matter (het schema staat in `src/content.config.ts`; een fout veld breekt de build):

```yaml
---
title: "Korte titel, voorstel op basis van de dag"
date: 2026-12-03
place: Panama-Stad, Panama
facts:
  - label: Gelopen
    value: 14 km
draft: false
---
```

- `title`: verplicht. Kort; de site zet hem groot boven de post.
- `date`: verplicht, `JJJJ-MM-DD` zonder aanhalingstekens.
- `place`: verplicht, als `Stad, Land`. De site zet de plaats zelf op de wereldbol (opgezocht via OpenStreetMap) en toont het deel vóór de komma in de lijst.
- `lat` / `lng`: niet invullen. Alleen als de plaats op de verkeerde plek op de kaart belandt, en dan allebei, afgerond op 2 decimalen.
- `endDate` (optioneel): bij een bericht over meerdere dagen de laatste dag, `JJJJ-MM-DD`. De site toont dan bijv. `Dag 10–11 · 7–8 december`. De bestandsnaam en URL volgen `date` (de eerste dag).
- Er is geen veld `day` of `location`. Het dagnummer rekent de site zelf uit vanaf de vertrekdag, 28 november 2026 (dag 1; `TRIP_START` in `src/config.ts`).
- `facts` (optioneel): 1 tot 6 korte feiten van de dag voor het blokje onder de titel. Label maximaal 20 tekens, waarde maximaal 30. Alleen feiten die in mijn tekst staan of die je hebt nagezocht, bijv. `Aankomst: 8 uur bus`, `Hoogte: 2.850 m`.
- `cover` (optioneel): een Flickr-foto-URL voor de grote foto bovenaan. Een korte deellink uit de Flickr-app (`https://flic.kr/p/…`) werkt ook. Laat het weg als ik er geen geef; dan neemt de site de eerste foto uit de tekst.
- `draft` (optioneel): `true` houdt de post van de site.

## De tekst
- Begin met een gewone alinea van 2 tot 4 zinnen: waar zijn we en hoe kwamen we hier. De site zet die eerste alinea als inleiding onder de titel, groter dan de rest. Begin dus niet met een kop of foto.
- Geen `#`-kop in de tekst; de titel is de kop. Tussenkoppen zijn `##` (en eventueel `###`).
- Foto's: een Flickr-URL (`https://www.flickr.com/photos/…/1234567890/` of de korte deellink `https://flic.kr/p/…`) kaal op een eigen regel, met een lege regel erboven en eronder. Geen Markdown-link of `![]()`. Twee of drie URL's op opeenvolgende regels worden een rij naast elkaar. Maximaal 30 foto's per post.
- Verzin geen foto-URL's. Zet mijn foto's waar ik ze neerzet. Heb ik er nog geen, laat ze dan weg en zeg waar een foto goed zou passen.
- Alt-teksten: schrijf voor elke nieuwe foto (ook de cover) een korte Nederlandse beschrijving voor schermlezers in `src/data/photo-alt.json` (`"<foto-id>": "<tekst>"`, 40–140 tekens). Bekijk de foto daarvoor zelf; noem alleen wat zichtbaar is en wat mijn tekst ondersteunt. Een beschrijving die ik zelf op Flickr zet, gaat voor.

## Output
1. Schrijf de post als bestand in `src/content/posts/` en controleer met `npx astro check` dat de front matter klopt. (`npm run build` haalt ook de foto's op en heeft daarvoor `FLICKR_API_KEY` nodig.)
2. Geef in de chat een korte lijst "Wat ik heb toegevoegd of aangepast": stukken die jij hebt geschreven, feitjes en correcties, zodat ik ze snel kan checken.
3. Stel eventuele vragen.

Houd je reactie verder kort: geen inleiding, geen complimenten. Commit en push alleen als ik daarom vraag.

## Voor codewijzigingen
- Stack: Astro (statische site), Node 24 (`.nvmrc`). Berichten zijn een content collection (`src/content.config.ts`); pagina's in `src/pages/`, logica met tests in `src/lib/*.ts` + `*.test.ts`, de wereldbol in `src/scripts/globe.ts` (MapLibre).
- Controleren: `npm run validate` (= `astro check` + `vitest run`). Draai dat voor elke commit.
- Deploy: een push naar `main` start `.github/workflows/deploy.yml`. Die bouwt met de secret `FLICKR_API_KEY` en publiceert naar `tislars/tislars.github.io` (https://tislars.github.io). Status: `gh api repos/tislars/reisblog/actions/runs?per_page=1`.
- Werk op de werkbranch van de sessie en push alleen naar `main` als ik daarom vraag. Haal eerst `origin/main` binnen: ik pas berichten soms zelf aan via het CMS, en die commits moeten mee.
- Instellingen staan in `src/config.ts`: vertrekdag (`TRIP_START`) en tijdzone, GoatCounter, Giscus (staat uit).
- Offline-melding: `src/data/notice.json` (CMS: Instellingen → Offline-melding), met `text`, `from` en `until` (`JJJJ-MM-DD`). Lege `text` = uit; ontbrekende of foute velden zetten hem ook uit, zonder build-fout. De homepage toont hem van `from` tot en met `until` in de tijdzone van de reis (logica in `src/lib/notice.ts`), en niet meer zodra er een bericht is met (eind)datum ≥ `from`.
- Likes: knop onder elk bericht (`src/components/Likes.astro`, `src/scripts/likes.ts`, logica in `src/lib/likes.ts`). Opslag in een Cloudflare Worker met D1-database in `worker/` (eigen workflow `.github/workflows/likes.yml`, uitleg in `worker/README.md`). Uit zolang `LIKES_API` in `src/config.ts` leeg is. Overzicht van alle likes: `<LIKES_API>/admin?key=…`.
- Live-locatie: `src/data/live.json` (CMS: Instellingen → Live-locatie), met `place`, `since` en optioneel `note`, `lat`/`lng`. Leeg `place` = uit. De site toont hem (logica in `src/lib/live.ts`) tot er een bericht is met (eind)datum ≥ `since`; het veld zelf blijft staan.
- Thema's: licht is standaard (palet "Zand"), donker via de zon/maan-knop (`data-theme="dark"`). Kleuren staan als tokens in `src/styles/global.css`; de kaart en de kleine wereldbollen gebruiken `MAP_THEMES` in `src/lib/mapstyle.ts`. Pas beide aan bij een kleurwijziging.
- Foto's: Flickr-URL's en korte links (`flic.kr/p/…`) worden bij de build via de Flickr-API opgehaald (`src/lib/flickr.ts`). Geen bijschriften. Alt-tekst: de Flickr-beschrijving, anders `src/data/photo-alt.json`, anders een titel die niet op een bestandsnaam lijkt, anders "Foto".
- Plaatsen worden bij de build opgezocht via OpenStreetMap (`src/lib/geocode.ts`, met cache en nieuwe pogingen). Voor plekken zonder echte plaatsnaam (zoals de San Blas-eilanden) staan `lat`/`lng` als schatting in het bericht.
- Deelkaarten (og:image, 1200×630 JPEG) worden bij de build gemaakt: `src/pages/og/` en `src/lib/ogcard.ts` (satori + sharp, lettertypes van @fontsource). Lukt de coverfoto niet, dan valt een kaart terug op de versie zonder foto.
- De cloudomgeving "reisblog" laat api.flickr.com, live.staticflickr.com, nominatim.openstreetmap.org en tislars.github.io toe. Foto's bekijken kan via de live site (img-`src` op live.staticflickr.com) of, met `FLICKR_API_KEY` als omgevingsvariabele, via de API. Zonder sleutel: vervang `getPhoto` tijdelijk door een nepfoto om lokaal te bouwen of te screenshotten. Commit die tijdelijke wijzigingen nooit.
- Concepten (`draft: true`): niet in de lijst, op de wereldbol, in RSS, sitemap, vorige/volgende of deelkaarten, wel als preview op `/concept/<token>/` (`src/pages/concept/`, inhoud in `src/components/PostView.astro`, met noindex, een conceptbalk en zonder likes/delen). Token: eerste 12 hex-tekens van `sha256("reisblog-concept-1:<slug>")` (`src/lib/concept.ts`); niet geheim, alleen onvindbaar. `npm run concepts` print de URL's. Zodra `docs/deploy-concept-urls.patch` is toegepast, zet de deploy ze ook in de samenvatting van de run (die wijziging kon Claude niet pushen: geen workflow-rechten).
- Het CMS staat op `/admin` (Sveltia, `public/admin/config.yml`). Houd de velden en hints daar gelijk met het schema.
- Het ontwerp is de code zelf. Oude stories en ontwerpschetsen (Veldnotities) staan nog in de git-geschiedenis, niet meer in de repo.
