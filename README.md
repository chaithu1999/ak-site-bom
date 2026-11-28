# AK Site BOM

Single-page tool for AK Technologies site surveys. Enter rooms, gang boxes, lights and other devices, then download one Excel file with Automation, Lighting, Summary and Quotation sheets.

- `index.html` is the whole app (HTML, CSS and JavaScript in one file, AK logo embedded).
- Data is saved in the browser (localStorage). Use **Backup** and **Restore** to move sites between devices.
- Excel files are built in the browser with ExcelJS (loaded from cdnjs).
- Published as a Claude artifact: https://claude.ai/artifact/6Fp8FKcKbZcjRsehRCChcF (private to the owner unless shared).

## Tests
`tests/` holds the Playwright browser test (`ui-test.js`) and the Excel builder check (`excel-test.js`). Both were written to run against `index.html` with `exceljs` and `playwright` installed.

## v3: online storage and photos
Sites are stored in the artifact's shared online database (team use: Editors can save and add photos; Contributors and Viewers are read-only). Each room and gang box can hold photos (camera or upload), included in a Photos sheet in the Excel. Backup JSON excludes photos. `tests/ui-test.js` runs against a simulated database.
