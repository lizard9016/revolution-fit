// Desenha o corpo 3D (campos de distância) quadro a quadro. Entrada: quadros de cena.mjs; saída: RGB cru.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){V r={x,y,z};return r;}
static inline V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V su(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static inline V mu(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static inline float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float ln(V a){return sqrtf(dt(a,a));} static inline V nm(V a){return mu(a,1/(ln(a)+1e-9f));} static inline V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float smin(float a,float b,float k){float h=fmaxf(k-fabsf(a-b),0)/k;return fminf(a,b)-h*h*k*.25f;}
typedef struct{V c,X,Y,Z;float a,b,d;}El; // elipsoide orientado
static inline float el(V p,const El*e){V q=su(p,e->c);float x=dt(q,e->X)/e->a,y=dt(q,e->Y)/e->b,z=dt(q,e->Z)/e->d;float k0=sqrtf(x*x+y*y+z*z);float gx=x/e->a,gy=y/e->b,gz=z/e->d;float k1=sqrtf(gx*gx+gy*gy+gz*gz)+1e-6f;return k0*(k0-1)/k1;}
static inline float rc(V p,V a,V b,float r1,float r2){V ba=su(b,a),pa=su(p,a);float t=cl(dt(pa,ba)/dt(ba,ba),0,1);return ln(su(pa,mu(ba,t)))-(r1+(r2-r1)*t);}
enum{PEITO,COSTAS,LOMBAR,TRAPEZIO,ABDOMEN,OMBRO,BICEPS,TRICEPS,QUADRICEPS,POSTERIOR,GLUTEO,PANTURRILHA,ABDUTOR,ADUTOR};
typedef struct{V P,u,f,hc,hu,S[2],E[2],H[2],af[2],Q[2],K[2],A[2],T[2],lf[2],gx[2],gn[2],gd[2];}Corpo; // gx: eixo da pegada, gn: lado da palma, gd: direção dos dedos (mão aberta)
static int plana; static float fase,ar; static V W0[2];
static Corpo B; static V Lz;
static El M[14][2]; static int on[14],aux[14]; static El pel,wai,rib,hd,jaw,ab[6],hand[2],vm[2],vl[2],gl2[2],an[2];
static V dl[2],cA[2],cL[2],cT; static float rA[2],rL[2];
typedef struct{int t,m;V a,b,c,d,z;float R;V o;}Eq; static Eq eq[64]; static int ne;
static El mk(V c,V X,V Y,float a,float b,float d){El e;e.c=c;e.Y=nm(Y);e.X=nm(su(X,mu(e.Y,dt(X,e.Y))));e.Z=cr(e.X,e.Y);e.a=a;e.b=b;e.d=d;return e;}
static V at(V o,V u,float a,V f,float b,V z,float c){return ad(ad(o,mu(u,a)),ad(mu(f,b),mu(z,c)));}
static void monta(void){
  V P=B.P,u=B.u,f=B.f,z=Lz=nm(cr(B.f,B.u)); // X=lateral, Y=para cima, Z=frente
  pel=mk(at(P,u,3,f,0,z,0),z,u,15.2,12,10.3);wai=mk(at(P,u,20,f,0.3,z,0),z,u,12.6,17,8.8);rib=mk(at(P,u,40.5f,f,ar*.5f,z,0),z,u,16.4f+ar*.35f,19.5,11+ar*.8f);
  hd=mk(ad(B.hc,mu(B.hu,.6f)),z,B.hu,8.1,10.6,9.7);{V hf=nm(cr(B.hu,z));if(dt(hf,f)<0)hf=mu(hf,-1);jaw=mk(at(B.hc,B.hu,-5.4f,hf,3.4f,z,0),z,B.hu,5.7,6.6,6.6);}
  for(int r=0;r<3;r++)for(int s=0;s<2;s++)ab[r*2+s]=mk(at(P,u,12+r*8.2f,f,7.1f+r*.7f,z,(s?-1:1)*3.9f),z,u,4.2,4.5,3.4);
  for(int s=0;s<2;s++){float g=s?-1:1;V S=B.S[s],E=B.E[s],H=B.H[s],a=nm(su(E,S)),af=B.af[s],b=nm(su(H,E));V al=cr(a,af);
    M[PEITO][s]=mk(at(P,u,46.5,f,7.6,z,g*8.3f),ad(z,mu(u,g*.12f)),u,9.6,7.6,5);
    M[COSTAS][s]=mk(at(P,u,36,f,-5.2,z,g*10.5f),z,ad(u,mu(z,g*.28f)),7,16.5,6.2);
    M[LOMBAR][s]=mk(at(P,u,15,f,-7,z,g*4),z,u,3.7,12,3.6);
    M[TRAPEZIO][s]=mk(at(P,u,57,f,-4.6f,z,g*7.5f),ad(z,mu(u,-g*.35f)),ad(u,mu(z,-g*.2f)),9.5,8.5,5);
    M[ABDOMEN][s]=mk(at(P,u,20,f,7.6,z,g*3.9f),z,u,4.6,13.5,4);
    dl[s]=ad(S,mu(a,3));M[OMBRO][s]=mk(ad(S,ad(mu(a,5),mu(z,g*.8f))),al,a,7.4,9.8,7.6);
    float fx=cl((1-dt(a,b))*.6f,0,1);M[BICEPS][s]=mk(ad(ad(S,mu(a,18-fx*1.5f)),mu(af,3+fx*.9f)),al,a,4.7f+fx*.5f,9.3f-fx*1.3f,4.4f+fx*1.1f);M[TRICEPS][s]=mk(ad(ad(S,mu(a,16)),mu(af,-3)),al,a,5,10.5,4.6);
    W0[s]=plana?H:su(H,mu(b,4.6f));V kd=plana?B.gd[s]:b;hand[s]=mk(ad(ad(W0[s],mu(kd,plana?3.4f:3.6f)),mu(B.gn[s],plana?0:-1.5f)),B.gx[s],kd,plana?4.1f:4.3f,plana?4.4f:4.6f,plana?1.9f:2.3f);
    V q=B.Q[s],K=B.K[s],A=B.A[s],t=nm(su(K,q)),lf=B.lf[s],tl=cr(t,lf),c=nm(su(A,K)),cb=nm(su(mu(lf,-1),mu(c,dt(mu(lf,-1),c))));
    M[QUADRICEPS][s]=mk(ad(ad(q,mu(t,21)),mu(lf,4)),tl,t,7.2,15.5,6);M[POSTERIOR][s]=mk(ad(ad(q,mu(t,20)),mu(lf,-3.8f)),tl,t,6.4,14.5,5.6);
    V fl=mu(tl,dt(tl,z)*g>0?1:-1); // lado de fora da coxa
    vm[s]=mk(ad(ad(q,mu(t,34)),ad(mu(lf,3.6f),mu(fl,-3.6f))),tl,t,3.7,7.2,3.9);vl[s]=mk(ad(ad(q,mu(t,24)),ad(mu(lf,2.2f),mu(fl,4.8f))),tl,t,4.2,14,5);
    V cc=mu(ad(mu(f,-1),mu(lf,-.7f)),1);M[GLUTEO][s]=mk(ad(at(P,u,-1.5,f,0,z,g*7.2f),mu(nm(cc),6.2)),z,u,8.6,9.6,8);
    {V cx=cr(c,cb);if(dt(cx,z)*g<0)cx=mu(cx,-1);M[PANTURRILHA][s]=mk(ad(ad(K,mu(c,14.5f)),ad(mu(cb,2.5f),mu(cx,-1.7f))),cx,c,3.9,10.8,4.7);gl2[s]=mk(ad(ad(K,mu(c,12.5f)),ad(mu(cb,2.3f),mu(cx,2.1f))),cx,c,3.6,9.6,4.3);}
    an[s]=mk(ad(ad(E,mu(b,8)),mu(af,1.2f)),al,b,4.6,9.5,4.5);
    M[ABDUTOR][s]=mk(at(P,u,3.5,f,0,z,g*12.5f),z,u,6,10,9);
    V in=mu(z,-g);M[ADUTOR][s]=mk(ad(ad(q,mu(t,14)),mu(nm(su(in,mu(t,dt(in,t)))),5.4f)),in,t,4.6,12.5,5.6);
    cA[s]=mu(ad(S,H),.5);cA[s]=mu(ad(cA[s],E),.5);rA[s]=fmaxf(fmaxf(ln(su(S,cA[s])),ln(su(H,cA[s]))),ln(su(E,cA[s])))+11;
    cL[s]=mu(ad(mu(ad(q,B.T[s]),.5),K),.5);rL[s]=fmaxf(fmaxf(ln(su(q,cL[s])),ln(su(B.T[s],cL[s]))),fmaxf(ln(su(K,cL[s])),ln(su(A,cL[s]))))+13;}
  cT=at(P,u,34,f,0,z,0);
}
static inline float braco(V p,int s){V S=B.S[s],E=B.E[s],H=B.H[s];float d=rc(p,S,E,6.2,4.7);d=smin(d,el(p,&M[OMBRO][s]),5);d=smin(d,el(p,&M[BICEPS][s]),2.6);d=smin(d,el(p,&M[TRICEPS][s]),2.6);
  V m=ad(E,mu(su(H,E),.3));float g=smin(rc(p,E,m,4.5,4.6),rc(p,m,W0[s],4.6,2.7),3);g=smin(g,el(p,&an[s]),2.2f);d=smin(d,g,2.5);float hb=ln(su(p,H));if(hb>18)return fminf(d,hb-13);
  V x=B.gx[s],n=B.gn[s],bd=nm(su(H,E));float h=el(p,&hand[s]);
  for(int i=0;i<4;i++){float o=(i-1.5f)*2.05f,k=1-.08f*fabsf(i-1.3f);V c=ad(H,mu(x,o));
    if(plana){V r=ad(W0[s],ad(mu(B.gd[s],6.2f),mu(x,o*1.02f)));h=smin(h,rc(p,r,ad(ad(r,mu(B.gd[s],6.6f*k)),mu(x,o*.16f)),1.25,.95),.7f);}
    else{V a1=ad(ad(c,mu(bd,2.7f*k)),mu(n,-1.6f)),a2=ad(ad(c,mu(bd,3.f*k)),mu(n,2.1f)),a3=ad(ad(c,mu(bd,-.6f)),mu(n,3.1f));h=smin(h,fminf(rc(p,a1,a2,1.35,1.3),rc(p,a2,a3,1.3,1.1)),.6f);}}
  if(plana){V r=ad(W0[s],ad(mu(B.gd[s],1.5f),mu(x,-3.f)));h=smin(h,rc(p,r,ad(r,ad(mu(B.gd[s],4.2f),mu(x,-3.f))),1.6,1.05),1.2f);}
  else{V r=ad(ad(H,mu(bd,-2.6f)),mu(x,-3.6f));h=smin(h,rc(p,r,ad(ad(H,mu(bd,1.f)),ad(mu(n,3.9f),mu(x,-1.6f))),1.7,1.2),1.f);}
  return smin(d,h,1.6f);}
static float pecor; // 1 = tênis, 2 = bermuda
static inline float perna(V p,int s){V q=B.Q[s],K=B.K[s],A=B.A[s],T=B.T[s];float d=rc(p,q,K,9.8,6);d=smin(d,el(p,&M[QUADRICEPS][s]),4);d=smin(d,el(p,&M[POSTERIOR][s]),4);d=smin(d,el(p,&M[ADUTOR][s]),4);d=smin(d,el(p,&vm[s]),1.8f);d=smin(d,el(p,&vl[s]),2.2f);
  float g=smin(rc(p,K,A,5.3,3.4),smin(el(p,&M[PANTURRILHA][s]),el(p,&gl2[s]),1.4f),3);d=smin(d,ln(su(p,ad(K,mu(B.lf[s],1.2f))))-6.1f,3);d=smin(d,g,4);
  V fd=nm(su(T,A)),dn=nm(su(su(A,K),mu(fd,dt(su(A,K),fd))));V hl=ad(ad(A,mu(fd,-3)),mu(dn,2.6));float fo=smin(rc(p,hl,ad(T,mu(dn,1.2)),4,3.3),rc(p,A,ad(A,mu(fd,8)),4.2,3.2),3);return smin(d,fo,2);}
static inline float tronco(V p){float d=smin(el(p,&pel),el(p,&wai),9);d=smin(d,el(p,&rib),8);for(int s=0;s<2;s++){d=smin(d,el(p,&M[PEITO][s]),2.6);d=smin(d,el(p,&M[COSTAS][s]),4);d=smin(d,el(p,&M[LOMBAR][s]),3);d=smin(d,el(p,&M[TRAPEZIO][s]),5);d=smin(d,el(p,&M[GLUTEO][s]),4);
   d=smin(d,rc(p,at(B.P,B.u,60,B.f,-1.5,Lz,0),ad(B.S[s],mu(B.u,2.5)),6.4,5.2),6);}
  for(int i=0;i<6;i++)d=smin(d,el(p,&ab[i]),1.5);
  for(int s=0;s<2;s++)d=smin(d,rc(p,at(B.P,B.u,56.5f,B.f,6.2f,Lz,(s?-1:1)*2.6f),ad(B.S[s],ad(mu(B.f,3.2f),mu(B.u,4.4f))),1.5,1.3),2.4f);
  V nb=at(B.P,B.u,56,B.f,-1,Lz,0);float n=rc(p,nb,ad(B.hc,mu(B.hu,-6)),6.6,5.4);d=smin(d,n,6);return smin(d,smin(el(p,&hd),el(p,&jaw),4),2.5);}
static inline float corpo(V p){float bt=ln(su(p,cT))-56;float d=bt>22?bt:tronco(p);
  for(int s=0;s<2;s++){float b=ln(su(p,cL[s]))-rL[s];if(b<d+1){float l=b>22?b:perna(p,s);float k=1+9*(1-ss(6,20,ln(su(p,B.Q[s]))));d=smin(d,l,k);}}
  for(int s=0;s<2;s++){float b=ln(su(p,cA[s]))-rA[s];if(b<d+1){float l=b>22?b:braco(p,s);float k=.8f+6*(1-ss(7,17,ln(su(p,B.S[s]))));d=smin(d,l,k);}}
  return d;}
static inline float deq(V p,const Eq*e){V q=su(p,e->a);if(e->t==0)return rc(p,e->a,e->b,e->d.x,e->d.x);
  if(e->t==1){V ba=su(e->b,e->a);float L=ln(ba);V a=mu(ba,1/L);float h=dt(q,a);float r=ln(su(q,mu(a,h)))-e->d.x+1;h=fabsf(h-L*.5f)-L*.5f+1;return fminf(fmaxf(r,h),0)+sqrtf(fmaxf(r,0)*fmaxf(r,0)+fmaxf(h,0)*fmaxf(h,0))-1;}
  float r=fminf(e->d.x,fminf(e->d.y,e->d.z))*.45f;float x=fabsf(dt(q,e->b))-e->d.x+r,y=fabsf(dt(q,e->c))-e->d.y+r,z=fabsf(dt(q,e->z))-e->d.z+r;V m=v(fmaxf(x,0),fmaxf(y,0),fmaxf(z,0));return ln(m)+fminf(fmaxf(x,fmaxf(y,z)),0)-r;}
static int ge; static inline float equip(V p){float d=1e9;ge=0;for(int i=0;i<ne;i++){float b=ln(su(p,eq[i].o))-eq[i].R;if(b>d)continue;float x=b>22?b:deq(p,&eq[i]);if(x<d){d=x;ge=i;}}return d;}
static inline float mapa(V p){return fminf(corpo(p),equip(p));}
static V lo,hi;
static int caixa(V o,V d,float*a,float*b){float t0=0,t1=1e9;float O[3]={o.x,o.y,o.z},D[3]={d.x,d.y,d.z},L[3]={lo.x,lo.y,lo.z},H[3]={hi.x,hi.y,hi.z};for(int i=0;i<3;i++){float k=1/(D[i]+(fabsf(D[i])<1e-7f?1e-7f:0));float x=(L[i]-O[i])*k,y=(H[i]-O[i])*k;if(x>y){float t=x;x=y;y=t;}t0=fmaxf(t0,x);t1=fminf(t1,y);}*a=t0;*b=t1;return t0<t1;}
static float ini0; static float raio(V o,V d,float mx){float a,b;if(ini0>1e8f)return -1;if(!caixa(o,d,&a,&b))return -1;b=fminf(b,mx);float t=fmaxf(a,ini0);for(int i=0;i<110&&t<b;i++){float h=mapa(ad(o,mu(d,t)));if(h<.04f)return t;t+=h*.88f;}return -1;}
static float sombra(V o,V d,float k){float a,b;if(!caixa(o,d,&a,&b))return 1;float t=fmaxf(a,1.2f),r=1;for(int i=0;i<46&&t<b;i++){float h=mapa(ad(o,mu(d,t)));if(h<.03f)return 0;r=fminf(r,k*h/t);t+=cl(h,.9f,14);}return cl(r,0,1);}
static V L1,L2,L3; static float pulso;
static inline V col(float r,float g,float b){return v(r,g,b);}
static const float FR=.0097f,FG=.0097f,FB=.0097f; // fundo #191919
// luz do chão numa grade 2x menor, calculada só onde aparece
static float*gr;static int GW,GH;static V cO,cF,cR,cU;static float cW,cH,cf;
static float chao(V p){float s=sombra(p,L1,9),oc=0;for(int i=1;i<5;i++){float h=i*3.5f;oc+=(h-fminf(mapa(v(p.x,h,p.z)),h))/h;}oc=1-cl(oc*.25f,0,1)*.75f;return (.018f+.075f*s)*oc;}
static float gch(int i,int j){float*q=&gr[j*GW+i];if(*q<0){V d=nm(ad(ad(mu(cF,cf),mu(cR,(i*2-cW*.5f)/(cH*.5f))),mu(cU,-(j*2-cH*.5f)/(cH*.5f))));if(d.y>-1e-3f){*q=.018f;return *q;}V p=ad(cO,mu(d,-cO.y/d.y));*q=p.x*p.x+p.z*p.z>175*175?.093f:chao(p);}return *q;}
static float chaog(V d){float w=cf/dt(d,cF),x=dt(d,cR)*w*(cH*.5f)+cW*.5f,y=-dt(d,cU)*w*(cH*.5f)+cH*.5f;x=cl(x*.5f,0,GW-1.001f);y=cl(y*.5f,0,GH-1.001f);int i=x,j=y;x-=i;y-=j;return (gch(i,j)*(1-x)+gch(i+1,j)*x)*(1-y)+(gch(i,j+1)*(1-x)+gch(i+1,j+1)*x)*y;}
static V cor(V o,V d,int*id,float*dep){
  float t=raio(o,d,1e9);float tf=d.y<0?-o.y/d.y:-1;*id=0;*dep=0;
  if(t<0||(tf>0&&tf<t)){V bg=col(FR,FG,FB);if(tf<=0)return bg;V p=ad(o,mu(d,tf));float r=sqrtf(p.x*p.x+p.z*p.z);float fd=1-ss(70,165,r);*id=0;if(fd<=0)return bg;
    float li=chaog(d);return ad(mu(bg,1-fd),mu(col(li,li*.985f,li*.97f),fd));}
  V p=ad(o,mu(d,t));float db=corpo(p),de=equip(p);int g=ge;const float e=.12f;V n=nm(v(mapa(v(p.x+e,p.y,p.z))-mapa(v(p.x-e,p.y,p.z)),mapa(v(p.x,p.y+e,p.z))-mapa(v(p.x,p.y-e,p.z)),mapa(v(p.x,p.y,p.z+e))-mapa(v(p.x,p.y,p.z-e))));
  *dep=t;V al;float sp=.25f,gl=28,em=0,hl=0;
  if(db<=de){*id=1;al=col(.47f,.462f,.455f);
    float ho=0,sh=0,sn=0;for(int s=0;s<2;s++){float f=perna(p,s);if(f<1.6f){V q=su(p,B.Q[s]),a=su(B.K[s],B.Q[s]);float k=dt(q,a)/dt(a,a);if(k>-.6f&&k<.44f&&dt(su(p,B.P),B.u)<12)sh=1;V fd=nm(su(B.T[s],B.A[s]));V m=su(p,B.A[s]);V dn=nm(su(su(B.A[s],B.K[s]),mu(fd,dt(su(B.A[s],B.K[s]),fd))));if(dt(m,dn)>-2.6f&&ln(m)<24)sn=dt(m,dn)>3.7f?2:1;}}
    {float ku=dt(su(p,B.P),B.u);if(ku<8.5f&&ku>-13&&ln(su(p,B.P))<23)sh=1;for(int s=0;s<2;s++)if(ku<8.5f&&el(p,&M[GLUTEO][s])<2)sh=1;for(int s=0;s<2;s++)if(braco(p,s)<.7f)sh=0;}
    if(sh)al=col(.045f,.045f,.048f),sp=.08f,gl=10,*id=1000; if(sn>1)al=col(.55f,.55f,.56f),sp=.2f,*id=1002;else if(sn)al=col(.03f,.03f,.032f),sp=.3f,*id=1001;
    for(int k=0;k<14;k++)if(on[k])for(int s=0;s<2;s++){const El*me=&M[k][s];float ed=el(p,me);if(k==QUADRICEPS)ed=smin(ed,smin(el(p,&vm[s])+.5f,el(p,&vl[s])+.3f,5),5);if(k==PANTURRILHA)ed=smin(ed,el(p,&gl2[s]),2);if(k==PEITO){ed=smin(ed,rc(p,ad(me->c,mu(B.u,1.5f)),ad(B.S[s],ad(mu(B.f,5.f),mu(B.u,-5.f))),4.8f,3.2f),5);ed=smin(ed,rc(p,ad(me->c,mu(B.u,3.f)),at(B.P,B.u,50,B.f,7.2f,Lz,(s?-1:1)*2.6f),4.6f,3.6f),3);}float w=1-ss(.15f,1.5f,ed);if(k!=OMBRO&&k!=BICEPS&&k!=TRICEPS){float a0=fminf(braco(p,0),braco(p,1));w*=ss(.2f,1.2f,a0-db);}else w*=1-ss(.3f,1.2f,braco(p,s)-db);if(w>.01f){V q=su(p,me->c);float fx=k==PEITO?dt(q,me->Y)+.02f*dt(q,me->X)*dt(q,me->X)*.6f:dt(q,me->X)*(1+.018f*fabsf(dt(q,me->Y)));float fi=.5f+.5f*sinf(fx*3.3f);w*=.80f+.20f*fi;}if(aux[k])w*=.999f;if(w>hl)hl=w,ho=aux[k];}
    V O=ho>0?col(.80f,.27f,.03f):col(.95f,.10f,.0f);{float hk=cl(hl*1.15f,0,1);al=ad(mu(al,1-hk),mu(col(.47f,.462f,.455f),hk));}al=ad(mu(al,1-hl),mu(O,hl));em=ho>0?hl*.02f:hl*(.07f+.17f*pulso);sp=sp*(1-hl)+.35f*hl;
  }else{*id=2+g;int m=eq[g].m;float li0=1;if(m==4){m=1;float q=p.x/14+fase*8.857f;q-=floorf(q);if(n.y>.7f&&fabsf(p.z)<17)li0=q<.16f?3.2f:1;}al=m==0?col(.36f,.37f,.39f):m==1?col(.035f,.035f,.038f):m==2?col(.075f,.075f,.08f):col(.8f,.12f,0);al=mu(al,li0);sp=m==0?.9f:.2f;gl=m==0?60:22;}
  float ao=0,w=1;for(int i=1;i<6;i++){float h=i*1.7f;ao+=w*(h-fminf(mapa(ad(p,mu(n,h))),h));w*=.72f;}ao=cl(1-ao*.13f,.12f,1);
  float s=dt(n,L1)>0?sombra(ad(p,mu(n,.25f)),L1,11):0,d1=fmaxf(dt(n,L1),0)*s,d2=fmaxf(dt(n,L2)*.5f+.5f,0),fr=powf(1-fmaxf(-dt(n,d),0),3.2f),d3=fmaxf(dt(n,L3),0);
  V h=nm(su(L1,d));float sb=powf(fmaxf(dt(n,h),0),gl)*sp*s;float amb=.16f+.12f*(n.y*.5f+.5f);
  V li=ad(ad(mu(col(1.0f,.97f,.93f),1.6f*d1),mu(col(.75f,.85f,1.0f),.24f*d2*d2*ao)),ad(mu(col(1,1,1),amb*ao),mu(col(1.0f,.98f,.96f),1.15f*d3*(.3f+fr)*ao)));
  V c=v(al.x*li.x+sb*.7f,al.y*li.y+sb*.7f,al.z*li.z+sb*.7f);c=ad(c,mu(col(.8f,.88f,1),fr*.10f*ao*((*id==1||*id>=1000)?1:.4f)));return ad(c,mu(col(1,.17f,0),em));}
static float tm(float x){x=x*1.0f;x=x*(1+x*.12f)/(1+x*.55f);x=cl(x,0,1);return x<=.0031308f?12.92f*x:1.055f*powf(x,1/2.4f)-.055f;}
int main(int c,char**a){int W=atoi(a[1]),H=atoi(a[2]);FILE*f=fopen(a[3],"rb"),*fm=c>4?fopen(a[4],"wb"):0;float hd0[16];float*Z=0;V*im=malloc(sizeof(V)*W*H);int*ids=malloc(4*W*H);float*dp=malloc(4*W*H);unsigned char*ou=malloc(W*H*3);
  L1=nm(v(.55f,1.0f,.62f));L2=nm(v(-.6f,.35f,.7f));
  while(fread(hd0,4,16,f)==16){ // camera(3) alvo(3) foco pulso mascara ne az -
    V co=v(hd0[0],hd0[1],hd0[2]),ta=v(hd0[3],hd0[4],hd0[5]);float fo=hd0[6];pulso=hd0[7];int mk0=(int)hd0[8];ne=(int)hd0[9];fase=hd0[10];plana=(int)hd0[11];ar=hd0[12];for(int i=0;i<14;i++)on[i]=mk0>>i&1,aux[i]=(int)hd0[13]>>i&1;
    V fw=nm(su(ta,co)),ri=nm(cr(fw,v(0,1,0))),up=cr(ri,fw);L1=nm(ad(ad(mu(ri,-.55f),v(0,1.05f,0)),mu(fw,-.75f)));L2=nm(ad(mu(ri,.9f),mu(fw,-.5f)));L3=nm(ad(ad(mu(ri,.6f),v(0,.5f,0)),mu(fw,.8f)));
    if(fread(&B,sizeof(V),29,f)!=29)break; float x[14];lo=v(1e9,1e9,1e9);hi=v(-1e9,-1e9,-1e9);
    #define INC(p,r) {V q_=p;float r_=r;lo=v(fminf(lo.x,q_.x-r_),fminf(lo.y,q_.y-r_),fminf(lo.z,q_.z-r_));hi=v(fmaxf(hi.x,q_.x+r_),fmaxf(hi.y,q_.y+r_),fmaxf(hi.z,q_.z+r_));}
    for(int i=0;i<ne;i++){if(fread(x,4,14,f)!=14)return 1;Eq*e=&eq[i];e->t=x[0];e->m=x[1];e->a=v(x[2],x[3],x[4]);e->b=v(x[5],x[6],x[7]);e->c=v(x[8],x[9],x[10]);e->d=v(x[11],x[12],x[13]);if(e->t==2){e->z=cr(e->b,e->c);e->o=e->a;e->R=ln(e->d);}else{e->o=mu(ad(e->a,e->b),.5f);e->R=ln(su(e->a,e->b))*.5f+e->d.x;}
      if(e->t==2){float rx=fabsf(e->b.x)*e->d.x+fabsf(e->c.x)*e->d.y+fabsf(e->z.x)*e->d.z,ry=fabsf(e->b.y)*e->d.x+fabsf(e->c.y)*e->d.y+fabsf(e->z.y)*e->d.z,rz=fabsf(e->b.z)*e->d.x+fabsf(e->c.z)*e->d.y+fabsf(e->z.z)*e->d.z;INC(v(e->a.x-rx,e->a.y-ry,e->a.z-rz),0)INC(v(e->a.x+rx,e->a.y+ry,e->a.z+rz),0)}else{INC(e->a,e->d.x)INC(e->b,e->d.x)}}
    monta();INC(B.P,18)INC(cT,28)INC(B.hc,15)for(int s=0;s<2;s++){INC(B.S[s],12)INC(B.E[s],8)INC(B.H[s],8)INC(B.Q[s],14)INC(B.K[s],10)INC(B.A[s],8)INC(B.T[s],7)}lo.y=fmaxf(lo.y,-1);
    #define RY(px,py) nm(ad(ad(mu(fw,fo),mu(ri,((px)-W*.5f)/(H*.5f))),mu(up,-((py)-H*.5f)/(H*.5f))))
    cO=co;cF=fw;cR=ri;cU=up;cW=W;cH=H;cf=fo;GW=W/2+2;GH=H/2+2;if(!gr)gr=malloc(4*GW*GH);for(int k=0;k<GW*GH;k++)gr[k]=-1;
    // primeira passada por blocos 8x8: até onde o raio pode avançar sem tocar em nada
    int TW=(W+7)/8,TH=(H+7)/8;static float*ti;if(!ti)ti=malloc(4*TW*TH);V m0=su(lo,v(9,9,9)),m1=ad(hi,v(9,9,9));
    for(int y=0;y<TH;y++)for(int i=0;i<TW;i++){V d=RY(i*8+4.f,y*8+4.f);V sl=lo,sh=hi;lo=m0;hi=m1;float a,b,t=1e9;float kr=6.4f/(H*.5f)/fo*1.02f;if(caixa(co,d,&a,&b)){t=a;int hit=0;for(int q=0;q<90&&t<b;q++){float h=mapa(ad(co,mu(d,t))),r=t*kr;if(h<r+.05f){hit=1;break;}t+=(h-r)*.88f/(1+kr);}if(!hit&&t>=b)t=1e9;}lo=sl;hi=sh;ti[y*TW+i]=t<1e8f?t*.995f-1.f:t;}
    #define TI(x,y) ini0=ti[((y)/8)*TW+(x)/8]
    for(int y=0;y<H;y++)for(int i=0;i<W;i++){int k=y*W+i;TI(i,y);im[k]=cor(co,RY(i+.5f,y+.5f),&ids[k],&dp[k]);}
    for(int y=0;y<H;y++)for(int i=0;i<W;i++){int k=y*W+i,bo=0;for(int q=0;q<4;q++){int X=i+(q==0)-(q==1),Y=y+(q==2)-(q==3);if(X<0||Y<0||X>=W||Y>=H)continue;int j=Y*W+X;if(ids[j]!=ids[k]||fabsf(dp[j]-dp[k])>2.2f)bo=1;}
      V s=im[k];TI(i,y);if(bo){static const float O[4][2]={{.375f,.125f},{.875f,.375f},{.125f,.625f},{.625f,.875f}};V z=v(0,0,0);int q0;float q1;for(int q=0;q<4;q++){V e=cor(co,RY(i+O[q][0],y+O[q][1]),&q0,&q1);z=ad(z,v(tm(e.x),tm(e.y),tm(e.z)));}s=mu(z,.25f);}else s=v(tm(s.x),tm(s.y),tm(s.z));
      float g=(s.x==s.y&&s.y==s.z&&ids[k]==0&&dp[k]==0&&s.x<.0985f)?0:((k*7919u%1000)/1000.f-.5f)*1.2f;ou[k*3]=cl(s.x*255+.5f+g,0,255);ou[k*3+1]=cl(s.y*255+.5f+g,0,255);ou[k*3+2]=cl(s.z*255+.5f+g,0,255);}
    fwrite(ou,1,W*H*3,stdout);fflush(stdout);if(fm){for(int k=0;k<W*H;k++)ou[k]=ids[k]>0;fwrite(ou,1,W*H,fm);fflush(fm);}}
  (void)Z;(void)c;return 0;}
