# Android app updates

The Android app checks the latest **published, non-prerelease GitHub Release** when it starts and again when the app returns to the foreground (throttled to once per minute). When a newer release is available, it offers to download the APK in-app and open Android's installer. Android requires the user to allow installs from this app when prompted and confirm installation; it does not permit silent installation for an ordinary app.

## Publishing an update

1. Increase `versionCode` in `android/app/build.gradle.kts` (and update `versionName`).
2. Build the signed release APK with `app-release.apk` as its filename.
3. Create a GitHub Release in `chung193/personal_finance` with a tag consisting of `v` followed by the matching integer `versionCode` (for example, `v2`), or a semantic tag matching `versionName` (for example, `v1.1.0`). Integer tags are compared with `versionCode`; semantic tags are compared with the installed `versionName`.
4. Attach the APK as `app-release.apk` (the updater also falls back to the first `.apk` asset if the exact name is missing) and publish the release. Draft and prerelease entries are ignored.

**Repository visibility:** the updater calls the public GitHub Releases API without authentication. `chung193/personal_finance` must be public (or use a public release-only repository and update `RELEASES_API` in `AppUpdates.kt`), otherwise GitHub returns HTTP 404 and the app silently sees no update. Do not embed a GitHub token in the APK.

The release APK must be signed with the same signing key as the installed app or Android will reject the update. The current Gradle release build uses the local debug signing key, so publish from the same signing environment used for the existing installation. For a wider production rollout, configure a permanent private release keystore before distributing updates.

Updates are discovered on app launch and on resume, and require internet access. GitHub API/network failures are ignored so they do not block app startup; diagnostics are logged under logcat tag `AppUpdates`.
