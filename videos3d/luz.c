// Desenha triângulos com luz de estúdio: sombra suave, sombra de contato, pele, roupa, metal e o músculo aceso.
// Compilar: gcc -O3 -march=native -ffast-math -shared -fPIC -o /tmp/luz.so luz.c -lm
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define S static inline
S V v(float x,float y,float z){V r={x,y,z};return r;} S V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} S V su(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} S V mu(V a,float s){return v(a.x*s,a.y*s,a.z*s);} S V mm(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
S float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} S V nm(V a){return mu(a,1/(sqrtf(dt(a,a))+1e-9f));} S V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} S V mi(V a,V b,float t){return ad(mu(a,1-t),mu(b,t));}
S float cl(float x,float a,float b){return x<a?a:x>b?b:x;} S float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
S float h3(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffff)/65535.f;}
S float ru(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);float a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
  #define L(a,b,t) ((a)+((b)-(a))*(t))
  return L(L(L(h3(x,y,z),h3(x+1,y,z),a),L(h3(x,y+1,z),h3(x+1,y+1,z),a),b),L(L(h3(x,y,z+1),h3(x+1,y,z+1),a),L(h3(x,y+1,z+1),h3(x+1,y+1,z+1),a),b),c);}
#define SM 1536
static float*sm[2];static V sR[2],sU[2],sD[2],sC;static float sr;
static void somb(int k,V dir,int nv,const V*P,int nt,const int*T){ // mapa de profundidade visto da luz
  sD[k]=nm(dir);sR[k]=nm(cr(fabsf(sD[k].y)>.95f?v(1,0,0):v(0,1,0),sD[k]));sU[k]=cr(sD[k],sR[k]);if(!sm[k])sm[k]=malloc(4*SM*SM);for(int i=0;i<SM*SM;i++)sm[k][i]=-1e9f;
  V*Q=malloc(sizeof(V)*nv);float e=SM*.5f/sr;for(int i=0;i<nv;i++){V q=su(P[i],sC);Q[i]=v(dt(q,sR[k])*e+SM*.5f,dt(q,sU[k])*e+SM*.5f,dt(q,sD[k]));}
  for(int t=0;t<nt;t++){V a=Q[T[t*3]],b=Q[T[t*3+1]],c=Q[T[t*3+2]];float A=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(fabsf(A)<1e-6f)continue;float iA=1/A;
    int x0=fmaxf(0,floorf(fminf(a.x,fminf(b.x,c.x)))),x1=fminf(SM-1,ceilf(fmaxf(a.x,fmaxf(b.x,c.x)))),y0=fmaxf(0,floorf(fminf(a.y,fminf(b.y,c.y)))),y1=fminf(SM-1,ceilf(fmaxf(a.y,fmaxf(b.y,c.y))));
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f,Y=y+.5f,w1=((X-a.x)*(c.y-a.y)-(Y-a.y)*(c.x-a.x))*iA,w2=((b.x-a.x)*(Y-a.y)-(b.y-a.y)*(X-a.x))*iA;if(w1<-.001f||w2<-.001f||w1+w2>1.001f)continue;float z=a.z+w1*(b.z-a.z)+w2*(c.z-a.z);float*m=&sm[k][y*SM+x];if(z>*m)*m=z;}}
  free(Q);}
static float PO[32][2];
static float luz(int k,V p,float bias,float raio,float rot,int n){ // 1 = iluminado
  V q=su(p,sC);float e=SM*.5f/sr,X=dt(q,sR[k])*e+SM*.5f,Y=dt(q,sU[k])*e+SM*.5f,Z=dt(q,sD[k])+bias,c=cosf(rot),s=sinf(rot),R=raio*e;float o=0;
  for(int i=0;i<n;i++){float x=PO[i][0]*c-PO[i][1]*s,y=PO[i][0]*s+PO[i][1]*c;int a=X+x*R,b=Y+y*R;if(a<0||b<0||a>=SM||b>=SM){o+=1;continue;}float d=sm[k][b*SM+a]-Z;o+=d<=0?1:0;}return o/n;}
static float bloq(V p,float rot){ // distância média de quem faz a sombra: longe = mais macia
  V q=su(p,sC);float e=SM*.5f/sr,X=dt(q,sR[0])*e+SM*.5f,Y=dt(q,sU[0])*e+SM*.5f,Z=dt(q,sD[0])+.6f,c=cosf(rot),s=sinf(rot),R=7*e,o=0;int n=0;
  for(int i=0;i<14;i++){float x=PO[i*2][0]*c-PO[i*2][1]*s,y=PO[i*2][0]*s+PO[i*2][1]*c;int a=X+x*R,b=Y+y*R;if(a<0||b<0||a>=SM||b>=SM)continue;float d=sm[0][b*SM+a]-Z;if(d>0){o+=d;n++;}}return n?o/n:-1;}
