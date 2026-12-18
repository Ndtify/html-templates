# HTML templates by NDTify

Static demo sites in plain HTML, CSS and JavaScript. No framework, no build step.

| Folder | Demo | Pages |
|---|---|---|
| `nacre-spa` | Nacre Spa, day spa | 7 |
| `serein-spa` | Serein Spa, day spa in fresh, light colours | 7 |
| `lam-dining` | Lam Dining, restaurant | 6 |

## View

Open `index.html` in any folder, or serve the whole project:

```
python3 -m http.server 8000
```

Then go to `http://localhost:8000/serein-spa/`.

## Check

```
node tools/kiem.mjs serein-spa            # every screen size
node tools/kiem.mjs serein-spa --desktop  # desktop only
```

Needs Node 22 or later and Google Chrome. It looks for overflow, broken images and links, unused files, missing tags and script errors.

Names, prices, reviews and contact details in the demos are made up. Forms do not send anything.
