#!/bin/bash
# Construye descargas/Dados-Android.apk.
# Ubuntu: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
# Uso: CLAVE=ruta/dados.jks CLAVE_PASS=... ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
: "${CLAVE:?ruta del almacén de claves}" "${CLAVE_PASS:?contraseña del almacén}"
export CLAVE_PASS
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
WEB=../..
OUT=$(mktemp -d); trap 'rm -rf "$OUT"' EXIT
mkdir -p "$OUT/assets/dados" "$OUT/gen" "$OUT/cls"
cp ../index.html "$OUT/assets/dados/"
cp $WEB/lilita-one-latin-400-normal.woff2 $WEB/nunito-latin-800-normal.woff2 "$OUT/assets/"
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d "$OUT/cls" src/com/salado/dados/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$OUT/classes.dex" "$OUT/cls"
aapt package -f -M AndroidManifest.xml -S res -A "$OUT/assets" -I $JAR -F "$OUT/a.apk"
(cd "$OUT" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$OUT/a.apk" "$OUT/b.apk"
apksigner sign --ks "$CLAVE" --ks-pass env:CLAVE_PASS --out "$OUT/c.apk" "$OUT/b.apk"
mv "$OUT/c.apk" $WEB/descargas/Dados-Android.apk
