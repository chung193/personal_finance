// Run after upgrading @fortawesome/fontawesome-free to sync the offline Android fonts.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const source = new URL("../node_modules/@fortawesome/fontawesome-free/", import.meta.url)
const android = new URL("../../mobile/android/app/src/main/", import.meta.url)
const metadata = require("@fortawesome/fontawesome-free/metadata/icon-families.json")
const catalog = {}
for (const [name, entry] of Object.entries(metadata)) {
    for (const { style } of entry.familyStylesByLicense.free) {
        catalog[`fa-${style}-${name}`] = String.fromCodePoint(parseInt(entry.unicode, 16))
    }
}
mkdirSync(new URL("assets/", android), { recursive: true })
mkdirSync(new URL("res/font/", android), { recursive: true })
for (const font of ["solid-900", "regular-400", "brands-400"]) {
    copyFileSync(new URL(`webfonts/fa-${font}.ttf`, source),
        new URL(`res/font/fa_${font.split("-")[0]}.ttf`, android))
}
copyFileSync(new URL("LICENSE.txt", source), new URL("assets/fontawesome-license.txt", android))
copyFileSync(new URL("LICENSE.txt", source), new URL("../public/fontawesome-license.txt", import.meta.url))
const json = JSON.stringify(catalog, null, 2) + "\n"
writeFileSync(new URL("assets/fontawesome.json", android), json)
writeFileSync(new URL("../src/utils/fontawesome.json", import.meta.url), json)
