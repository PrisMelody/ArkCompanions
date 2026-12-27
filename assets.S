.section .rodata
.globl code,codeEnd,hd,hdEnd,edge,edgeEnd
code:
.incbin "core.js"
codeEnd:
.byte 0
hd:
.incbin "side.png"
hdEnd:
edge:
.incbin "front.png"
edgeEnd:
.globl skel,skelEnd
skel:
.incbin "model/build_char_391_rosmon.skel"
skelEnd:
.balign 4
.globl entryData,entryEnd
entryData:
.incbin "entry.bin"
entryEnd:
