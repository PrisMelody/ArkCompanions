#ifndef ROS_FULLSCREEN_H
#define ROS_FULLSCREEN_H
// Compare physical client coordinates with the monitor, not its work area.
static int coversMonitor(RECT c, RECT m) {
 return c.left<=m.left+2 && c.top<=m.top+2 &&
        c.right>=m.right-2 && c.bottom>=m.bottom-2;
}
// One positive sample hides, two negatives restore to avoid flashing during focus changes.
typedef struct { int suppressed,misses; } FullState;
static int fullStep(FullState *s,int enabled,int full) {
 int old=s->suppressed;
 if(!enabled){s->suppressed=0;s->misses=0;}
 else if(full){s->suppressed=1;s->misses=0;}
 else if(old && ++s->misses>=2){s->suppressed=0;s->misses=0;}
 return old!=s->suppressed;
}
#endif
