# Draft course acceptance
Run from the repository root on the feature branch. Only use synthetic or explicitly approved public-cache content.
1. Run npm test.
2. Run node scripts/build-offline-course.mjs --approved-public-assets https://example.invalid (local synthetic fixture only).
3. Run node src/course-preview-server.mjs.
4. Open http://127.0.0.1:8788 in Chromium. Verify lesson navigation, scoring, manifest and icon decoding.
5. Wait for service worker activation, reload, switch DevTools offline and reload again. Verify lessons and practice scoring.
6. Verify unknown URLs and API paths are not served or cached. Check console errors and cache entries.
7. Record browser version, commit, release inventory and actual results. Repeat on mobile HTTPS staging after owner approval.
No production deployment, DNS changes or new infrastructure are authorized by this document. Local public cache headers do not authorize public publication. The preview server is loopback-only and is not a production server.
