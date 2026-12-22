// Pintura do capô em WebGL2. Um único shader desenha a chapa, a luminária hexagonal
// refletida, a espuma, os riscos, a fita e as gotas. A rolagem só muda os números em `estado`.
const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 cor;
uniform vec2 uRes; uniform float uT;
uniform vec3 uTinta; uniform vec2 uLuz;
uniform float uFita, uEspuma, uEnxague, uGotas;

float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n+7.1)); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*ruido(p); p=p*2.03+3.7; a*=.5; } return s; }

// altura da chapa: coroa suave, dois vincos e queda na frente
float chapa(vec2 p){
  float a=abs(p.x)-(.78-.12*p.y);
  float v=.03/(1.+exp(a*5.)); // vinco largo: chapa estampada, sem dobra
  float frente=smoothstep(.75,2.1,p.y);
  float cx=abs(p.x)<1.5?p.x*p.x:3.*abs(p.x)-2.25, cz=p.y>-.6?p.y*p.y:-1.2*p.y-.36; // reta fora do quadro: sem horizonte
  return -.036*cx-.02*cz+v-.2*frente*frente;
}
vec3 normal(vec2 p){ float e=.004;
  return normalize(vec3(chapa(p-vec2(e,0))-chapa(p+vec2(e,0)),2.*e,chapa(p-vec2(0,e))-chapa(p+vec2(0,e)))); }

// distância até o tubo de LED mais próximo
float hexa(vec2 p){ vec2 s=vec2(1.,1.7320508);
  vec2 a=mod(p,s)-s*.5,b=mod(p-s*.5,s)-s*.5; vec2 g=abs(dot(a,a)<dot(b,b)?a:b);
  return .5-max(g.x,dot(g,s*.5)); }
float quadro(vec2 q,vec2 m){ q.x+=q.y*.35; vec2 d=abs(q)-m; float f=max(d.x,d.y);
  float borda=abs(f); return f<0.?min(borda,hexa(q*.95+.3)/.95):borda; }
float leds(vec2 q){ float c=cos(.22),s=sin(.22); q=mat2(c,-s,s,c)*q;
  return min(quadro(q-vec2(-1.95,-3.),vec2(1.75,2.)),quadro(q-vec2(1.95,-3.),vec2(1.75,2.))); }

// micro-riscos circulares de lavagem mal feita
float riscos(vec2 p){ float r=0.;
  for(int k=0;k<4;k++){ float fk=float(k); vec2 q=p*(2.3+fk*1.3)+fk*17.3; vec2 i=floor(q);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); vec2 o=h2(c+fk*9.);
      vec2 d=q-c-o; float raio=.35+.6*h1(c+3.3+fk); float l=abs(length(d)-raio);
      float arco=smoothstep(.1,.7,sin(atan(d.y,d.x)*1.+o.x*6.28));
      r+=arco*smoothstep(.012+fk*.004,0.,l)*(.35+.65*o.y); } }
  return r; }

// gotas: devolve inclinação (xy) e máscara (z)
vec3 gotas(vec2 p,float esc,float dens,float px){ vec2 q=p*esc,i=floor(q); vec3 r=vec3(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); vec2 o=h2(c+esc);
    if(h1(c+esc*2.+1.7)>dens)continue; float raio=.12+.27*o.x*o.y+.08*o.x;
    vec2 d=q-c-.2-.6*o; float l=length(d)/raio; if(l<1.){ r=vec3(d/raio*(.25+l*l*.95),smoothstep(1.,1.-clamp(px*esc/raio*1.6,.07,.7),l)); } }
  return r; }

