// Standalone mock of Win32 z-order and timer calls used in feet.h.
#include <assert.h>
#include <stdio.h>
typedef int HWND;
typedef struct { int unused; } RECT;
enum { HWND_TOP=0,HWND_TOPMOST=-1,WS_EX_TOPMOST=8,GWL_EXSTYLE=-20,GW_HWNDPREV=3,
 SWP_NOMOVE=2,SWP_NOSIZE=1,SWP_NOACTIVATE=16,SWP_NOOWNERZORDER=512 };
static struct {int suppressed;} fs;
static int pet=1,feet=2,bar=3,closing,menuOpen,hidden,always=1,barHeight=48,state=8;
static int above,visible=1,overlap=1,top=1,raises,timers,target;
static int FindWindowW(const void *name,void *unused){return bar;}
static int IsWindowVisible(HWND h){return visible;}
static int GetWindowRect(HWND h,RECT *r){return 1;}
static int IntersectRect(RECT *r,RECT *a,RECT *b){return overlap;}
static int GetWindow(HWND h,int dir){assert(dir==GW_HWNDPREV);return h==feet?9:h==9?above:0;}
static int GetWindowLongPtrW(HWND h,int key){return top?WS_EX_TOPMOST:0;}
static void SetWindowPos(HWND h,HWND to,int x,int y,int w,int height,int flags){
 assert(h==feet&&flags==(SWP_NOMOVE|SWP_NOSIZE|SWP_NOACTIVATE|SWP_NOOWNERZORDER));
 target=to;raises++;above=0;
}
static int SetTimer(HWND h,int id,int interval,void *cb){
 assert(h==pet&&id==3&&interval==500);timers++;return id;
}
static void KillTimer(HWND h,int id){assert(h==pet&&id==3);timers--;}
#include "feet.h"
int main(void){
 above=bar;watchFeet(1);assert(raises==1&&timers==1&&target==HWND_TOP);
 for(int i=0;i<30;i++){watchFeet(1);checkFeet();}
 assert(raises==1&&timers==1);
 above=bar;menuOpen=1;checkFeet();menuOpen=0;
 fs.suppressed=1;checkFeet();fs.suppressed=0;
 overlap=0;checkFeet();overlap=1;
 hidden=1;checkFeet();hidden=0;
 visible=0;checkFeet();visible=1;
 state=0;checkFeet();state=9;
 assert(raises==1);checkFeet();assert(raises==2);
 bar=0;checkFeet();bar=4;above=4;checkFeet();assert(raises==3);
 always=0;watchFeet(1);above=bar;checkFeet();assert(!timers&&raises==3);
 always=1;top=0;watchFeet(1);assert(target==HWND_TOPMOST&&raises==4);
 watchFeet(0);above=bar;checkFeet();assert(!timers&&raises==4);
 puts("Taskbar strip z-order and timer tests passed");
}
