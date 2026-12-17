# Android app updates

The Android app checks the latest **published, non-prerelease GitHub Release** when it starts. When a newer release is available, it offers to download the APK in-app and open Android's installer. Android requires the user to allow installs from this app when prompted and confirm installation; it does not permit silent installation for an ordinary app.

## Publishing an update

1. Increase `versionCode` in `android/app/build.gradle.kts` (and update `versionName`).
2. Build the signed release APK with `app-release.apk` as its filename.
3. Create a GitHub Release in `chung193/personal_finance` with a tag consisting of `v` followed by the matching integer `versionCode` (for example, `v2`). Semantic tags such as `v1.2.3` are also recognized as version code `1002003`; set Gradle's `versionCode` to that value for subsequent releases.
4. Attach the APK as `app-release.apk` and publish the release.

The release APK must be signed with the same signing key as the installed app or Android will reject the update. The current Gradle release build uses the local debug signing key, so publish from the same signing environment used for the existing installation. For a wider production rollout, configure a permanent private release keystore before distributing updates.

Updates are discovered on app launch and require internet access. GitHub API/network failures are ignored, so they do not block app startup.