void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y; float asp=uRes.x/uRes.y;
  float retrato=smoothstep(1.2,.6,asp);
  vec3 ro=vec3(-.3,mix(1.62,1.9,retrato),mix(1.75,1.7,retrato)), alvo=vec3(.04,0.,mix(.06,.2,retrato));
  vec3 f=normalize(alvo-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  vec3 rd=normalize(uv.x*r+uv.y*u+f*mix(1.95,2.1,retrato));
  vec3 p=ro+rd*(-ro.y/rd.y);
  for(int i=0;i<11;i++) p+=rd*((p.y-chapa(p.xz))/-rd.y)*.85;
  vec2 s=p.xz; vec3 n=normal(s);

  // máscaras
  float ond=fbm(s*2.4+4.)-.5;
  float lado=s.x+s.y*.18-uFita; // <0 já polido
  float fosco=smoothstep(-.002,.002,lado);
  float fita=smoothstep(.052,.047,abs(lado));
  float espFrente=mix(-7.,3.4,uEspuma)+ond*1.5-s.y;
  float enxFrente=mix(-7.,3.6,uEnxague)+ond*1.9+.25*sin(s.x*5.)-s.y;
  float esp=smoothstep(0.,.35,espFrente)*(1.-smoothstep(0.,.5,enxFrente));
  float bolha=fbm(s*13.+uT*.02), espM=smoothstep(.42,.6,esp+(bolha-.5)*.75);
  float agua=smoothstep(-.1,.4,enxFrente)*(1.-smoothstep(1.1,2.6,enxFrente))*step(.001,uEnxague);

  // gotas sobre a vitrificação
  float mg=0., px=length(fwidth(s));
  if(uGotas>0.){ vec3 g=gotas(s,7.,.62*uGotas,px); vec3 g2=gotas(s+3.1,17.,.6*uGotas,px); if(g.z<.01)g=g2;
    mg=g.z; n=normalize(n+vec3(g.x,0.,g.y)*mg*1.15); }
  n=normalize(n+vec3(ruido(s*9.-vec2(0,uT*1.2))-.5,0.,ruido(s*9.+5.-vec2(0,uT*1.2))-.5)*.07*agua);

  vec3 v=-rd, rf=reflect(rd,n); float ct=max(dot(n,v),0.);
  float fres=.045+.955*pow(1.-ct,5.);
  float ry=max(rf.y,.05), t=(2.3-p.y)/ry; vec2 q=p.xz+rf.xz*t+uLuz;
  float aa=clamp(length(fwidth(q)),0.,.12);
  float d=leds(q), longe=exp(-max(length(q-vec2(0,-3.))-4.,0.)*.35);
  float sig=mix(.012,.2,fosco)+aa*.9, larg=.022;
  float nit=pow(larg/(larg+sig*.42),.75);
  float led=exp(-pow(max(d-larg,0.)/sig,1.35))*nit;
  float halo=exp(-d*mix(5.,3.2,fosco))*mix(.05,.16,fosco);
  float teto=.085+.03*smoothstep(.3,.7,abs(fract(q.y*.7)-.5)*2.);
  float parede=smoothstep(.42,.05,rf.y);
  vec3 amb=mix(vec3(teto),vec3(.42,.48,.53),parede*.75);

  float luz=.5+.5*n.y; float queda=smoothstep(2.3,-.9,s.y);
  vec3 base=uTinta*(.16+.8*pow(luz,6.)*mix(.32,1.,queda));
  float flo=h1(floor(s*420.)); base+=uTinta*pow(flo,26.)*.55*(1.-fosco);
  base=mix(base,mix(vec3(dot(base,vec3(.33))),base,.72)*.86+.035,fosco);
  vec3 c=base+amb*fres*1.1*(1.-.5*fosco)+vec3(1.,.985,.96)*(led*1.65+halo)*longe*(.75+fres*3.);
  if(uFita<8.&&fosco>0.){ float am=exp(-d*3.1)*longe; c+=riscos(s)*fosco*(.035+.42*am)*vec3(1.,.97,.94); }

  // gota: borda escura e brilho
  c=mix(c,c*.72+uTinta*.05,mg*.45);

  // vão do capô
  float vao=abs(abs(s.x)-(1.3-.1*s.y)); c*=mix(.08,1.,smoothstep(.007,.02,vao));
  c+=vec3(.25)*smoothstep(.03,.021,vao)*smoothstep(.014,.021,vao)*.5;

  // fita
  if(fita>0.){ float tx=.9+.1*ruido(s*vec2(40.,160.)); vec3 ft=vec3(.80,.88,.10)*tx*(.62+.38*luz)*mix(.6,1.,queda);
    ft+=halo*.8; c=mix(c,ft,fita); }
  c*=1.-.5*smoothstep(.1,.05,abs(lado))*(1.-fita)*step(0.,lado);

  // espuma
  if(espM>0.){ float b2=fbm(s*34.); float vol=fbm(s*4.5+1.);
    vec3 ec=mix(vec3(.60,.64,.67),vec3(.97,.98,.98),smoothstep(.2,.75,vol*.65+b2*.45))*mix(.72,1.,queda);
    ec*=.86+.14*smoothstep(.45,.9,esp); ec+=led*.05; c=mix(c,ec,espM); }

  c*=mix(1.,.5,smoothstep(-.5,-2.6,s.y));
  c=c/(1.+max(max(c.r,c.g),c.b)*.12);
  c=pow(max(c,0.),vec3(.4545));
  c+=(h1(gl_FragCoord.xy+fract(uT))-.5)*.012;
  cor=vec4(c,1.);
}`;

export function criarPintura(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const compila = (tipo, src) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compila(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compila(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uRes', 'uT', 'uTinta', 'uLuz', 'uFita', 'uEspuma', 'uEnxague', 'uGotas']
    .map(n => [n, gl.getUniformLocation(prog, n)]));
  let escala = 1;
  const medir = () => {
    const dpr = Math.min(devicePixelRatio || 1, canvas.clientWidth < 700 ? 2 : 1.5) * escala;
    canvas.width = Math.max(2, Math.round(canvas.clientWidth * dpr));
    canvas.height = Math.max(2, Math.round(canvas.clientHeight * dpr));
  };
  medir();
  return {
    medir,
    reduzir() { if (escala > .5) { escala *= .8; medir(); } },
    desenhar(e, t) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uT, t);
      gl.uniform3f(u.uTinta, e.r, e.g, e.b);
      gl.uniform2f(u.uLuz, e.lx, e.ly);
      gl.uniform1f(u.uFita, e.fita); gl.uniform1f(u.uEspuma, e.espuma);
      gl.uniform1f(u.uEnxague, e.enxague); gl.uniform1f(u.uGotas, e.gotas);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
