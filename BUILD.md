# Rosmontis desktop V35
The Windows x64 build uses Zig 0.13.0 under ./ziglang and Node.js (tested with 24) on Linux. QuickJS 2025-09-13 is included with CONFIG_ATOMICS disabled for this single-threaded build. stb_image is limited to embedded PNGs. The V35 models are embedded. The supplied entry.bin, front.png and side.png can be used directly. To regenerate them after changes to the rig, install @napi-rs/canvas and run node bake.cjs first. No downloads are performed by the application.

Run from this directory in order.

    node generate.cjs
    node tests.cjs
    bash compile.sh
    bash link.sh

Output is Rosmontis35.exe. The portable zip names it Rosmontis.exe. Include Notices.txt with the binary. For Linux CPU rendering and state-machine smoke tests, run bash testbuild.sh then bash test.sh with GCC. This writes PPM frames and icon.raw. The provided pet.ico can be rebuilt using node icon.cjs after that test. The Linux checks do not run the Win32 window manager or DWM code.

V35 uses the system D3D11 runtime and D3DCompiler_47. GPU mode (opt in only) requests a hardware device. The staging copy preserves layered-window per-pixel input. CPU mode uses the software renderer. Run bash runbench.sh after testbuild.sh for the Linux loop benchmark. The log measures process CPU time spent on the engine only. It excludes the Windows message loop, D3D, compositor and presentation. Command IDs 2, 3 and 6 correspond to idle, seated reading and peeking.

Run node seat.cjs for seated input checks. After bash testbuild.sh run the following native tests on Linux.

    gcc -O2 -Iq interaction.c assets.S linux-*.o -lm -o interaction && ./interaction
    gcc -O2 -Iq cold.c assets.S linux-*.o -lm -o cold && ./cold

To check the simulated taskbar (48, 60, 72 and 0 px), run after testbuild.sh

    gcc -O2 -Iq bar.c assets.S linux-*.o -lm -o bar && ./bar

Commands 23 to 25 force taskbar seating. The upper interactive and lower transparent native windows share one bitmap. These tests exercise pose selection, placement, clipping and cached frames but cannot validate shell z-order or Win32 click handling.
V34 introduced a foreground client-area comparison for the primary monitor. No process enumeration or game injection is used. Run gcc fulltest.c -o fulltest && ./fulltest for geometry and debounce tests. Native Windows fullscreen and the tray still require on-device validation.

The entry clip stores 240 indexed meshes, not rendered frames. Command 27 replays the entry and 28 starts the head pat. After bash testbuild.sh run gcc -O2 -Iq combined.c assets.S linux-*.o -lm -o combined && ./combined to test native animation playback, interruption, the click dispatcher and both peek directions.

V35 adds a taskbar strip check in feet.h. Run gcc feet_test.c -o feet_test && ./feet_test for mocked z-order and timer checks. Validate on Windows by switching between all three seated poses, interacting with the taskbar, pausing, returning from fullscreen and disabling Always on Top. Verify clicks pass through the strip.
