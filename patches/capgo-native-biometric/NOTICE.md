# CUYAX local security backport

This file is the Android `AuthActivity.java` from
`@capgo/capacitor-native-biometric` release 8.3.6, copied without modification
from the upstream project to backport its Android biometric CryptoObject
hardening into the Capacitor 7-compatible 7.6.0 package used by CUYAX.

Upstream source:
https://github.com/Cap-go/capacitor-native-biometric/blob/8.3.6/android/src/main/java/ee/forgr/biometric/AuthActivity.java

Upstream project license: MPL-2.0. The installed npm package retains its own
license and notices under `node_modules/@capgo/capacitor-native-biometric`.

This backport affects Android only. It does not claim to remediate iOS.
