#define COBJMACROS
#define UNICODE
#define _UNICODE
#undef _WIN32_WINNT
#define _WIN32_WINNT 0x0A00
#include <windows.h>
#include <shellapi.h>
#include <dwmapi.h>
#include "engine.h"
#define TRAY (WM_APP+1)
static HWND pet,docked,feet;
static int floorY,barHeight;
static RECT area;
static HDC dc;static HBITMAP bmp;static HGDIOBJ original;
static NOTIFYICONDATAW tray;
static UINT taskbarCreated;
static int dragging,menuOpen,state,zoom=100,hidden,always=1,closing;
static ULONGLONG then;
static double dpi;
static UINT timerPeriod;
#include "fullscreen.h"
static FullState fs;
static int autoHide=1;
static int hz=24;
#include "feet.h"
static void schedule(void){
 UINT next=hidden||fs.suppressed||((state&1)&&!docked)?0:(state&16)?16:dragging||(state&4)?33:(state&1)?180:1000/hz;
 if(next==timerPeriod)return;
 KillTimer(pet,1);timerPeriod=next;if(next)SetTimer(pet,1,next,NULL);
}
static int allocateSurface(int w,int h){
 if(W==w&&H==h&&pixels)return 1;
 BITMAPINFO bi={0};bi.bmiHeader.biSize=sizeof(BITMAPINFOHEADER);bi.bmiHeader.biWidth=w;bi.bmiHeader.biHeight=-h;
 bi.bmiHeader.biPlanes=1;bi.bmiHeader.biBitCount=32;bi.bmiHeader.biCompression=BI_RGB;
 if(bmp){SelectObject(dc,original);DeleteObject(bmp);}
 W=w;H=h;bmp=CreateDIBSection(dc,&bi,DIB_RGB_COLORS,(void**)&pixels,NULL,0);if(!bmp)return 0;
 original=SelectObject(dc,bmp);return 1;
}
static void resizePet(){
 watchFeet(0);
 if(feet)ShowWindow(feet,SW_HIDE);
 SystemParametersInfoW(SPI_GETWORKAREA,0,&area,0);SW=area.right-area.left;floorY=area.bottom-area.top;
 MONITORINFO mi={.cbSize=sizeof mi};
 POINT origin={0,0};
 barHeight=0;
 if(GetMonitorInfoW(MonitorFromPoint(origin,MONITOR_DEFAULTTOPRIMARY),&mi)){
  int bottom=mi.rcMonitor.bottom-area.bottom;
  if(bottom>=12)barHeight=bottom;
 }
 SH=floorY+barHeight;
 dpi=GetDpiForSystem()/96.;docked=NULL;dragging=0;ReleaseCapture();
 call("resize",SW,floorY,dpi*zoom/100,barHeight,0,0);
}
static int bounds(HWND h,RECT *r){
 if(h==feet||h==pet||!IsWindowVisible(h)||IsIconic(h)||IsZoomed(h)||GetWindowLongPtrW(h,GWL_EXSTYLE)&WS_EX_TOOLWINDOW)return 0;
 DWORD cloak=0;DwmGetWindowAttribute(h,DWMWA_CLOAKED,&cloak,sizeof cloak);if(cloak)return 0;
 if(FAILED(DwmGetWindowAttribute(h,DWMWA_EXTENDED_FRAME_BOUNDS,r,sizeof *r))&&!GetWindowRect(h,r))return 0;
 OffsetRect(r,-area.left,-area.top);
 r->left=high(0,r->left);r->right=low(SW,r->right);
 return r->right-r->left>130*dpi&&r->bottom-r->top>75*dpi&&r->top>185*dpi*zoom/100&&r->top<floorY-36*dpi;
}
typedef struct{int x,y;HWND h;RECT r;} Target;
static BOOL CALLBACK findTop(HWND h,LPARAM arg){
 Target*t=(Target*)arg;RECT r;if(!bounds(h,&r))return TRUE;
 if(t->x>=r.left&&t->x<=r.right){
 if(abs(t->y-r.top)<48*dpi){t->h=h;t->r=r;return FALSE;}
 if(t->y>r.top&&t->y<r.bottom)return FALSE;
 }return TRUE;
}
// Geometry of the last submitted bitmap. All hook callbacks run on our UI thread.
// Never evaluate QuickJS or rebuild the image from a location notification.
static HWINEVENTHOOK moveHook;
static HWND tracked,painted;
static RECT paintedBox;
static POINT paintedAt;
static double ratio,edgeInset;
static int queuedMove;
#define FOLLOW_NOW (WM_APP+36)
static void CALLBACK moved(HWINEVENTHOOK hook,DWORD event,HWND h,LONG obj,LONG child,DWORD thread,DWORD ms){
 if(h!=docked||!h||obj!=OBJID_WINDOW||child!=CHILDID_SELF||queuedMove||closing)return;
 queuedMove=PostMessageW(pet,FOLLOW_NOW,0,0);
}
static void trackDock(void){
 if(tracked==docked)return;
 if(moveHook)UnhookWinEvent(moveHook);
 moveHook=NULL;painted=NULL;tracked=docked;
 if(docked){
  DWORD pid=0,tid=GetWindowThreadProcessId(docked,&pid);
  if(tid)moveHook=SetWinEventHook(EVENT_OBJECT_LOCATIONCHANGE,EVENT_OBJECT_LOCATIONCHANGE,
    NULL,moved,pid,tid,WINEVENT_OUTOFCONTEXT|WINEVENT_SKIPOWNPROCESS);
 }
}
static double anchorX(RECT r){
 double width=r.right-r.left,inset=fmin(edgeInset,width*.2);
 return r.left+fmax(inset,fmin(width-inset,width*ratio));
}
static double motionMs(void){
 LARGE_INTEGER t,f;QueryPerformanceFrequency(&f);QueryPerformanceCounter(&t);
 return t.QuadPart*1000.0/f.QuadPart;
}
static POINT latestPoint(int sample){
 RECT r;POINT pt=paintedAt;
 if(painted&&painted==docked&&bounds(docked,&r)){
  if(sample)call("sampleMotion",anchorX(r),r.top,motionMs(),0,0,0);
  pt.x+=(LONG)lround(anchorX(r)-anchorX(paintedBox));
  pt.y+=r.top-paintedBox.top;
 }
 return pt;
}
static void fastMove(void){
 queuedMove=0;
 if(!painted||painted!=docked||closing||hidden||menuOpen||dragging||fs.suppressed)return;
 POINT pt=latestPoint(1);
 SetWindowPos(pet,NULL,pt.x,pt.y,0,0,SWP_NOZORDER|SWP_NOACTIVATE|SWP_NOSIZE|SWP_NOOWNERZORDER);
}
static void input(int i){
 POINT p;GetCursorPos(&p);Target t={p.x-area.left,p.y-area.top,NULL,{0}};
 if(i==3&&t.y<floorY)EnumWindows(findTop,(LPARAM)&t);
 int attached=call("mouse",i,t.x,t.y,t.r.left,t.r.right,t.r.top);
 if(attached){
  docked=t.h;painted=NULL;ratio=(t.x-t.r.left)/(double)(t.r.right-t.r.left);
  edgeInset=35*fmin(.54*dpi*zoom/100,fmin(floorY/510.,SW/450.));
  trackDock();
 }
}
static void display(){
 if(hidden||fs.suppressed||menuOpen||closing)return;
 RECT r={0};trackDock();
 if(docked){if(!bounds(docked,&r))r.top=0;
 static RECT lastDock;
 if((state&1)&&r.top&&EqualRect(&r,&lastDock)&&GetTickCount64()-then>100)return;
 lastDock=r;
 if(!call("follow",r.left,r.right,r.top,motionMs(),0,0)){docked=NULL;trackDock();}}
 ULONGLONG now=GetTickCount64();double dt=fmin(.15,(now-then)*.001);then=now;
 state=call("frame",dt,0,0,0,0,0);
 schedule();
 if(*errorMsg||!pixels){closing=1;MessageBoxA(NULL,errorMsg,"Rosmontis",MB_ICONERROR);DestroyWindow(pet);return;}
 POINT dest={area.left+X,area.top+Y},source={0,0};SIZE size={W,high(1,low(H,floorY-Y))};
 painted=dragging?NULL:docked;paintedBox=r;paintedAt=dest;
 if(painted)dest=latestPoint(0);
 BLENDFUNCTION bf={AC_SRC_OVER,0,255,AC_SRC_ALPHA};
 // Only the portion above the taskbar receives mouse events. The
 // remaining scanlines are presented by a non-activating transparent HWND.
 if(feet&&barHeight&&(state&8)&&H>size.cy){
   POINT below={dest.x,area.bottom},start={0,size.cy};
   SIZE strip={W,low(H-size.cy,barHeight)};
   if(UpdateLayeredWindow(feet,NULL,&below,&strip,dc,&start,0,&bf,ULW_ALPHA)){
     if(!IsWindowVisible(feet))ShowWindow(feet,SW_SHOWNOACTIVATE);
   }else ShowWindow(feet,SW_HIDE);
 }else if(feet&&IsWindowVisible(feet))ShowWindow(feet,SW_HIDE);
 watchFeet(IsWindowVisible(feet));
 if(!UpdateLayeredWindow(pet,NULL,&dest,&size,dc,&source,0,&bf,ULW_ALPHA))snprintf(errorMsg,sizeof errorMsg,"UpdateLayeredWindow: %lu",GetLastError());
}
static int foregroundFull(void){
 HWND h=GetForegroundWindow();
 if(!h || h==pet || h==feet || h==GetDesktopWindow() || h==GetShellWindow() ||
    IsIconic(h) || !IsWindowVisible(h))return 0;
 wchar_t cls[128]={0};
 GetClassNameW(h,cls,128);
 if(!lstrcmpW(cls,L"WorkerW") || !lstrcmpW(cls,L"Progman") ||
    !lstrcmpW(cls,L"Shell_TrayWnd") || !lstrcmpW(cls,L"Shell_SecondaryTrayWnd"))return 0;
 DWORD cloak=0;
 DwmGetWindowAttribute(h,DWMWA_CLOAKED,&cloak,sizeof cloak);
 if(cloak)return 0;
 RECT r;POINT o={0,0};MONITORINFO mi={.cbSize=sizeof mi};
 if(!GetMonitorInfoW(MonitorFromPoint(o,MONITOR_DEFAULTTOPRIMARY),&mi) ||
    !GetClientRect(h,&r)||!ClientToScreen(h,&o))return 0;
 OffsetRect(&r,o.x,o.y);
 return coversMonitor(r,mi.rcMonitor);
}
static void syncVisible(void){
 then=GetTickCount64();
 if(hidden||fs.suppressed){
   if(dragging){dragging=0;input(3);ReleaseCapture();}
   watchFeet(0);
   ShowWindow(feet,SW_HIDE);
   ShowWindow(pet,SW_HIDE);
 }else{
   display();
   if(!closing)ShowWindow(pet,SW_SHOWNOACTIVATE);
 }
 if(!closing)schedule();
}
static void pollFull(void){
 if(!closing&&!menuOpen&&fullStep(&fs,autoHide,autoHide&&foregroundFull()))syncVisible();
}
static void watchFull(void){
 KillTimer(pet,2);
 if(autoHide&&!hidden)SetTimer(pet,2,350,NULL);
}
static void menu(){
 if(menuOpen||dragging)return;
 menuOpen=1;HMENU m=CreatePopupMenu();
 #define item(i,label) AppendMenuW(m,MF_STRING,i,L##label)
 #define sep() AppendMenuW(m,MF_SEPARATOR,0,NULL)
 item(27,"重新出场");item(28,"摸摸头");sep();item(11,"自由活动");item(1,"行走");item(2,"站定");item(12,"正面站立");sep();
 HMENU sit=CreatePopupMenu();
 AppendMenuW(sit,MF_STRING,23,L"正坐阅读");
 AppendMenuW(sit,MF_STRING,24,L"阅读打盹");
 AppendMenuW(sit,MF_STRING,25,L"侧坐");
 AppendMenuW(m,MF_POPUP,(UINT_PTR)sit,barHeight?L"坐到任务栏上":L"坐到工作区下沿");
 item(3,"坐下阅读");item(4,"阅读打盹");item(5,"侧坐");item(13,"抬头 / 低头");item(8,"正侧切换");sep();
 HMENU rest=CreatePopupMenu();
 AppendMenuW(rest,MF_STRING,30,L"正面睡熟");
 AppendMenuW(rest,MF_STRING,31,L"抱膝 A");
 AppendMenuW(rest,MF_STRING,32,L"抱膝 B");
 AppendMenuW(rest,MF_STRING,33,L"抱膝收腿");
 AppendMenuW(rest,MF_STRING,34,L"侧卧");
 AppendMenuW(rest,MF_STRING,35,L"侧身放松");
 AppendMenuW(m,MF_POPUP,(UINT_PTR)rest,L"休息动作");
 item(6,"左侧探身");item(7,"右侧探身");sep();
 HMENU sizes=CreatePopupMenu();for(int i=75;i<=150;i+=25){wchar_t label[32];swprintf(label,32,L"%d%%",i);AppendMenuW(sizes,MF_STRING|(zoom==i?MF_CHECKED:0),i,label);}
 AppendMenuW(m,MF_POPUP,(UINT_PTR)sizes,L"大小（返回任务栏）");
 wchar_t info[140];
 if(failedGPU)swprintf(info,140,L"CPU 回退 · 0x%08X",(unsigned)gpuError);
 else swprintf(info,140,L"%ls · 缓存 %.1f MiB · 命中 %d 帧",gp.dev?L"Direct3D 11":L"CPU",cacheBytes/1048576.,cacheHits);
 AppendMenuW(m,MF_STRING|MF_GRAYED,0,info);
 item(22,"省电待机（12 帧）");if(hz==12)CheckMenuItem(m,22,MF_CHECKED);
 item(20,"GPU 加速（可能唤醒独显）");item(21,"缓存循环动作");
 if(wantGPU&&!failedGPU)CheckMenuItem(m,20,MF_CHECKED);
 if(cacheOn)CheckMenuItem(m,21,MF_CHECKED);
 sep();
 item(26,"主屏全屏时自动隐藏");if(autoHide)CheckMenuItem(m,26,MF_CHECKED);
 item(17,"保持置顶");item(10,"暂停");item(18,"隐藏");item(9,"回到任务栏");sep();item(19,"退出迷迭香");
 if(hidden)ModifyMenuW(m,18,MF_BYCOMMAND|MF_STRING,18,L"显示");
 if(state&1)ModifyMenuW(m,10,MF_BYCOMMAND|MF_STRING,10,L"继续");
 if(always)CheckMenuItem(m,17,MF_CHECKED);if(state&2)CheckMenuItem(m,11,MF_CHECKED);
 POINT pt;GetCursorPos(&pt);SetForegroundWindow(pet);
 int i=TrackPopupMenu(m,TPM_RIGHTBUTTON|TPM_RETURNCMD|TPM_NONOTIFY,pt.x,pt.y,0,pet,NULL);
 PostMessageW(pet,WM_NULL,0,0);DestroyMenu(m);menuOpen=0;then=GetTickCount64();
 if(i==19){DestroyWindow(pet);return;}
 if(i==22){hz=hz==12?24:12;call("changeRate",hz,0,0,0,0,0);schedule();}
 else if(i==20){wantGPU=failedGPU||!wantGPU;failedGPU=0;gpuError=0;freeGPU();flushLoop();}
 else if(i==21){cacheOn=!cacheOn;flushLoop();}
 else if(i==26){autoHide=!autoHide;watchFull();pollFull();}
 else if(i==18){hidden=!hidden;watchFull();pollFull();syncVisible();}
 else if(i==17){always=!always;if(feet)SetWindowPos(feet,always?HWND_TOPMOST:HWND_NOTOPMOST,0,0,0,0,SWP_NOSIZE|SWP_NOMOVE|SWP_NOACTIVATE);SetWindowPos(pet,always?HWND_TOPMOST:HWND_NOTOPMOST,0,0,0,0,SWP_NOSIZE|SWP_NOMOVE|SWP_NOACTIVATE);}
 else if(i>=75){zoom=i;resizePet();}
 else if(i){if(hidden){hidden=0;watchFull();pollFull();syncVisible();}call("command",i,0,0,0,0,0);}
 display();
}
static LRESULT CALLBACK proc(HWND h,UINT msg,WPARAM w,LPARAM l){
 if(taskbarCreated&&msg==taskbarCreated){Shell_NotifyIconW(NIM_ADD,&tray);checkFeet();return 0;}
 switch(msg){
 case FOLLOW_NOW:fastMove();return 0;
 case WM_MOUSEACTIVATE:return MA_NOACTIVATE;
 case WM_LBUTTONDOWN:if(!menuOpen&&!dragging&&!(state&1)){dragging=1;then=GetTickCount64();SetCapture(h);input(1);schedule();}return 0;
 case WM_MOUSEMOVE:if(dragging)input(2);return 0;
 case WM_LBUTTONUP:case WM_CAPTURECHANGED:if(dragging){dragging=0;input(3);ReleaseCapture();if(docked)display();}return 0;
 case WM_RBUTTONUP:menu();return 0;
 case TRAY:if(l==WM_RBUTTONUP||l==WM_LBUTTONUP)menu();return 0;
 case WM_SETTINGCHANGE:if(w!=SPI_SETWORKAREA)return 0;case WM_DISPLAYCHANGE:if(pet&&ctx)resizePet();return 0;
 case WM_TIMER:if(w==FEET_TIMER)checkFeet();else if(w==2)pollFull();else if(w==1&&(!(state&1)||docked))display();return 0;
 case WM_DESTROY:closing=1;docked=NULL;trackDock();watchFeet(0);if(feet)DestroyWindow(feet);KillTimer(h,2);KillTimer(h,1);Shell_NotifyIconW(NIM_DELETE,&tray);PostQuitMessage(0);return 0;
 }return DefWindowProcW(h,msg,w,l);
}
int WINAPI WinMain(HINSTANCE instance,HINSTANCE prev,LPSTR cmd,int show){
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 HANDLE mutex=CreateMutexW(NULL,FALSE,L"Local\\RosmontisPet_24");
 if(GetLastError()==ERROR_ALREADY_EXISTS){MessageBoxW(NULL,L"迷迭香已经在运行了，请从通知区域打开菜单。",L"迷迭香",MB_OK);return 0;}
 if(!init()){MessageBoxA(NULL,*errorMsg?errorMsg:"Texture loading failed","Rosmontis",MB_ICONERROR);return 1;}
 WNDCLASSW wc={0};wc.lpfnWndProc=proc;wc.hInstance=instance;wc.lpszClassName=L"RosmontisPet37";wc.hCursor=LoadCursor(NULL,IDC_HAND);wc.hIcon=LoadIcon(instance,MAKEINTRESOURCE(1));if(!wc.hIcon)wc.hIcon=LoadIcon(NULL,IDI_APPLICATION);
 if(!RegisterClassW(&wc))return 2;
 dc=CreateCompatibleDC(NULL);
 pet=CreateWindowExW(WS_EX_LAYERED|WS_EX_TOOLWINDOW|WS_EX_TOPMOST,wc.lpszClassName,L"迷迭香",WS_POPUP,0,0,1,1,NULL,NULL,instance,NULL);
 if(!pet)return 3;
 feet=CreateWindowExW(WS_EX_LAYERED|WS_EX_TRANSPARENT|WS_EX_NOACTIVATE|WS_EX_TOOLWINDOW|WS_EX_TOPMOST,L"STATIC",L"",WS_POPUP,0,0,1,1,NULL,NULL,instance,NULL);
 if(!feet){MessageBoxW(NULL,L"无法创建任务栏显示层。",L"迷迭香",MB_ICONERROR);return 4;}
 taskbarCreated=RegisterWindowMessageW(L"TaskbarCreated");
 tray.cbSize=sizeof tray;tray.hWnd=pet;tray.uID=1;tray.uFlags=NIF_ICON|NIF_TIP|NIF_MESSAGE;tray.hIcon=wc.hIcon;tray.uCallbackMessage=TRAY;lstrcpyW(tray.szTip,L"迷迭香 CV37 / AV73 · 点击打开菜单");
 Shell_NotifyIconW(NIM_ADD,&tray);resizePet();call("clickTime",GetDoubleClickTime(),0,0,0,0,0);call("command",27,0,0,0,0,0);fullStep(&fs,autoHide,foregroundFull());syncVisible();watchFull();
 MSG msg;while(GetMessageW(&msg,NULL,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
 freeGPU();flushLoop();CloseHandle(mutex);return 0;
}
