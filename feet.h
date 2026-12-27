// Rosmontis: monitor only the click-through strip while seated on the taskbar.
// Timer 3 is independent of frame playback, including a paused pose.
#define FEET_TIMER 3
static int watchingFeet;

static void checkFeet(void){
 if(!watchingFeet || closing || menuOpen || hidden || fs.suppressed ||
    !always || !barHeight || !(state&8) || !IsWindowVisible(feet))return;
 // Explorer can replace this HWND. Never keep it between checks.
 HWND bar=FindWindowW(L"Shell_TrayWnd",NULL);
 RECT a,b,overlap;
 if(!bar || !IsWindowVisible(bar) || !GetWindowRect(bar,&a) ||
    !GetWindowRect(feet,&b) || !IntersectRect(&overlap,&a,&b))return;
 // Bound traversal in case another application reorders windows mid-scan.
 HWND h=feet;
 for(int n=0;n<512;n++){
   h=GetWindow(h,GW_HWNDPREV);
   if(!h || h==feet)return;
   if(h!=bar)continue;
   // A topmost strip can still be below the taskbar. Promote only our
   // own strip, without toggling styles, moving focus or changing Explorer.
   HWND target=(GetWindowLongPtrW(feet,GWL_EXSTYLE)&WS_EX_TOPMOST)?HWND_TOP:HWND_TOPMOST;
   SetWindowPos(feet,target,0,0,0,0,SWP_NOMOVE|SWP_NOSIZE|SWP_NOACTIVATE|SWP_NOOWNERZORDER);
   return;
 }
}
static void watchFeet(int visible){
 int wanted=visible && always && !hidden && !fs.suppressed && !closing;
 if(!wanted){
   if(watchingFeet)KillTimer(pet,FEET_TIMER);
   watchingFeet=0;
 }else if(!watchingFeet){
   watchingFeet=SetTimer(pet,FEET_TIMER,500,NULL)!=0;
   checkFeet();
 }
}
