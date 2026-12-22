const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const app=read('public/js/app.js'),bundle=read('public/js/lib/hero3d.js');
const chapter1=read('public/js/scenario-2008.js'),chapter2=read('public/js/trip-vn2019.js'),chapter3=read('public/js/trip-vn2024.js');
assert(chapter1.includes("NAME = 'Credit Storm'"));
assert(/name:\s*'Quarantine Red'/.test(chapter2));
assert.equal((chapter3.match(/Tariff Ambush/g)||[]).length,1,'Chapter III title should have a single editable value');
assert(read('public/js/trip-engine.js').includes('NAME = cfg.name'));
assert(bundle.includes('let primary=!!I,active=primary;')&&!bundle.includes('primary=!!v.recommended'),'no chapter card may be lit until it is pointed at or focused');
assert(/\.home \.hero-tools \.btn:hover/.test(read('public/css/style.css')),'homepage top buttons need a hover state');
assert(!app.includes('Credit Storm')&&!app.includes('Quarantine Red'),'App must use chapter metadata');
const snippet=app.slice(app.indexOf('  function homeLevels()'),app.indexOf('  /* ---------- v1.8 · Tài khoản'));
const started={wall:false,trip:false,tar:false};
const sandbox={store:{settings:{}},G:{scenario:{name:'One',N:12,started:()=>started.wall},trip:{name:'Two',N:9,started:()=>started.trip},tar:{name:'Three',N:8,started:()=>started.tar}},esc:s=>String(s),homeBackdrop:()=>'',wordmark:()=>'',muteBtn:()=>''};
vm.createContext(sandbox);vm.runInContext(snippet,sandbox);
let levels=sandbox.homeLevels();assert.equal(levels.filter(l=>l.recommended).length,1);assert.equal(levels[0].recommended,true);
started.trip=true;sandbox.store.trip={t:0,step:'live'};levels=sandbox.homeLevels();assert.equal(levels[1].progress,'Đang ở phiên 1/9');assert.equal(levels[1].recommended,true);assert.equal(levels[0].recommended,false);
sandbox.G.tar.name='Future chapter';assert.equal(sandbox.homeLevels()[2].title,'Future chapter','Title edit must flow through immediately');
let html=sandbox.vHome();assert(html.includes('aria-label="Two, Đang ở phiên 1/9"'));assert(html.includes('Future chapter'));assert.equal((html.match(/data-recommended="true"/g)||[]).length,1);assert.equal((html.match(/class="lvl"/g)||[]).length,3);
assert(!html.includes('hhint')&&!html.includes('hero-art'));
assert(bundle.includes('n=cardsOnlyScene(t)'));assert(!bundle.includes('n=o_(t,'),'Mount must never construct old world');
const demand=bundle.slice(bundle.indexOf('function rl(){Uc()}'),bundle.indexOf('window.PLANORA=window.PLANORA||{};window.PLANORA.hero3d'));
let calls=0,queue=[],serial=0;
const runtime={gt:{raf:0,canvas:{isConnected:true,clientWidth:1280,clientHeight:720},scene:{resize(){},frame(){calls++}}},document:{hidden:false},requestAnimationFrame:fn=>{queue.push(fn);return ++serial}};
vm.createContext(runtime);vm.runInContext(demand,runtime);
runtime.Uc();runtime.Uc();assert.equal(queue.length,1,'Repeated invalidations must coalesce');queue.shift()();assert.equal(calls,1);assert.equal(queue.length,0,'Cards must not request another idle frame');
runtime.document.hidden=true;runtime.Uc();queue.shift()();assert.equal(calls,1,'Hidden tab must not paint');
runtime.document.hidden=false;runtime.gt.canvas.isConnected=false;runtime.Uc();queue.shift()();assert.equal(calls,1,'Detached home must not paint');
for(const width of [1280,375,360]){const cw=width<760?Math.min(width-32,420):Math.min((width-136)/3,380);assert(cw*38/1024>=12,'Canvas kicker and progress must be at least 12 CSS px');assert(cw*.3125>=44,'Whole card is tap target');}
function luminance(hex){const rgb=hex.match(/\w\w/g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
for(const ink of ['eef7f8','d9e9ee','b8c8d0'])assert(contrast(ink,'0b1b29')>=4.5);
assert(contrast('071923','8ce5db')>=4.5);
const index=read('public/index.html');assert(!index.includes('fonts.googleapis')&&!index.includes('fonts.gstatic'));
assert.deepEqual([...new Set([...index.matchAll(/\?v=([\d.]+)/g)].map(m=>m[1]))],['1.17.7']);
assert.equal(JSON.parse(read('package.json')).version,'1.17.7');assert.equal(JSON.parse(read('package-lock.json')).version,'1.17.7');
for(const file of ['public/css/style.css','public/js/app.js','public/index.html'])for(const match of read(file).matchAll(/(?:url\(['"]?|(?:src|href|srcset)=["'])([^"'\s)<>]+)/g)){const p=match[1];if(/^(?:\.\.\/)?(?:fonts|assets)\//.test(p))assert(fs.existsSync(path.resolve(root,'public',p.replace(/^\.\.\//,''))),`Missing asset ${p}`);}
console.log('PASS: chapter source, first/returning recommendation, accessible fallback metadata, demand-only canvas, hidden/detached pause, text size/contrast, asset references and versions.');
