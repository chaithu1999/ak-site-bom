const {chromium}=require('playwright');const ExcelJS=require('exceljs');const sharp=(()=>{try{return require('sharp')}catch(e){return null}})();
const D='/tmp/claude-0/-home-claude/8630dd7a-42e4-5950-909c-dcb335b60bf0/scratchpad';
const res=[];const ok=(n,c,x)=>{res.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?'  → '+x:''));};
// tiny valid jpeg (1x1) -> use a canvas-made one in page instead; blob route serves PNG
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC','base64');
const store=new Map();const pages=new Set();const blobs=new Set();let hangWrites=0,failWrites=0,uploadFail=false,writes=0;
function snapAll(){return [...store.entries()].filter(([k])=>k.startsWith('sites/')).map(([k,v])=>({id:k.slice(6),data:v}));}
async function pushAll(){for(const p of pages){try{await p.evaluate(()=>window.__push&&window.__push())}catch(e){}}}
const INIT=(opts)=>{
 window.__saves=[];window.__uploaded=[];window.__deleted=[];
 const subs=[];const known={};
 const store={sites:[],prices:null};
 window.__push=async()=>{const s=await window.__getStore();subs.forEach(f=>f(s));};
 window.__setStore=null;
 const mkDoc=(path)=>({
  set:async(d)=>{const r=await window.__dbSet(path,JSON.stringify(d));if(r!=='ok'){const e=new Error(r);e.code=r;throw e;}},
  delete:async()=>{await window.__dbDel(path)},
  onSnapshot:(cb,err)=>{subs.push(async(s)=>{const d=s.prices;cb({exists:!!d,data:()=>d})});window.__getStore().then(s=>cb({exists:!!s.prices,data:()=>s.prices}));}
 });
 let prev={};
 window.claude={use:async n=>{
  if(n==='downloads')return{save:async r=>{const ab=await new Response(r.data).arrayBuffer();const u=new Uint8Array(ab);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({filename:r.filename,b64:btoa(s)});return{status:'saved'}}};
  if(n==='user')return{can:async()=>opts.readOnly?false:true};
  if(n==='assets'){if(opts.noAssets)return null;return{upload:async b=>{const r=await window.__upload();if(r==='fail'){const e=new Error('x');e.code='network';throw e;}window.__uploaded.push(r);return{id:r,url:'/_blob/'+r,sizeBytes:b.size,contentType:b.type}},delete:async id=>{window.__deleted.push(id);await window.__delBlob(id)}}}
  if(n==='db'){if(opts.noDb)return null;return{
   doc:(p)=>mkDoc(p),
   collection:(c)=>({onSnapshot:(cb,err)=>{
     const handler=(s)=>{
       const cur={};s.sites.forEach(x=>cur[x.id]=x.data);
       const ch=[];Object.keys(cur).forEach(id=>{if(!prev[id])ch.push({type:'added',doc:{id,data:()=>cur[id]}});else if(JSON.stringify(prev[id])!==JSON.stringify(cur[id]))ch.push({type:'modified',doc:{id,data:()=>cur[id]}});});
       Object.keys(prev).forEach(id=>{if(!cur[id])ch.push({type:'removed',doc:{id,data:()=>prev[id]}})});
       prev=cur;cb({metadata:{fromCache:false},size:Object.keys(cur).length,docChanges:()=>ch});};
     subs.push(handler);window.__getStore().then(handler);}})
  }}
  return null;}};
};
async function mk(b,opts={},seed){
 const ctx=await b.newContext({viewport:{width:1100,height:900}});
 await ctx.addInitScript(INIT,opts);if(seed)await ctx.addInitScript(seed);
 await ctx.route('**/exceljs.min.js',r=>r.fulfill({path:D+'/xt/node_modules/exceljs/dist/exceljs.min.js',contentType:'text/javascript'}));
 await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
 await ctx.route('**/_blob/*',r=>{const id=r.request().url().split('/_blob/')[1];blobs.has(id)?r.fulfill({body:PNG,contentType:'image/png'}):r.fulfill({status:404,body:''})});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_FAILED|404/.test(m.text()))errs.push(m.text())});
 await p.exposeFunction('__getStore',()=>({sites:snapAll(),prices:store.get('settings/prices')||null}));
 await p.exposeFunction('__dbSet',async(path,j)=>{if(hangWrites>0){hangWrites--;return new Promise(()=>{})};if(failWrites>0){failWrites--;return'network'};writes++;console.log('W',Date.now()%100000,path,JSON.parse(j).rooms.length,JSON.parse(j).rooms.map(r=>r.name).join(',')+' loc='+JSON.parse(j).loc);store.set(path,JSON.parse(j));setTimeout(pushAll,30);return'ok'});
 await p.exposeFunction('__dbDel',async(path)=>{store.delete(path);setTimeout(pushAll,30)});
 let n=0;await p.exposeFunction('__upload',async()=>{if(uploadFail)return'fail';const id=(Date.now().toString(16)+(n++).toString(16)+'0123456789abcdef0123456789abcdef').slice(0,32).replace(/./,(m)=>m);blobs.add(id);return id});
 await p.exposeFunction('__delBlob',async(id)=>{blobs.delete(id)});
 pages.add(p);
 return{ctx,p,errs};
}
const URL='file://'+D+'/site-bom-builder.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await chromium.launch();
 // ---- User A
 const A=await mk(b);const p=A.p;await p.goto(URL);
 await p.waitForSelector('#stateCard .card h2');
 ok('empty store shows No sites yet',/No sites yet/.test(await p.locator('#stateCard').innerText()));
 ok('status label not stuck on connecting',!/Connecting/.test(await p.locator('#saveState').innerText()),await p.locator('#saveState').innerText());
 await p.click('[data-state="new"]');
 await p.fill('#siteName','Sharma Residence');await p.fill('#siteLoc','Kakinada');
 await p.fill('.room-name','Master Bedroom');
 await sleep(1500);
 ok('site written online',[...store.keys()].some(k=>k.startsWith('sites/')));
 const rec=[...store.values()].find(v=>v&&v.site);ok('stored name',rec&&rec.site==='Sharma Residence'&&rec.rooms[0].name==='Master Bedroom');
 ok('status says Saved online',/Saved online/.test(await p.locator('#saveState').innerText()),await p.locator('#saveState').innerText());
 await p.fill('#siteLoc','Kakinada 2');await p.click('#btnSave');await sleep(1200);
 ok('Save button saves & confirms',/Saved online/.test(await p.locator('#toast').innerText())&&[...store.values()].find(v=>v&&v.site).loc==='Kakinada 2',await p.locator('#toast').innerText());
 // photos: room
 await p.setInputFiles('#fileUp',{name:'a.png',mimeType:'image/png',buffer:PNG});
 // need pendingTarget -> click Upload via chooser
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.roominfo [data-photo="up"]')]);
 await fc.setFiles({name:'a.png',mimeType:'image/png',buffer:PNG});
 await p.waitForSelector('.roominfo .thumb');
 ok('room photo thumb appears',await p.locator('.roominfo .thumb').count()===1);
 await sleep(1200);
 ok('photo id saved in site doc',[...store.values()].find(v=>v&&v.site).rooms[0].photos.length===1);
 ok('thumb image loads',await p.locator('.roominfo .thumb img').evaluate(i=>i.complete&&i.naturalWidth>0));
 // gang photo via camera input
 const [fc2]=await Promise.all([p.waitForEvent('filechooser'),p.click('.gang [data-photo="up"]')]);
 await fc2.setFiles({name:'b.png',mimeType:'image/png',buffer:PNG});
 await p.waitForFunction(()=>document.querySelectorAll('.gang .thumb').length===1);
 ok('gang photo added (camera input single)',await p.locator('.gang .thumb').count()>=1);
 // lightbox
 await p.click('.roominfo .thumb');ok('lightbox opens',await p.locator('#lightbox').isVisible());
 ok('lightbox caption',/Master Bedroom/.test(await p.locator('#lbCap').innerText()),await p.locator('#lbCap').innerText());
 await p.click('#lbClose');ok('lightbox closes',!(await p.locator('#lightbox').isVisible()));
 // gang contents
 await p.fill('.gang input[data-k="sw"]','3');
 // gang box quantity
 await p.click('.gang [aria-label="Increase Number of such gang boxes"]');await p.click('.gang [aria-label="Increase Number of such gang boxes"]');await p.click('.gang [aria-label="Increase Number of such gang boxes"]');
 ok('qty stepper reaches 4',(await p.locator('.gang input[aria-label="Number of such gang boxes"]').inputValue())==='4');
 for(let i=0;i<6;i++)await p.click('.gang [aria-label="Decrease Number of such gang boxes"]');
 ok('qty never below 1',(await p.locator('.gang input[aria-label="Number of such gang boxes"]').inputValue())==='1',await p.locator('.gang input[aria-label="Number of such gang boxes"]').inputValue());
 await p.fill('.gang input[aria-label="Number of such gang boxes"]','4');await sleep(100);
 // duplicate room clears photos
 await p.click('[data-dup="room"]');await sleep(300);
 const rooms=await p.evaluate(()=>[...document.querySelectorAll('.room')].map(r=>r.querySelectorAll('.thumb').length));
 ok('duplicate room has no photos',rooms.length===2&&rooms[1]===0,JSON.stringify(rooms));
 console.log('T cob start',Date.now()%100000);
 // custom light type
 await p.click('#tab-light');await p.click('[data-add="light"]');
 const lt=p.locator('input[data-ltype]').first();await lt.fill('cob');await lt.blur();
 ok('typed cob becomes COB',(await lt.inputValue())==='COB',await lt.inputValue());
 await lt.fill('Pendant');await lt.blur();await p.fill('input[data-k="qty"][data-l]','3');
 await p.click('#tab-sum');ok('summary shows custom type Pendant',/Pendant/.test(await p.locator('#view').innerText()));
 await lt.count();await p.click('#tab-light');const l2=p.locator('input[data-ltype]').first();await l2.fill('LED strip x');await l2.blur();
