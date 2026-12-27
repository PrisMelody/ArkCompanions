const fs=require('fs'),a=fs.readFileSync('icon.raw'),h=Buffer.alloc(62),n=128;
h.writeUInt16LE(1,2);h.writeUInt16LE(1,4);h[6]=h[7]=n;h[10]=1;h[12]=32;h.writeUInt32LE(n*n*4+n*n/8+40,14);h.writeUInt32LE(22,18);h[22]=40;h[26]=n;h.writeUInt32LE(n*2,30);h[34]=1;h[36]=32
let b=Buffer.alloc(n*n*4+n*n/8);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let i=4*(y*160+x+9),j=4*((n-1-y)*n+x);for(let k=0;k<3;k++)b[j+k]=Math.min(255,a[i+k]*255/(a[i+3]||1));b[j+3]=a[i+3]}
fs.writeFileSync('pet.ico',Buffer.concat([h,b]))
