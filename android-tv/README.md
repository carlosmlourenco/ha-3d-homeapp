# Android TV app

A small app that opens your panel full screen on Android TV or Google TV, with an icon on the home screen. It is a browser that only opens one address: the panel does the rest. It asks for one permission, internet.

## First start

Write the https address of your panel. `tv=1` is added for you. To choose colours, end the address with `?tv=1&palette=b`. If your panel has a login, it appears next. Anyone with the remote can then use every button in the panel, so sign in with an account that is not an administrator.

## Remote

| Key | Does |
|---|---|
| Arrows | Move between buttons |
| OK | Press |
| Back | Closes a question, goes to the first page, then leaves |
| Hold Back | Change the address |

## Build

Needs JDK 17 or newer, Gradle 8.14 and the Android SDK, with `ANDROID_HOME` pointing at it.

```
gradle -p android-tv testDebugUnitTest
gradle -p android-tv assembleRelease
```

Without a key, the release is not signed and a TV refuses it. Make a key once and keep a copy: updates only install over a version signed with the same key.

```
keytool -genkeypair -keystore my-tv.jks -alias tv -keyalg RSA -keysize 3072 -validity 10000
TV_KEYSTORE=/full/path/my-tv.jks TV_KEYSTORE_PASSWORD=... gradle -p android-tv assembleRelease
```

Never add the key to this repository.

## Install

On the TV, turn on developer options and network debugging. From a computer on the same network:

```
adb connect TV-ADDRESS
adb install -r android-tv/app/build/outputs/apk/release/app-release.apk
```

Turn network debugging off again when you finish.
