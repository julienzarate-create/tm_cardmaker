"use strict";
// ============================================================
// Accueil, 23 décembre 2026 : MARS et le SOLEIL dessinés par la carte graphique (WebGL), à partir de vraies données.
//  - Mars : photo globale Viking (images/accueil/mars-couleur.jpg) et relief mesuré MOLA (mars-relief.jpg), NASA / USGS,
//    domaine public (voir images/accueil/SOURCES.txt).
//  - Terraformation : `sec` secondes depuis le début de la boucle (0 = Mars d'aujourd'hui, DUREE = fin). L'atmosphère s'épaissit et
//    bleuit, l'eau remplit les VRAIES cuvettes du relief (bassin d'Hellas, puis les plaines du nord), d'abord gelée, les nuages
//    arrivent, les forêts partent des côtes, puis les lumières des villes s'allument sur la face de nuit.
//  - Soleil : granulation qui bouillonne, taches, bord assombri, petites flammes.
//  - Point 309 (24 décembre) : une boucle dure DUREE secondes (une seule constante, ci-dessous) ; température, océans, oxygène
//    et villes avancent EN MÊME TEMPS ; à la fin une tempête de poussière cache la planète et tout recommence. Jupiter et Vénus.
//  - Les programmes de la carte graphique sont préparés sans bloquer la page (KHR_parallel_shader_compile).
// Sans WebGL (ou si une image manque), `TMAstres.mars` / `.soleil`… donnent null : accueil-anime.js garde l'ancien dessin.
// Affichage seulement : ne touche ni aux cartes, ni aux RAW.
// ============================================================
(function () {
  var DUREE = 60;   // secondes d'une boucle : 120 pour revenir à deux minutes (les événements suivent)
  var BRUIT =
    'precision highp float;varying vec2 p;' +
    'float h1(vec3 q){q=fract(q*.3183099+vec3(.11,.17,.13));q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}' +
    'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);' +
    'return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),' +
    'mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
    'float fbm(vec3 x){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(x);x=x*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}';
  // Le disque occupe 1 / MARGE du canevas : le reste sert au halo de l'atmosphère (et aux flammes du Soleil).
  var MARGE_MARS = 1.12, MARGE_SOLEIL = 1.6;
  var MARS = BRUIT +
    'uniform sampler2D couleur,relief;uniform float rot,t,air,mer,gel,vert,nuages,villes,poussiere;uniform vec3 soleil;uniform vec4 foret[4],cite[2],lave;const float PI=3.14159265;' +
    'float alt(vec2 u){return texture2D(relief,u).r;}' +
    'void main(){float r=length(p);vec3 airC=mix(vec3(.95,.52,.30),vec3(.36,.64,1.),smoothstep(.15,.75,air));' +
    // Halo de l'atmosphère, hors du disque, du côté éclairé.
    'if(r>1.){float d=(r-1.)/.12,e=max(0.,dot(normalize(vec3(p,.25)),soleil)+.25);float a=exp(-d*(9.-5.5*air))*(1.-d)*e*(.28+.75*air);gl_FragColor=vec4(airC*a,a*.85);return;}' +
    'vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));float lat=asin(clamp(n.y,-1.,1.)),lon=atan(n.x,n.z)+rot*2.*PI;' +
    'vec2 u=vec2(fract(lon/(2.*PI)),.5-lat/PI);vec3 s=vec3(cos(lat)*sin(lon),n.y,cos(lat)*cos(lon));' +
    'vec3 sol=texture2D(couleur,u).rgb;sol=pow(sol,vec3(1.12))*vec3(1.06,1.10,.98);' +
    'float h=alt(u),e=1./1024.;vec2 g=vec2(alt(u+vec2(e,0.))-alt(u-vec2(e,0.)),alt(u-vec2(0.,e))-alt(u+vec2(0.,e)));' +
    'vec3 est=normalize(vec3(n.z,0.,-n.x)+1e-5),nord=cross(n,est);' +
    'float det=fbm(s*22.);float hc=h+(det-.48)*.035;' +
    // Eau : tout ce qui est sous le niveau de la mer (mer), côtes irrégulières.
    'float prof=mer-hc,eau=smoothstep(0.,.010,prof)*step(.001,mer);' +
    'vec3 nn=normalize(n-(est*g.x+nord*g.y)*2.6*(1.-eau));float lam=dot(nn,soleil),lum=dot(n,soleil);' +
    'float jour=smoothstep(-.10,.32,lum)*(.35+.65*max(0.,lam)/max(.25,max(lum,.25)));jour*=.25+.95*max(0.,lum)+.12*air;' +
    // Forêts : près de l'eau et en basse altitude d'abord, puis vers l'intérieur ; rien aux pôles ni sur les sommets.
    'float ps=abs(lat)/(PI*.5),humide=1.-smoothstep(0.,.34,hc-mer),v0=humide*.62+fbm(s*5.+3.)*.95-ps*ps*.75;' +
    'float bois=smoothstep(1.05-vert*.75,1.22-vert*.75,v0+.12)*step(.001,vert)*(1.-eau);' +
    // Forêts semées par un événement (Lichen, Arbres, Grand convoi) : elles poussent autour de leur point de départ.
    'float fo=0.;for(int i=0;i<4;i++){float w=foret[i].w;if(w>0.)fo=max(fo,smoothstep(w,w*.45,distance(s,foret[i].xyz)+(det-.5)*.22+(fbm(s*7.)-.5)*.16));}bois=max(bois,fo*(1.-eau));' +
    'vec3 herbe=mix(vec3(.25,.27,.12),vec3(.055,.15,.055),smoothstep(.30,.60,fbm(s*21.+7.)*.6+fbm(s*6.+2.)*.4)*smoothstep(.1,.8,max(vert,fo*.7)));' +
    'vec3 c=mix(sol,herbe*(.75+.7*det),bois*.86);c=mix(c,sol*vec3(.80,.78,.72),(1.-bois)*vert*.35);' +
    'vec3 mr=mix(vec3(.08,.29,.34),vec3(.015,.075,.17),smoothstep(0.,.16,prof));mr=mix(mr,vec3(.70,.82,.88)*(.75+.4*det),gel*smoothstep(.30,.62,fbm(s*9.)+gel*.35));' +
    'c=mix(c,mr,eau);' +
    // Calottes : la photo les montre déjà ; la banquise reste au nord quand l'océan arrive.
    'float gl=smoothstep(.80,.86,ps+(fbm(s*7.)-.5)*.16)*smoothstep(.02,.3,mer);c=mix(c,vec3(.90,.94,.98),gl);' +
    'vec3 col=c*jour*1.25;' +
    'vec3 demi=normalize(soleil+vec3(0,0,1));col+=vec3(1.,.93,.78)*pow(max(0.,dot(n,demi)),90.)*eau*(1.-gel)*(1.-gl)*.75;' +
    // Nuages (et leur ombre légère).
    'vec3 q=s*3.1+vec3(t*.006,0.,t*.004);float w=fbm(q+fbm(q*1.7)*1.3),nu=smoothstep(.66-nuages*.13,.90-nuages*.10,w)*nuages;' +
    'col*=1.-nu*.35;col=mix(col,vec3(1.,.99,.97)*(.10+1.15*max(0.,lum))*smoothstep(-.12,.3,lum),nu*.86);' +
    // Lumières des villes : grappes de points près des côtes, visibles la nuit et au crépuscule.
    'vec3 k=s*58.,ki=floor(k),kf=fract(k)-.5;float graine=h1(ki+5.),grappe=smoothstep(.50,.66,fbm(s*6.+11.)),pt=smoothstep(.55,.0,length(kf-(vec3(h1(ki+1.),h1(ki+2.),h1(ki+3.))-.5)*.5));' +
    'float gc=0.;for(int i=0;i<2;i++){float w=cite[i].w;if(w>0.)gc=max(gc,smoothstep(w,w*.1,distance(s,cite[i].xyz)+(fbm(s*9.)-.5)*.12));}' +
    'float cote=smoothstep(.004,.02,-prof)*(1.-smoothstep(.16,.36,hc-mer))*(1.-smoothstep(.62,.8,ps));' +
    'float ville=pt*max(step(1.-villes*.8,graine)*(.35+1.3*grappe)*cote*villes,step(1.-gc*.95,graine)*gc*1.5*(1.-eau)),nuit=1.-smoothstep(-.02,.30,lum);' +
    'col+=(vec3(1.,.74,.36)*ville*1.9+vec3(1.,.55,.2)*(grappe*cote*villes*villes*.22+gc*.10*(1.-eau)))*nuit*(1.-nu*.7);' +
    // Fleuves de lave : des veines qui coulent dans le relief, visibles de jour comme de nuit.
    'if(lave.w>0.){float dl=distance(s,lave.xyz),zl=smoothstep(.34,.06,dl),ve=smoothstep(.055,.0,abs(fbm(s*11.+vec3(0.,t*.03,0.))-.5+(h-.5)*.2));col+=(vec3(1.,.36,.05)*ve*1.5+vec3(1.,.85,.4)*ve*ve*ve+vec3(.8,.16,.02)*.22)*zl*lave.w*(1.-eau);}' +
    // Fin de la boucle : une tempête de poussière couvre la planète (elle cache la remise à zéro).
    'if(poussiere>0.){float tp=fbm(s*4.+vec3(t*.25,0.,t*.12)+fbm(s*9.-t*.1)*.8),pp=smoothstep(1.-poussiere*1.25,1.35-poussiere*1.25,tp+.12);col=mix(col,mix(vec3(.62,.33,.17),vec3(.93,.62,.38),tp)*(.05+1.05*max(0.,lum))*smoothstep(-.12,.3,lum),pp*.97);}' +
    // Atmosphère vue à travers le bord du disque.
    'float bord=pow(1.-n.z,2.6);col=mix(col,airC*(.08+.95*smoothstep(-.25,.6,lum)),bord*(.22+.62*air));col+=airC*air*.05*smoothstep(-.1,.5,lum);' +
    'float a=smoothstep(1.,.992,r);a=max(a,.25+.6*air*step(0.,lum));gl_FragColor=vec4(col*a,a);}';
  var SOLEIL = BRUIT +
    'uniform float t;void main(){float r=length(p);float an=atan(p.y,p.x);' +
    'if(r>1.){float d=r-1.,f=fbm(vec3(cos(an)*3.2,sin(an)*3.2,t*.05)),f2=fbm(vec3(cos(an)*11.,sin(an)*11.,d*5.-t*.16));' +
    'float fl=exp(-d*(30.-22.*f))*(.55+.8*f2),ha=exp(-d*7.)*.34;float a=clamp((fl+ha)*smoothstep(.6,.3,d),0.,1.);gl_FragColor=vec4(mix(vec3(1.,.36,.06),vec3(1.,.80,.40),fl)*a,a);return;}' +
    'float z=sqrt(1.-r*r);vec3 n=vec3(p,z);float c=cos(t*.012),s=sin(t*.012);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);' +
    // Granulation : grandes cellules + grain fin, déformées lentement.
    'vec3 q=n*4.5;float w=fbm(q+vec3(0.,0.,t*.03));float gros=fbm(q*1.6+w*2.6-vec3(t*.02)),fin=fbm(n*34.+w*3.+vec3(0.,t*.09,0.));' +
    'float e=.50*gros+.42*fin+.30*w;' +
    // Taches sombres et plages brillantes dans deux bandes de latitude, comme sur le vrai Soleil.
    'float bande=smoothstep(.34,.12,abs(abs(n.y)-.32)),ta=smoothstep(.655,.74,fbm(n*6.5+21.))*bande,br=smoothstep(.55,.72,fbm(n*8.+4.))*bande;' +
    'vec3 col=mix(vec3(.92,.34,.05),vec3(1.,.58,.13),smoothstep(.30,.54,e));col=mix(col,vec3(1.,.84,.38),smoothstep(.50,.68,e));col=mix(col,vec3(1.,.97,.80),smoothstep(.62,.84,e));' +
    'col+=vec3(.25,.18,.08)*br;col=mix(col,vec3(.30,.07,.01),ta*.85);' +
    'col*=.50+.68*pow(z,.55);col+=vec3(1.,.42,.08)*pow(1.-z,3.)*.38;float a=smoothstep(1.,.99,r);gl_FragColor=vec4(col*max(a,.9),1.);}';

  // Jupiter : bandes qui ondulent, Grande Tache rouge. Vénus : nuages crème étirés, atmosphère épaisse.
  var MARGE_GEANTE = 1.1;
  var GEANTE = BRUIT + 'uniform float rot,t,venus;uniform vec3 soleil;const float PI=3.14159265;' +
    'void main(){float r=length(p);vec3 airC=mix(vec3(.95,.78,.58),vec3(1.,.86,.56),venus);' +
    'if(r>1.){float d=(r-1.)/.10,e=max(0.,dot(normalize(vec3(p,.25)),soleil)+.25);float a=exp(-d*mix(9.,5.,venus))*(1.-d)*e*mix(.25,.75,venus);gl_FragColor=vec4(airC*a,a*.8);return;}' +
    'vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));float inc=mix(.17,-.35,venus);vec3 m=vec3(n.x*cos(inc)+n.y*sin(inc),n.y*cos(inc)-n.x*sin(inc),n.z);' +
    'float lat=asin(clamp(m.y,-1.,1.)),lon=atan(m.x,m.z)+rot*2.*PI;vec3 s=vec3(cos(lat)*sin(lon),m.y,cos(lat)*cos(lon));vec3 c;' +
    'if(venus<.5){' +
    'float dl=mod(lon-1.2+PI,2.*PI)-PI;vec2 g=vec2(dl/.30,(lat+.36)/.155);float gd=length(g),dans=smoothstep(1.35,.75,gd);' +
    'float w1=fbm(vec3(s.x*3.2,s.y*15.,s.z*3.2)+vec3(t*.02,0.,0.)),w2=fbm(vec3(s.x*9.,s.y*30.,s.z*9.)+w1*2.2);' +
    'float y=lat+(w1-.5)*.13+(w2-.5)*.035+.05*exp(-gd*gd*.5)*sign(lat+.36);' +
    'float b=.5+.5*sin(y*17.+1.1+sin(y*7.)*.9);b=smoothstep(.12,.88,b);c=mix(vec3(.60,.36,.21),vec3(.95,.87,.74),b);' +
    'c=mix(c,vec3(.80,.55,.34),smoothstep(.58,.78,w2)*.6);c=mix(c,vec3(.99,.95,.88),smoothstep(.62,.40,w2)*b*.30);c=mix(c,vec3(.50,.45,.42),smoothstep(.75,1.35,abs(lat))*.6);' +
    'float sp=fbm(vec3(g*2.3+vec2(sin(gd*5.-t*.15),cos(gd*5.-t*.15))*.7,3.));c=mix(c,mix(vec3(.72,.24,.12),vec3(.88,.46,.28),sp),dans);c=mix(c,vec3(.97,.90,.80),smoothstep(.22,0.,abs(gd-1.28))*.55);' +
    '}else{' +
    'float v=abs(m.y);vec3 q=vec3(s.x*2.,s.y*5.5,s.z*2.);q+=vec3(v*2.2,0.,v*1.2);float w1=fbm(q+vec3(t*.015,0.,0.)),w2=fbm(q*2.1+w1*2.4);' +
    'c=mix(vec3(.80,.52,.24),vec3(.99,.90,.68),smoothstep(.28,.66,w2*.6+w1*.45));c=mix(c,vec3(1.,.97,.86),smoothstep(.56,.74,w2)*.6);}' +
    'float lum=dot(n,soleil);vec3 col=c*(smoothstep(-.12,.35,lum)*(.10+1.12*max(0.,lum)))*(.62+.38*pow(n.z,.6))*1.08;' +
    'float bord=pow(1.-n.z,2.4);col+=airC*bord*mix(.10,.42,venus)*smoothstep(-.2,.6,lum);' +
    'float a=smoothstep(1.,.985,r);gl_FragColor=vec4(col*a,a);}';

  // Promesse : le programme prêt à dessiner, ou null. La carte graphique le prépare en parallèle quand le navigateur sait le faire.
  function programme(cv, frag, marge) {
    var gl = null; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) return Promise.resolve(null);
    var par = gl.getExtension('KHR_parallel_shader_compile');
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var v = sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 p;void main(){p=a*' + marge.toFixed(3) + ';gl_Position=vec4(a,0.,1.);}'), f = sh(gl.FRAGMENT_SHADER, frag);
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    return new Promise(function (ok) {
      (function voir(n) { if (par && n < 400 && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) setTimeout(function () { voir(n + 1); }, 25); else ok(); })(0);
    }).then(function () {
      if (gl.getProgramParameter(pr, gl.LINK_STATUS)) return outils(cv, gl, pr);
      console.warn('[TM] astres :', gl.getShaderInfoLog(f) || gl.getProgramInfoLog(pr)); return null;
    });
  }
  function outils(cv, gl, pr) {
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    var lieux = {};
    return {
      gl: gl,
      regler: function (nom, x) { var l = lieux[nom] || (lieux[nom] = gl.getUniformLocation(pr, nom)); if (Array.isArray(x)) gl[x.length === 3 ? 'uniform3fv' : 'uniform4fv'](l, x); else gl.uniform1f(l, x); },
      texture: function (nom, im, unite) {
        gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);   // refusé si la page est ouverte sans serveur (file://)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.uniform1i(gl.getUniformLocation(pr, nom), unite);
      },
      dessiner: function () {
        var n = Math.round((Math.min(900, Math.round(cv.offsetWidth * Math.min(2, window.devicePixelRatio || 1))) || 480) * window.TMAstres.finesse);
        if (cv.width !== n) { cv.width = n; cv.height = n; }
        gl.viewport(0, 0, n, n); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }
  function image(src) { return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = ko; im.src = src; }); }
  function rampe(x, a, b) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  // Où en est la terraformation à `sec` secondes, écrit pour 60 s et étiré si DUREE change. Tout avance ensemble : l'air se
  // réchauffe et s'épaissit d'abord, l'eau arrive très tôt (gelée, puis elle fond), les forêts partent lentement avant la moitié,
  // les villes s'allument assez tôt. À 55 s la poussière se lève ; à 57,6 s, cachée par elle, la planète revient à son état de départ.
  var REMISE = 57.6;
  function etapes(sec) {
    var s = sec * 60 / DUREE, x = s >= REMISE ? 0 : s, po = s >= REMISE ? 1 - rampe(s, REMISE + 0.3, 61.5) : s > 54 ? rampe(s, 54.6, 57.2) : 1 - rampe(s, -2.1, 1.5);
    return { air: 0.75 * rampe(x, 0, 30) + 0.25 * rampe(x, 20, 50), mer: x < 3.5 ? 0 : 0.10 + 0.20 * Math.min(1, (x - 3.5) / 22) + 0.13 * rampe(x, 18, 50), gel: 1 - rampe(x, 11, 27), nuages: rampe(x, 9, 44), vert: 0.35 * rampe(x, 8, 32) + 0.65 * rampe(x, 24, 54), villes: 0.45 * rampe(x, 8, 26) + 0.55 * rampe(x, 24, 52), poussiere: s < 1.5 || s > 54 ? po : 0 };
  }
  var LUMIERE = (function () { var v = [0.72, 0.48, 0.42], l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); })();
  function geante(cv, venus) {
    return programme(cv, GEANTE, MARGE_GEANTE).then(function (P) { if (!P) return null; P.regler('soleil', LUMIERE); P.regler('venus', venus); return function (rot, t) { P.regler('rot', rot - Math.floor(rot)); P.regler('t', t); P.dessiner(); }; });
  }
  window.TMAstres = {
    DUREE: DUREE,
    finesse: 1,   // baissée par accueil-anime.js sur un ordinateur lent (moins de points à calculer, même dessin)
    MARGE_MARS: MARGE_MARS, LUMIERE: LUMIERE, etapes: etapes,
    // Promesse : fonction (rotation en tours, secondes de terraformation, temps en secondes, foyers des événements), ou null.
    mars: function (cv) {
      return Promise.all([programme(cv, MARS, MARGE_MARS), image('images/accueil/mars-couleur.jpg'), image('images/accueil/mars-relief.jpg')]).then(function (r) {
        var P = r[0]; if (!P) return null;
        P.texture('couleur', r[1], 0); P.texture('relief', r[2], 1); P.regler('soleil', LUMIERE);
        return function (rot, sec, t, foyers) {
          var e = etapes(sec); P.regler('rot', rot - Math.floor(rot)); P.regler('t', t); Object.keys(e).forEach(function (k) { P.regler(k, e[k]); });
          if (foyers) Object.keys(foyers).forEach(function (k) { P.regler(k, foyers[k]); }); P.dessiner();
        };
      }).catch(function (e) { console.warn('[TM] Mars : ancien dessin gardé', e && e.message || ''); return null; });
    },
    soleil: function (cv) { return programme(cv, SOLEIL, MARGE_SOLEIL).then(function (P) { return P ? function (t) { P.regler('t', t); P.dessiner(); } : null; }); },
    jupiter: function (cv) { return geante(cv, 0); },
    venus: function (cv) { return geante(cv, 1); }
  };
})();
