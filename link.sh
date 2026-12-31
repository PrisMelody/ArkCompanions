set -e
ziglang/zig rc /fo pet.res pet.rc
# Include the embedded bytes in the assembly cache key on incremental builds.
assetKey=$(awk -F'"' '/^\.incbin/{print $2}' assets.S | xargs sha256sum | sha256sum | cut -c1-32)
unit="embedded-$assetKey.S"
trap 'rm -f "$unit"' EXIT
cat assets.S > "$unit"
echo "// $assetKey" >> "$unit"
ziglang/zig cc -target x86_64-windows-gnu -O2 -s -Iq main.c "$unit" pet.res quickjs.o dtoa.o libregexp.o libunicode.o cutils.o -luser32 -lgdi32 -lshell32 -ldwmapi -Wl,--subsystem,windows -Wl,--stack,8388608 -o Rosmontis37.exe