console.log('DBG',JSON.stringify(await p.evaluate(()=>[document.querySelector('#view').innerText.slice(0,600), document.querySelector('input[data-ltype]').value])));
 ok('custom strip name switches to metres',/length \(metres\)/i.test(await p.locator('#view').innerText()));
 await l2.fill('Pendant');await l2.blur();
 await p.click('#tab-auto');
 await p.click('#tab-sum');
 { const txt=await p.locator('#view').innerText(); ok('summary counts 4 boards of qty box',/Total boards\s+(\d+)/.test(txt)&&Number(txt.match(/Total boards\s+(\d+)/)[1])>=8,txt.match(/Total boards\s+(\d+)/)&&txt.match(/Total boards\s+(\d+)/)[1]); }
 await p.click('#tab-auto');
 // summary photo count + Excel photos
 await p.click('#tab-sum');ok('summary lists Photos',/Photos/.test(await p.locator('#view').innerText()));
 await p.click('#btnDownload');await p.waitForFunction(()=>window.__saves.length>0,null,{timeout:15000});
 const sv=await p.evaluate(()=>window.__saves[0]);const wb=new ExcelJS.Workbook();await wb.xlsx.load(Buffer.from(sv.b64,'base64'));
 { const au=wb.getWorksheet('Automation');let hdr=null,box=null,tot=null;au.eachRow((row,i)=>{const v=row.values;if(v[6]==='No. of Boxes')hdr=i;if(v[6]===4&&v[4]==='4 Gang')box=i;if(String(v[3]).startsWith('TOTAL'))tot=i;});
  ok('excel has No. of Boxes column & value 4',!!hdr&&!!box,hdr+'/'+box);
  const tv=au.getRow(tot).getCell(7).value;ok('excel total switches = 3 x 4 x ... formula result',tv&&tv.result>=12,JSON.stringify(tv)); }
 ok('xlsx has Photos sheet',!!wb.getWorksheet('Photos'),wb.worksheets.map(w=>w.name).join(','));
 const ph=wb.getWorksheet('Photos');ok('Photos sheet has images',ph&&ph.getImages().length>=2,ph&&ph.getImages().length);
{const v=[...store.values()].find(v=>v&&v.rooms);console.log('ERRS',A.errs.join('|'));console.log('STORE1',v.rooms.length,JSON.stringify(v.rooms.map(r=>[r.name,r.photos.length,r.lights.length,r.gangs.map(g=>g.photos.length+'/'+g.sw)])),writes, await p.locator('#saveState').innerText());}
 await sleep(1500);
 // ---- User B (shared)
 const B=await mk(b);await B.p.goto(URL);await B.p.waitForSelector('#siteName');
 ok('user B sees A\'s site',(await B.p.inputValue('#siteName'))==='Sharma Residence');
 ok('user B sees photos',await B.p.locator('.roominfo .thumb').count()===1);
 // live update B->A
 await B.p.fill('#siteLoc','Rajahmundry');await sleep(1800);
 await p.click('#tab-auto');
 ok('A gets B live edit',(await p.inputValue('#siteLoc'))==='Rajahmundry',await p.inputValue('#siteLoc'));
 // simultaneous edits to different parts of the same site
 await sleep(1500);
 await B.p.fill('#siteLoc','Amalapuram');await sleep(150);await p.fill('.room-name >> nth=0','Master Suite');console.log('N1',await p.locator('.room-name').first().inputValue());await sleep(2500);console.log('N2',await p.locator('.room-name').first().inputValue());
 {const v=[...store.values()].find(v=>v&&v.rooms);ok('merge keeps both users edits',v.loc==='Amalapuram'&&v.rooms[0].name==='Master Suite',v.loc+'|'+v.rooms[0].name);}
 await B.p.locator('#siteLoc').blur();await sleep(600);
 ok('B also sees A room rename',await B.p.locator('.room-name').first().inputValue()==='Master Suite',await B.p.locator('.room-name').first().inputValue());
 // failure + retry
 failWrites=2;await p.fill('#siteName','Sharma Villa');await sleep(900);
 ok('shows not saved while failing',/Not saved|Saving/.test(await p.locator('#saveState').innerText()),await p.locator('#saveState').innerText());
 await sleep(11000);
 ok('retry eventually saves',[...store.values()].find(v=>v&&v.site).site==='Sharma Villa'&&/Saved online/.test(await p.locator('#saveState').innerText()),await p.locator('#saveState').innerText());
 // a save that never answers must not freeze saving
 hangWrites=1;await p.fill('#siteName','Sharma Villa 2');await sleep(30000);
 ok('hung save recovers',[...store.values()].find(v=>v&&v.site).site==='Sharma Villa 2'&&/Saved online/.test(await p.locator('#saveState').innerText()),await p.locator('#saveState').innerText());
 // upload failure
 uploadFail=true;const [fc3]=await Promise.all([p.waitForEvent('filechooser'),p.click('.roominfo [data-photo="up"]')]);
 await fc3.setFiles({name:'x.png',mimeType:'image/png',buffer:PNG});await sleep(800);
 ok('upload failure toast',/Could not upload/.test(await p.locator('#toast').innerText()),await p.locator('#toast').innerText());uploadFail=false;
 // remove photo
 await p.click('.roominfo .thumb');await p.click('#lbDel');await p.click('#lbDel');await sleep(500);
 ok('photo removed & asset deleted',(await p.evaluate(()=>window.__deleted.length))===2);
 // Clear all double confirm deletes photos
{const v=[...store.values()].find(v=>v&&v.rooms);console.log('STORE',v.site,v.rooms.length,JSON.stringify(v.rooms.map(r=>[r.name,r.photos.length,r.lights.length,r.gangs.map(g=>g.photos.length+'/'+g.sw)])));}
 console.log('DBG2',JSON.stringify(await p.evaluate(()=>({tab:document.querySelector('[aria-selected=true]').id,thumbs:document.querySelectorAll('.thumb').length,gangs:document.querySelectorAll('.gang').length,rooms:S_=document.querySelectorAll('.room').length,txt:document.querySelector('#view').innerText.slice(0,200)}))));
 await p.click('.gang .thumb');await p.click('#lbClose');
 await p.click('#btnClear');await p.click('#mOk');ok('clear has 2nd step',/step 2 of 2/i.test(await p.locator('#mStep').innerText()));await p.click('#mOk');await sleep(1200);
 ok('clear wiped site online',[...store.values()].find(v=>v&&v.rooms).site==='');
 ok('clear deleted gang photos',(await p.evaluate(()=>window.__deleted.length))>=2);
 // delete site
 await p.click('#btnDelSite');await p.click('#mOk');await p.click('#mOk');await sleep(800);
 ok('site deleted online',![...store.keys()].some(k=>k.startsWith('sites/')));
 ok('A shows empty state',/No sites yet/.test(await p.locator('#stateCard').innerText()));
 ok('B shows empty after removal',await (async()=>{await sleep(500);return /No sites yet/.test(await B.p.locator('#stateCard').innerText())})());
 // ---- migration of old local data
 store.clear();
 const seed=()=>{localStorage.setItem('ak-site-bom-v2',JSON.stringify({sites:[{id:'old1',site:'Old Site',loc:'X',rooms:[{id:'r1',name:'Hall',gangs:[{id:'g1',size:'4',sw:2}]}]}],prices:{}}));};
 const M=await mk(b,{},seed);await M.p.goto(URL);await M.p.waitForSelector('#stateCard .card');
 ok('migration banner shows',await M.p.locator('#btnMove').count()===1);
 await M.p.click('#btnMove');await sleep(1500);
 ok('old site moved online',store.has('sites/old1'));
 ok('banner gone & local cleared',await M.p.locator('#btnMove').count()===0&&(await M.p.evaluate(()=>localStorage.getItem('ak-site-bom-v2')))===null);
 // ---- read-only
 const R=await mk(b,{readOnly:true});await R.p.goto(URL);await R.p.waitForSelector('#siteName');
 ok('read-only note',/view-only/i.test(await R.p.locator('#notice').innerText()));
 ok('read-only buttons disabled',await R.p.locator('#btnNewSite').isDisabled()&&await R.p.locator('#btnClear').isDisabled());
 ok('read-only status',/View only/.test(await R.p.locator('#saveState').innerText()));
 // ---- no assets
 const N=await mk(b,{noAssets:true});await N.p.goto(URL);await N.p.waitForSelector('#siteName');
 ok('no-assets hides photo buttons',await N.p.locator('[data-photo]').count()===0);
 // ---- no db
 const X=await mk(b,{noDb:true});await X.p.goto(URL);await sleep(500);
 ok('no db shows blocked card',/not available/.test(await X.p.locator('#stateCard').innerText()));
 // ---- phone layout + dark
 const ph2=await b.newContext({viewport:{width:390,height:800},colorScheme:'dark'});await ph2.addInitScript(INIT,{});
 await ph2.route('**/exceljs.min.js',r=>r.fulfill({path:D+'/xt/node_modules/exceljs/dist/exceljs.min.js',contentType:'text/javascript'}));await ph2.route(/fonts\./,r=>r.abort());
 await ph2.route('**/_blob/*',r=>r.fulfill({body:PNG,contentType:'image/png'}));
 const pp=await ph2.newPage();await pp.exposeFunction('__getStore',()=>({sites:snapAll(),prices:null}));await pp.exposeFunction('__dbSet',()=>'ok');await pp.exposeFunction('__dbDel',()=>{});await pp.exposeFunction('__upload',()=>'q');await pp.exposeFunction('__delBlob',()=>{});
 await pp.goto(URL);await pp.waitForSelector('#siteName');await sleep(300);
 ok('phone: no horizontal scroll',await pp.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),await pp.evaluate(()=>document.documentElement.scrollWidth));
 await pp.screenshot({path:D+'/xt/m3.png',fullPage:false});
 for(const [n,x] of [['A',A],['B',B],['M',M],['R',R],['N',N]]) ok('no console errors '+n,x.errs.length===0,x.errs.join('|'));
 console.log(res.join('\n'));console.log(res.filter(r=>r.startsWith('FAIL')).length+' FAIL / '+res.length);
 await b.close();
})().catch(e=>{console.log(res.join('\n'));console.error('CRASH',e);process.exit(1)});
