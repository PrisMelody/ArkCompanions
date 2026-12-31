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
.globl ros72,ros72End,curl72,curl72End,side72,side72End,poses72,poses72End
ros72:
.incbin "av73/front/Ros73.png"
ros72End:
curl72:
.incbin "av73/curl/Curl.png"
curl72End:
side72:
.incbin "av73/HD.png"
side72End:
.balign 4
poses72:
.incbin "poses.bin"
poses72End:
