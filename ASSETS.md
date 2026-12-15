# Assets and licences

Every visual and sound in this demo is either written in this repository or comes from an openly licensed package. No files from the original reference site are used.

| Asset | Where it comes from | Licence |
| --- | --- | --- |
| Brand name "Lumenra Diagnostics", logo mark, wordmark, favicon | Drawn in code in `src/brand.js` for this project. Placeholder until the client's brand is supplied. | Project's own |
| Category, patient and feature icons | Inline SVG in `src/brand.js`, drawn for this project | Project's own |
| Female and male 3D bodies | Generated at runtime from signed distance functions in `src/procedural.js` | Project's own |
| Organ models (heart, liver, kidneys, thyroid, pancreas, blood cells) | Generated at runtime in `src/procedural.js` | Project's own |
| Lens animation in the report view | Canvas particles drawn in `src/main.js` | Project's own |
| Ambient music | Generated live with the Web Audio API in `src/main.js` | Project's own |
| Background gradients, grain, bokeh | CSS in `src/style.css` | Project's own |
| Plus Jakarta Sans | npm package `@fontsource/plus-jakarta-sans` | SIL Open Font License 1.1 |
| Ubuntu Mono | npm package `@fontsource/ubuntu-mono` | Ubuntu Font Licence 1.0 |
| three.js | npm package `three` | MIT |
| GSAP | npm package `gsap` | GreenSock standard "no charge" licence |

## Sample data

Patient names, report IDs and values in `src/lab-data.js` are invented for the demo. Reference ranges are typical adult ranges for illustration; a real deployment should load each lab's own printed ranges. Suggestions are general lifestyle information framed for discussion with a doctor, and name no medicines or doses.
