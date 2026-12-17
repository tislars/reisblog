# Verbeterpunten (voorstel, 12 december 2026)

✅ = gebouwd (12 december: 3–7, 12–15, 19; 17 december: 2, 9, 16, 17, 18, deel van 1 en 8). De rest staat nog open; zeg welke nummers ik mag oppakken. ★ = mijn aanrader. Omvang: S = klein (< 1 uur), M = middel, L = groot.

## A. Voor lezers (design en UX)

1. ★ **Volgen per mail** (M). `SUBSCRIBE_URL` staat leeg, dus familie moet zelf blijven checken. Voorstel: een gratis RSS-naar-mail-dienst (bijv. Buttondown of follow.it) en de RSS-feed verbeteren: nu staat er alleen de plaatsnaam in, straks inleiding + coverfoto, zodat de mail er goed uitziet. *Van jou nodig: account aanmaken bij de dienst.* RSS-feed met inleiding en cover is klaar (17 december).
2. ✅ ★ **Einde van het nieuwste bericht** (S). Onder het laatste bericht staat nu alleen "Vorige" en "Alle dagen op de kaart". Voorstel: een blokje "Je bent bij! Het volgende bericht komt eraan" met de knop "Volg per mail" (na punt 1) of de live-locatie.
3. ✅ ★ **Deelpreview voor WhatsApp** (M). De homepage heeft geen deelafbeelding, dus een gedeelde link toont geen plaatje. Voorstel: per bericht een gegenereerde deelkaart (coverfoto + titel + "Dag 14 · Cartagena" + mini-wereldbol) en een vaste kaart voor de homepage.
4. ✅ **Deelknop onder elk bericht** (S). Eén knop die op de telefoon het deelmenu opent (WhatsApp enz.) en op de computer de link kopieert.
5. ✅ ★ **"Nieuw"-stipje in de lijst** (S). Berichten die je nog niet gezien hebt sinds je laatste bezoek krijgen een stipje (onthouden op het apparaat, geen account nodig).
6. ✅ **Wereldbol start op het reisgebied** (S/M). Nu zie je bij openen een heel halfrond met de lijn vanaf Nederland en zitten alle 13 berichten in één cluster. Voorstel: startbeeld op Midden- en Zuid-Amerika. Op mobiel valt het clustergetal half achter de rode stip (zie screenshot) en nemen de +/−-knoppen veel ruimte in; die kunnen weg op touchscreens (knijpen werkt al).
7. ✅ **Landgrenzen in de tijdlijn** (S). Een klein markeringsregeltje "→ Colombia" (evt. met vlaggetje) in de lijst op de dag dat jullie de grens over gingen. Maakt de reis in één oogopslag leesbaar.
8. **Geplande route en landvoortgang** (M). Stippellijn naar Ecuador en Peru op de wereldbol en "land 2 van 4" in de kop. *Van jou nodig: de grove route (steden of alleen landen).* "Land 2 van 4" op de homepage is klaar (17 december); de stippellijn nog niet.
9. ✅ **De reis in cijfers** (M). Een strook of pagina met dagen onderweg, km, landen, berichten, foto's en likes. Alles is al bekend in de build.
10. **Reacties zonder GitHub-account** (L). Giscus staat uit en vraagt een GitHub-account, wat familie niet heeft. De likes-Worker kan uitgebreid worden met korte berichtjes onder een bericht (naam + tekst), met goedkeuren via de bestaande admin-pagina.
11. **Kort "Over ons"-blok op de homepage** (S). Wie jullie zijn, waar de reis heen gaat, wanneer jullie terug zijn. *Van jou nodig: een paar zinnen of steekwoorden.*
12. ✅ **Leestijd en aantal foto's** (S). "5 min · 12 foto's" in de kop van een bericht en/of in de lijst.
13. ✅ **404-pagina in huisstijl** (S). Er is nu geen eigen 404; een verkeerde link toont de kale GitHub-pagina.

## B. Beheer van content

14. ✅ ★ **Flickr bereikbaar voor mij** (M, vooral instellingen). Ik kan Flickr nu niet bereiken, daarom gaan berichten vaak in twee rondes ("foto's volgen", daarna foto's). Als `api.flickr.com` in de netwerkinstellingen van deze omgeving komt en de Flickr-sleutel als secret, kan ik: foto's uit een album (bijv. "Dag 15") zelf op opnametijd bij de juiste alinea zetten, een coverfoto voorstellen, en lokaal een echte preview bouwen om te controleren. *Van jou nodig: akkoord; ik vraag de toegang dan via de omgevingsinstellingen aan.*
15. ✅ **Alt-teksten bij foto's** (M, na 14). Foto's zonder Flickr-beschrijving krijgen nu de alt-tekst "Foto". Als ik de foto's kan zien, schrijf ik bij het plaatsen een korte beschrijving (alleen voor schermlezers, geen bijschrift in beeld).
16. ✅ ★ **Offline-melding in het CMS** (S). De melding "Op zee langs de San Blas-eilanden…" staat in `src/config.ts`; alleen ik kan hem aanpassen. Voorstel: net als de live-locatie onder Instellingen in het CMS, zodat je hem zelf vanaf je telefoon aan/uit zet (handig voor bijv. de Amazone of een lange trek).
17. ✅ **Conceptpreview op je telefoon** (M). Concepten zijn nu nergens te zien. Voorstel: concepten ook bouwen op een geheime, niet-geïndexeerde URL (bijv. `/concept/<slug>/`), zodat je een bericht kunt nalezen vóór je `draft` uitzet.
18. ✅ **CMS-preview zoals de site** (M). De voorbeeldweergave in het CMS gebruikt de huisstijl niet en toont Flickr-links als tekst. Voorstel: site-lettertypen en foto's ook in de CMS-preview.
19. ✅ **Opruimen** (S). Het CMS schrijft bij elke bewerking `lat: null` / `lng: null` in de front matter; dat kan eruit blijven. Verder de verouderde `docs/stories` en `docs/design` (oud ontwerp) archiveren of verwijderen.


## C. Uit de audit van 17 december (rapport: `docs/audit-2026-12-17.md`)

Opgelost: canonical-link, inleiding als beschrijving bij delen en in zoekmachines, schermlezerlabel van de Kaart-knop. Nog open:

20. ✅ ★ **Homepage lichter op mobiel** (S, jouw keuze). De homepage laadt ~5 MB, waarvan ~3,9 MB door de inzoom-animatie van de wereldbol (start op zoom 1). Direct op het reisgebied starten, of de animatie pas dichterbij laten beginnen, scheelt het meeste.
21. **Lettertypen zelf hosten** (M). Nu via Google Fonts: ~209 KB per pagina en IP-adressen naar Google (AVG). Kan via @fontsource, dat al voor de deelkaarten gebruikt wordt.
22. **Alt-tekst cover dag 12** (S). Foto `55702136179` heeft nog alt "Foto"; Flickr was tijdens het werk tijdelijk niet bereikbaar.
23. **Kleine toegankelijkheid en SEO** (S). Kaart-knop en legenda binnen een landmark, `lastmod` in de sitemap.
