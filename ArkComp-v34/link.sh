set -e
ziglang/zig rc /fo pet.res pet.rc
ziglang/zig cc -target x86_64-windows-gnu -O2 -s -Iq main.c assets.S pet.res quickjs.o dtoa.o libregexp.o libunicode.o cutils.o -luser32 -lgdi32 -lshell32 -ldwmapi -Wl,--subsystem,windows -Wl,--stack,8388608 -o Rosmontis34.exe