S float faixa(float x,float a,float b,float m){return ss(a-m,a+m,x)*(1-ss(b-m,b+m,x));}
static V Bf,Br,Bu;
static float estudio(V r,float m){ // o que o metal e a pele refletem: um painel grande de luz e duas faixas
  float x=dt(r,Br),y=dt(r,Bu),z=dt(r,Bf);float a=faixa(x,-.95f,-.25f,m)*faixa(y,.15f,.9f,m)*1.5f,b=faixa(x,.72f,.97f,m*.7f)*faixa(y,-.5f,.8f,m)*(z>-.6f)*1.1f,c=ss(.5f,1,y)*.45f;return .05f+a+b+c+.05f*ss(-1,0,y);}
S float tm(float x){x*=.98f;x=x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f);x=cl(x,0,1);return x<=.0031308f?12.92f*x:1.055f*powf(x,1/2.4f)-.055f;}
#define NA 10 // atributos: posição de repouso (3), músculo principal, secundário, fibra, bermuda, tênis, cabelo, faixa da bermuda
void desenha(int W,int H,const float*cam,int nv,const V*P,const V*N,const float*A,int nt,const int*T,const unsigned char*M,int ncorpo,float pulso,const float*pele,unsigned char*ou,unsigned char*ma){
  static int pr=0;if(!pr){pr=1;for(int i=0;i<32;i++){float r=sqrtf((i+.5f)/32),a=i*2.399963f;PO[i][0]=r*cosf(a);PO[i][1]=r*sinf(a);}}
  V co=v(cam[0],cam[1],cam[2]),fw=v(cam[3],cam[4],cam[5]),ri=v(cam[6],cam[7],cam[8]),up=v(cam[9],cam[10],cam[11]);float fo=cam[12];Bf=mu(fw,-1);Br=ri;Bu=up;int w=W*2,h=H*2,n=w*h;
  static float*zb;static int*id;static float*b1,*b2;static int cap;if(n>cap){cap=n;zb=realloc(zb,4*n);id=realloc(id,4*n);b1=realloc(b1,4*n);b2=realloc(b2,4*n);}for(int i=0;i<n;i++)zb[i]=0,id[i]=-1;
  V mn=v(1e9,1e9,1e9),mx=v(-1e9,-1e9,-1e9);for(int i=0;i<nv;i++){V p=P[i];mn=v(fminf(mn.x,p.x),fminf(mn.y,p.y),fminf(mn.z,p.z));mx=v(fmaxf(mx.x,p.x),fmaxf(mx.y,p.y),fmaxf(mx.z,p.z));}sC=mu(ad(mn,mx),.5f);sr=sqrtf(dt(su(mx,mn),su(mx,mn)))*.5f+2;
  V L1=nm(ad(ad(mu(ri,-.62f),v(0,1.0f,0)),mu(fw,-.72f))),L2=nm(ad(ad(mu(ri,.85f),v(0,.35f,0)),mu(fw,.75f))),L3=nm(ad(ad(mu(ri,-.95f),v(0,.45f,0)),mu(fw,.75f))),L4=nm(ad(mu(ri,.8f),ad(mu(fw,-.75f),v(0,.15f,0))));
  somb(0,L1,nv,P,nt,T);somb(1,v(0,1,0),nv,P,nt,T);
  V*Q=malloc(sizeof(V)*nv);for(int i=0;i<nv;i++){V q=su(P[i],co);float z=dt(q,fw);Q[i]=v(dt(q,ri)/z*fo*h*.5f+w*.5f,-dt(q,up)/z*fo*h*.5f+h*.5f,1/z);}
  for(int t=0;t<nt;t++){V a=Q[T[t*3]],b=Q[T[t*3+1]],c=Q[T[t*3+2]];if(a.z<=0||b.z<=0||c.z<=0)continue;float A2=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(fabsf(A2)<1e-7f)continue;float iA=1/A2;
    int x0=fmaxf(0,floorf(fminf(a.x,fminf(b.x,c.x))-.5f)),x1=fminf(w-1,ceilf(fmaxf(a.x,fmaxf(b.x,c.x)))),y0=fmaxf(0,floorf(fminf(a.y,fminf(b.y,c.y))-.5f)),y1=fminf(h-1,ceilf(fmaxf(a.y,fmaxf(b.y,c.y))));
    for(int y=y0;y<=y1;y++){float Y=y+.5f;for(int x=x0;x<=x1;x++){float X=x+.5f,w1=((X-a.x)*(c.y-a.y)-(Y-a.y)*(c.x-a.x))*iA,w2=((b.x-a.x)*(Y-a.y)-(b.y-a.y)*(X-a.x))*iA;if(w1<0||w2<0||w1+w2>1)continue;float z=a.z+w1*(b.z-a.z)+w2*(c.z-a.z);int k=y*w+x;if(z>zb[k]){zb[k]=z;id[k]=t;b1[k]=w1*b.z/z;b2[k]=w2*c.z/z;}}}}
  free(Q);
  // sombra de contato pela profundidade, na metade do tamanho
  float*ao=malloc(4*W*H),*a2=malloc(4*W*H);float px=fo*h*.5f;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int k=(y*2)*w+x*2;float z0=zb[k];ao[y*W+x]=1;if(z0<=0)continue;float d0=1/z0,R=9*px*z0,o=0,rot=h3(x,y,7)*6.283f,c=cosf(rot),s=sinf(rot);
    int kx=k+(x<W-1?2:-2),ky=k+(y<H-1?2*w:-2*w);float gx=zb[kx]>0?(zb[kx]-z0)*(kx>k?.5f:-.5f):0,gy=zb[ky]>0?(zb[ky]-z0)*(ky>k?.5f:-.5f):0;if(fabsf(gx)*d0>.004f)gx=0;if(fabsf(gy)*d0>.004f)gy=0;
    for(int i=0;i<18;i++){float r=PO[i+(i%2)*13][0],q=PO[i+(i%2)*13][1];float X=(r*c-q*s)*R,Y=(r*s+q*c)*R;int a=x*2+X,b=y*2+Y;if(a<0||b<0||a>=w||b>=h)continue;float zz=zb[b*w+a];if(zz<=0)continue;float d=(1/(z0+gx*X+gy*Y))-1/zz;if(d>.25f)o+=ss(.1f,1.6f,d)*(1-ss(9,20,d));}
    ao[y*W+x]=cl(1-o/18*1.55f,0,1);}
  for(int q=0;q<2;q++){for(int y=0;y<H;y++)for(int x=0;x<W;x++){float z0=zb[(y*2)*w+x*2],s=0,g=0;if(z0<=0){a2[y*W+x]=1;continue;}for(int i=-3;i<=3;i++){int X=x+(q?0:i),Y=y+(q?i:0);if(X<0||Y<0||X>=W||Y>=H)continue;float z=zb[(Y*2)*w+X*2];if(z<=0||fabsf(1/z-1/z0)>2.5f)continue;s+=ao[Y*W+X];g++;}a2[y*W+x]=s/g;}float*t=ao;ao=a2;a2=t;}
  float cx=sC.x,cz=sC.z,rf=fmaxf(sr*1.05f,95);V claro=v(pele[0],pele[1],pele[2]);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){V soma=v(0,0,0);int cob=0;
    for(int sy=0;sy<2;sy++)for(int sx=0;sx<2;sx++){int X=x*2+sx,Y=y*2+sy,k=Y*w+X;V dir=nm(ad(ad(mu(fw,fo),mu(ri,(X+.5f-w*.5f)/(h*.5f))),mu(up,-(Y+.5f-h*.5f)/(h*.5f))));V c;float rot=h3(X,Y,1)*6.283f;
      if(id[k]<0){float u=(X-w*.5f)/(h*.5f),t=(Y-h*.46f)/(h*.5f),g=1-ss(.05f,.98f,sqrtf(u*u*1.05f+t*t));V bg=ad(v(.0097f,.0097f,.0097f),mu(v(.030f,.031f,.034f),g*g));
        c=bg;if(dir.y<-1e-4f){V p=ad(co,mu(dir,-co.y/dir.y));float dx=p.x-cx,dz=p.z-cz,r=sqrtf(dx*dx+dz*dz),f=1-ss(rf*.35f,rf*1.25f,r);if(f>0){float bl=bloq(p,rot),s=bl<0?1:luz(0,p,.4f,cl(bl*.11f,.35f,6),rot,24),o=luz(1,p,-3.5f,15,rot,32),o2=luz(1,p,.2f,4.5f,rot+1,16);float li=(.020f+.062f*s)*(.30f+.70f*o)*(.55f+.45f*o2);c=mi(bg,mu(v(1,.985f,.965f),li),f);}}
        soma=ad(soma,v(tm(c.x),tm(c.y),tm(c.z)));continue;}
      cob++;int t=id[k],i0=T[t*3],i1=T[t*3+1],i2=T[t*3+2];float w1=b1[k],w2=b2[k],w0=1-w1-w2;V p=ad(ad(mu(P[i0],w0),mu(P[i1],w1)),mu(P[i2],w2)),n=nm(ad(ad(mu(N[i0],w0),mu(N[i1],w1)),mu(N[i2],w2)));if(dt(n,dir)>0){V g=nm(cr(su(P[i1],P[i0]),su(P[i2],P[i0])));if(dt(g,dir)>0)g=mu(g,-1);n=nm(ad(n,mu(g,1.2f*fmaxf(dt(n,dir),.15f)+.2f)));}
      float at[NA];for(int i=0;i<NA;i++)at[i]=A[i0*NA+i]*w0+A[i1*NA+i]*w1+A[i2*NA+i]*w2;V rp=v(at[0],at[1],at[2]),al;float ru0=.5f,met=0,sss=0,em=0,esp=1;V emc=v(1,.22f,.01f);
      if(t<ncorpo){float b=ru(mu(rp,.35f))*.6f+ru(mu(rp,1.3f))*.4f,po=ru(mu(rp,6.f));sss=1;ru0=.44f+.08f*(b-.5f);al=mm(claro,v(.93f+.14f*b,.90f+.18f*b,.88f+.20f*b));al=mu(al,.96f+.07f*po);
        {V g=v(ru(ad(mu(rp,5.5f),v(9,0,0)))-.5f,ru(ad(mu(rp,5.5f),v(0,9,0)))-.5f,ru(ad(mu(rp,5.5f),v(0,0,9)))-.5f);n=nm(ad(n,mu(g,.07f)));}
        float hp=cl(at[3]*1.15f,0,1),hs=cl(at[4]*1.15f,0,1)*(1-hp);int roupa=at[6]>0;if(roupa){float tr=ru(mu(rp,9));al=mu(v(.020f,.020f,.022f),.85f+.3f*tr);sss=0;ru0=.72f;esp=.5f;if(at[9]>0&&at[6]>1.2f)al=v(.88f,.13f,.003f);if(at[6]>.55f&&at[6]<.75f)al=mu(al,.45f);V g=v(ru(mu(rp,.5f))-.5f,ru(ad(mu(rp,.45f),v(5,0,0)))-.5f,ru(ad(mu(rp,.5f),v(0,0,5)))-.5f);n=nm(ad(n,mu(g,.30f)));hp*=.9f;hs*=.8f;}else esp=.62f;if(hp+hs>.01f){float fi=.5f+.5f*sinf(at[5]);fi=ss(.12f,.9f,fi);V O=mu(v(.93f,.115f,.004f),.72f+.28f*fi),O2=mu(v(.80f,.25f,.045f),.80f+.20f*fi);al=mi(al,O2,hs*.72f);al=mi(al,O,hp*.96f);em=hp*(.055f+.13f*pulso)*(.6f+.4f*fi)+hs*.012f;ru0=ru0*(1-hp)+.55f*hp;esp*=1-.55f*cl(hp+hs,0,1);}
        float cb=at[8];if(cb>0){float f=ss(0,.35f,cb+(ru(mu(rp,3.f))-.5f)*.5f),r=ru(v(rp.x*7,rp.y*1.6f,rp.z*7));al=mi(al,mu(v(.020f,.014f,.011f),.5f+.9f*r),f);sss*=1-f;ru0=ru0*(1-f)+.62f*f;esp=1-.55f*f;em*=1-f;n=nm(ad(n,mu(v(r-.5f,0,ru(v(rp.x*7+30,rp.y*1.6f,rp.z*7))-.5f),.5f*f)));}
        if(at[7]>0){sss=0;em=0;ru0=.5f;esp=.7f;float so=at[7];if(so>1.5f){al=v(.70f,.70f,.70f);ru0=.6f;float rs=rp.x*1.5f+rp.z*.3f;if(so>1.85f&&(rs-floorf(rs))<.25f)al=mu(al,.45f);}else if(so>1.28f)al=v(.88f,.13f,.003f);else if(so>.88f)al=mu(v(.026f,.026f,.028f),.75f+.5f*ru(mu(rp,5)));else{float t=rp.y*2.2f;al=mu(v(.05f,.05f,.052f),.7f+.5f*(t-floorf(t)));ru0=.8f;}}
      }else{int m=M[t];switch(m){case 0:al=v(.60f,.61f,.63f);met=1;ru0=.24f;break;case 1:al=v(.022f,.022f,.024f);ru0=.42f;break;case 2:al=mu(v(.040f,.040f,.043f),.85f+.3f*ru(mu(p,2.2f)));ru0=.46f;break;case 3:al=v(.88f,.125f,.002f);ru0=.38f;break;case 4:al=v(.02f,.02f,.021f);ru0=.6f;break;case 5:al=v(.5f,.5f,.5f);ru0=.5f;break;default:al=v(.075f,.077f,.082f);met=.5f;ru0=.38f;}}
      float A1=ao[y*W+x],bl=bloq(ad(p,mu(n,.5f)),rot),so=bl<0?1:luz(0,ad(p,mu(n,.55f)),.55f,cl(bl*.10f,.35f,4.5f),rot,20),ceu=luz(1,ad(p,mu(n,2.f)),1.2f,11,rot,20);ceu=.45f+.55f*ceu;
      V ve=mu(dir,-1);float nl=dt(n,L1),nv0=fmaxf(dt(n,ve),.02f);V d1;if(sss>0){float wr=.20f*sss,wg=.08f*sss,wb=.05f*sss,q=so*(1-.25f*sss)+.25f*sss*so;d1=v(fmaxf(nl+wr,0)/(1+wr)*(q+(1-so)*.035f*sss),fmaxf(nl+wg,0)/(1+wg)*q,fmaxf(nl+wb,0)/(1+wb)*q);}else d1=mu(v(1,1,1),fmaxf(nl,0)*so);
      float fr=powf(1-nv0,4),k2=fmaxf(dt(n,L2)*.8f+.2f,0),k3=fmaxf(dt(n,L3)*.8f+.2f,0),k4=fmaxf(dt(n,L4)*.6f+.4f,0),oc=A1*ceu;V amb=mi(v(.10f,.095f,.09f),v(.27f,.29f,.32f),n.y*.5f+.5f);
      V li=ad(mu(mm(v(1,.955f,.90f),d1),1.75f),ad(mu(v(.80f,.90f,1.0f),(k2*k2*.62f+.0f)*A1),ad(mu(v(1.0f,.80f,.62f),k3*k3*.50f*A1),ad(mu(v(.62f,.72f,.86f),.24f*k4*oc),mu(amb,oc)))));
      if(sss>0){float f=(1-A1)*.15f*sss;li=v(li.x*(1+f),li.y,li.z*(1-f*.4f));}
      c=mm(mu(al,1-met),li);V F0=met>0?mi(v(.04f,.04f,.04f),al,met):v(.040f,.040f,.040f);float gl=2/(ru0*ru0*ru0*ru0)-2,ng=(gl+2)*.125f;V sp=v(0,0,0);V LL[3]={L1,L2,L3};float in[3]={2.0f*so,1.0f*A1,.8f*A1};
      for(int i=0;i<3;i++){V hh=nm(ad(LL[i],ve));float a=fmaxf(dt(n,hh),0),q=powf(a,gl)*ng*fmaxf(dt(n,LL[i]),0)*in[i]*esp,f=powf(1-fmaxf(dt(hh,ve),0),5);sp=ad(sp,mu(ad(F0,mu(su(v(1,1,1),F0),f)),q));}
      V r=su(dir,mu(n,2*dt(n,dir)));float e=estudio(r,.06f+ru0*.7f)*oc;V Fe=ad(F0,mu(su(v(1,1,1),F0),fr*(1-ru0*.7f)));c=ad(ad(c,sp),mu(Fe,e*(met>0?1.25f:.55f)*esp));c=ad(c,mu(emc,em));
      soma=ad(soma,v(tm(c.x),tm(c.y),tm(c.z)));}
    float g=(h3(x,y,3)-.5f)*1.1f;int k=y*W+x;ou[k*3]=cl(soma.x*63.75f+.5f+g,0,255);ou[k*3+1]=cl(soma.y*63.75f+.5f+g,0,255);ou[k*3+2]=cl(soma.z*63.75f+.5f+g,0,255);if(ma)ma[k]=cob>1;}
  free(ao);free(a2);}
