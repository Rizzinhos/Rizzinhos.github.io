# Rizzinhos portfolio

Static site for [rizzinhos.dev.br](https://rizzinhos.dev.br).

## Files

- `index.html` – content and structure
- `style.css` – look and layout
- `app.js` – star field, ASCII sphere, case-file enhancer

## Declassify a case file

Each case file in `index.html` has a `data-repo` attribute. While it is empty the card shows as CLASSIFIED.
Put the repository there as `owner/name`:

```html
<article class="case reveal" data-repo="Rizzinhos/geoping" data-state="classified">
```

The page then reads the public GitHub API (no key needed), shows the repository description, main language,
stars and last update, and switches the card to DECLASSIFIED. Results are cached in the browser for 6 hours.
