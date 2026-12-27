set -e
cc="ziglang/zig cc -target x86_64-windows-gnu -O2 -g0 -DQJS_BUILD -D_GNU_SOURCE -DCONFIG_VERSION=\"2025-09-13\" -Iq"
for f in q/quickjs.c q/dtoa.c q/libregexp.c q/libunicode.c q/cutils.c;do $cc -c $f -o $(basename $f .c).o;done
