// Original offline textures for Khepri. Build with g++ -O3 atlas.cpp and convert PPM to WebP.
#include <cmath>
#include <cstdio>
#include <algorithm>
#include <random>
using namespace std;
double grid[1024][1024];
double mix(double a,double b,double t){return a+(b-a)*t;}
double smooth(double t){return t*t*(3-2*t);}
double sat(double t){return clamp(t,0.,1.);}
double noise(double x,double y,int w) {
 int i=floor(x),j=floor(y);
 double a=smooth(x-i),b=smooth(y-j);
 auto at=[&](int p,int q){return grid[p&(w-1)&1023][q&1023];};
 return mix(mix(at(i,j),at(i+1,j),a),mix(at(i,j+1),at(i+1,j+1),a),b);
}
double fb(double u,double v,int w,int oct,double gain=.56){
 double a=1,f=0;
 for(;oct-->0;a*=gain,w*=2) f+=a*noise(u*w,v*w+57.3,w);
 return f;
}
int main(){
 mt19937 rng(44);
 for(auto &row:grid)for(double &a:row)a=2.*rng()/rng.max()-1.;
 for(int mode=0;mode<3;mode++){
 int W=mode==2?1024:4096,H=W/2;
 FILE *f=fopen(mode==0?"stars.ppm":mode==1?"khepri.ppm":"rock.ppm","wb");
 fprintf(f,"P6\n%d %d\n255\n",W,H);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
 double u=double(x)/W,v=double(y)/W-.25,r,g,b;
 double grain=double(rng())/rng.max();
 double s=fb(u,v,8,7),t=fb(u+.35,v,16,6);
 if(!mode){
 double line=v+.065*sin(6.283*u*2+.6)+s*.014;
 double cloud=fb(u+.023*t,v+.022*s,16,9,.63);
 double a=exp(-abs(line)*25)*max(0.,cloud+.85);
 double dust=fb(u+.01*cloud,v+.02*t,32,8,.66);
 double m=a*(.6+.6*abs(dust))*(.45+.55*sat(2*s+1))+.1*max(0.,s);
 double blue=sat(.55+t*.5);
 double star=(rng()%530<1)?(55+grain*200):0;
 r=3+8*grain+star+m*(60-43*blue);
 g=7+8*grain+star+m*(46+9*blue);
 b=17+9*grain+star+m*(64+21*blue);
 }else{
 double land=fb(u+.045*t,v+.04*s,8,10,.64);
 double k=fb(u+.01*s,v+.02*t,64,7,.76);
 double h=land+.12*k;
 double c=sat(.4+1.6*fb(u+.04*s+.012*t,v+.023*t+.018*s,32,8,.65));
 double shade=sat(.6+.19*k+.12*t+.3*(grain-.5));
 if(mode==2){r=104+27*land+22*k+26*grain; g=r*.95; b=r*.92;}
 else{
 double l=sat((h-.18)*58);
 r=mix(mix(12,134*shade,l),230,.79*c);
 g=mix(mix(42+15*s,102*shade,l),235,.79*c);
 b=mix(mix(77+22*s,84*shade,l),238,.79*c);
 }
 }
 for(double a:{r,g,b})fputc(int(clamp(a,0.,255.)),f);
 }
 fclose(f);
 }
}
