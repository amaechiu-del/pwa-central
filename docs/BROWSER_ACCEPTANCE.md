# Browser acceptance
Use an isolated checkout of the feature branch. No production changes.
Install the optional test dependency locally: npm install --no-save --package-lock=false playwright
Install Chromium: npx playwright install chromium
Build the synthetic fixture: node scripts/build-offline-course.mjs --approved-public-assets https://example.invalid
Start the preview server in one terminal: node src/course-preview-server.mjs
In another terminal run: node scripts/browser-course-acceptance.mjs
Record the exact commit, browser version and results. The script checks lesson count, question count, correct scoring, explanations, service worker control, offline reload and offline scoring. It does not establish mobile installation or regulatory alignment. No paid browser service is required. Do not commit generated files or node_modules.
