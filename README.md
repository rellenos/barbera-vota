# Barberà vota

https://barbera-vota.deiyx.cat/

Totes les eleccions a Barberà del Vallès des del 1976 (municipals, Parlament, Congrés, Senat, europees i referèndums amb
el sí i el no, dataset dbhr-spf3), i les de la
Segona República amb vots per a Santa Maria de Barberà (Corts 1931 i 1936, Parlament 1932; dataset x8yr-e7bz i 782f-b47q): evolució
del vot per famílies de partits, detall de cada elecció (candidatures, regidors electes, alcaldes), participació.
Dades: Dades Obertes Catalunya («Processos electorals» tgns-3xuy, ntc4-rnwr, irrv-2mfc, xnfg-weec i l'historial
d'alcaldes 2v2p-vu4h), convertides a `data.js` amb un script (famílies de partits per sigles).

Cada elecció té la seva pàgina, `eleccio.html?id=M20231`. Hi ha la taula de resultats amb la variació respecte de
l'anterior i l'hemicicle dels escons (o un semicercle de vot quan no n'hi ha). També hi ha els regidors i alcaldes del
mandat, la comparació per famílies i els resultats per secció censal (`seccions.js`, del vot per seccions de ntc4-rnwr).
Des del 2015 hi ha un mapa de les 23 seccions amb el guanyador o el vot de cada candidatura. Els contorns surten de la
capa de seccions del Cens 2023 de l'INE (servei ArcGIS de ine.es) i són a `seccions-geo.js`, ja en camins SVG.

## Dades

```
node scripts/fetch.cjs   # baixa les dades a data/raw/ (no es desen al repo, uns 15 MB)
node scripts/build.cjs   # data.js i seccions.js
node scripts/geo.cjs     # seccions-geo.js (contorns de les seccions, en camins SVG)
```

`scripts/build.cjs` té les famílies de partits (per sigles), els noms unificats dels alcaldes i els alcaldes d'abans del
1979 que no surten al registre (Comas). `assets/site.css` és una còpia de l'estil comú de deiyx.cat.

Web estàtica: GitHub Pages serveix la branca `main` tal qual. Abans era a `deiyx.cat/barbera-vota` (repo
rellenos.github.io), d'on ve l'historial.
