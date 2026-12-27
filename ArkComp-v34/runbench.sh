set -e
gcc -Iq -O2 bench.c assets.S linux-*.o -lm -o bench
./bench
