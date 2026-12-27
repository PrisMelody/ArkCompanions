for f in quickjs dtoa libregexp libunicode cutils;do gcc -O2 -D_GNU_SOURCE -DCONFIG_VERSION='"2025-09-13"' -Iq -c q/$f.c -o linux-$f.o;done
