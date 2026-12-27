#include <assert.h>
#include <stdio.h>
typedef struct {long left,top,right,bottom;} RECT;
#include "fullscreen.h"
int main(void){
 RECT m={0,0,1920,1080};
 assert(coversMonitor(m,m));
 assert(coversMonitor((RECT){-1,0,1921,1080},m));
 assert(coversMonitor((RECT){0,0,3840,1080},m));
 assert(!coversMonitor((RECT){0,0,1920,1032},m));
 assert(!coversMonitor((RECT){0,32,1920,1080},m));
 assert(!coversMonitor((RECT){1920,0,3840,1080},m));
 assert(!coversMonitor((RECT){-1920,0,0,1080},m));
 FullState f={0};
 assert(fullStep(&f,1,1)&&f.suppressed);
 assert(!fullStep(&f,1,0)&&f.suppressed);
 assert(!fullStep(&f,1,1)&&f.suppressed);
 assert(!fullStep(&f,1,0)&&f.suppressed);
 assert(fullStep(&f,1,0)&&!f.suppressed);
 assert(fullStep(&f,1,1)&&fullStep(&f,0,1)&&!f.suppressed);
 assert(!fullStep(&f,0,1)&&!f.suppressed);
 puts("14 checks passed");
}
