# Efekty bossow dla Owlbear Rodeo

Efekty ekranu na zwyklej mapie 2D, pokazywane tylko wybranym graczom:

- **Uderzenie** (1,3 s): obraz zasysa sie do punktu (token albo srodek ekranu), po chwili gwaltownie odbija
  ze zlotym pierscieniem fali i blyskiem.
- **Rybie oko**, **pulsujaca ciemnosc**, **falowanie**: efekty ciagle, wlaczane i wylaczane przez DM-a.

Efekty to lokalne elementy Owlbear (Effect, shader SkSL na warstwie POST_PROCESS), wiec kazdy gracz widzi
tylko swoje. API efektow jest w Owlbear oznaczone jako eksperymentalne.

## Uruchomienie lokalne

```
npm install
npm run dev
```

Serwer: `http://localhost:5175`. W Owlbear: Profile -> Extensions -> Add Custom Extension ->
`http://localhost:5175/manifest.json`, potem wlacz rozszerzenie w pokoju.

## Uzycie

- DM: panel rozszerzenia -> komu (wszyscy albo wybrani), sila, przyciski efektow.
- DM: prawy przycisk na tokenie -> "Efekt: uderzenie".
- Kazdy gracz: "Slabsze efekty ruchu" w panelu (dla osob wrazliwych na ruch obrazu).

## Struktura

- `src/shaders.ts` - shadery SkSL
- `src/effects.ts` - dodawanie, animowanie (czas t) i usuwanie lokalnych efektow
- `src/background.ts` - nasluch stanu i wiadomosci, menu kontekstowe
- `popover.html`, `src/popover.ts` - panel
- `src/shared.ts` - klucze i typy

## GitHub Pages

Workflow `.github/workflows/deploy.yml` buduje rozszerzenie po kazdym pushu na `main`.
W ustawieniach repozytorium: Pages -> Source: GitHub Actions. Manifest:
`https://konradmaciejczyk7-ops.github.io/dnd-atack-effect/manifest.json`
