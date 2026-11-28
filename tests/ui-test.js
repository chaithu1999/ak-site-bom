const {chromium}=require('playwright');const fs=require('fs');const ExcelJS=require('exceljs');
const D='/tmp/claude-0/-home-claude/8630dd7a-42e4-5950-909c-dcb335b60bf0/scratchpad';
const res=[];const ok=(n,c,x)=>{res.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?'  → '+x:''));};
const INIT=()=>{window.__saves=[];window.claude={use:async n=>n==='downloads'?{save:async r=>{const ab=await new Response(r.data).arrayBuffer();const u=new Uint8Array(ab);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));window.__saves.push({filename:r.filename,size:u.length,b64:btoa(s)});return {status:'saved'}}}:null};};
async function mk(b,seed){
 const ctx=await b.newContext({viewport:{width:1100,height:900}});
 await ctx.addInitScript(INIT);
 if(seed) await ctx.addInitScript(seed);
 await ctx.route('**/exceljs.min.js',r=>r.fulfill({path:D+'/xt/node_modules/exceljs/dist/exceljs.min.js',contentType:'text/javascript'}));
 await ctx.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts|ERR_FAILED/.test(m.text()))errs.push(m.text())});
 return {ctx,p,errs};
}
const URL='file://'+D+'/site-bom-builder.html';
(async()=>{
 const b=await chromium.launch();
 const {ctx,p,errs}=await mk(b);
 await p.goto(URL);
 ok('page title is AK Site BOM',(await p.title())==='AK Site BOM',await p.title());
 ok('header shows AK Site BOM',(await p.locator('.brand h1').innerText())==='AK Site BOM');
 ok('logo image loads',await p.locator('img.logo').evaluate(i=>i.complete&&i.naturalWidth>0));
 // site details
 await p.fill('#siteName','Sharma Residence');await p.fill('#siteLoc','Kakinada, AP');
 await p.click('#segType [data-val="Retrofit"]');await p.click('#segNeutral [data-val="Yes"]');
 ok('site type + neutral selectable',await p.locator('#segType .on').innerText()==='Retrofit'&&await p.locator('#segNeutral .on').innerText()==='Yes');
 // room 1
 await p.fill('.room-name','Master Bedroom');
 await p.fill('.room input[data-k="floor"]','1st floor');await p.fill('.room input[data-k="ceilH"]','10');
 await p.click('.room [data-seg="falseCeil"][data-val="Yes"]');
 await p.click('.gang [data-seg="size"][data-val="8"]');
 const g1=p.locator('.gang').first();
 await g1.locator('input[data-k="sw"]').fill('3');await g1.locator('input[data-k="fan"]').fill('1');await g1.locator('input[data-k="heavy"]').fill('1');
 await g1.locator('input[data-k="sockD"]').fill('2');
 ok('double socket counts 2 modules (3+1+1+4=9 of 8 → over by 1)',/Over by 1/.test(await g1.locator('.fit').innerText()),await g1.locator('.fit').innerText());
 await g1.locator('input[data-k="sockD"]').fill('1');
 ok('fit text 7 of 8',/7 of 8/.test(await g1.locator('.fit').innerText()),await g1.locator('.fit').innerText());
 ok('socket labels show module size',/Single sockets \(1 module\)/i.test(await g1.innerText())&&/Double sockets \(2 modules\)/i.test(await g1.innerText()));
 await g1.locator('[data-seg="twoWay"][data-val="Present"]').click();
 await p.click('[data-add="gang"]');
 let g2=p.locator('.gang').nth(1);await g2.locator('[data-seg="size"][data-val="8"]').click();await g2.locator('input[data-k="sw"]').fill('4');
 await p.click('[data-add="gang"]');
 let g3=p.locator('.gang').nth(2);await g3.locator('[data-seg="size"][data-val="8"]').click();await g3.locator('input[data-k="sockS"]').fill('1');
 ok('three gang boxes in room 1',await p.locator('.gang').count()===3);
 // IR, sensors, devices
 await p.click('.extras [data-seg="ir"][data-val="Yes"]');await p.locator('.extras input[data-k="presence"]').fill('1');
 await p.click('[data-add="device"]');
 await p.locator('.dev input[data-k="name"]').fill('Curtain motor');
 await p.locator('.dev .step .stp[data-step="1"]').click();
 ok('other device added with qty 2',await p.locator('.dev input[data-k="qty"]').inputValue()==='2');
 // duplicate room
 await p.click('[data-dup="room"]');
 ok('duplicate room creates a copy',await p.locator('.room').count()===2&&/\(copy\)$/.test(await p.locator('.room-name').nth(1).inputValue()));
 ok('copy has gang boxes, device, floor',await p.locator('.room').nth(1).locator('.gang').count()===3&&await p.locator('.room').nth(1).locator('.dev').count()===1&&await p.locator('.room').nth(1).locator('input[data-k="floor"]').inputValue()==='1st floor');
 await p.locator('.room-name').nth(1).fill('Guest Bedroom');
 await p.locator('.room').nth(1).locator('.gang').nth(0).locator('input[data-k="sw"]').fill('4');await p.locator('.room').nth(1).locator('.gang').nth(0).locator('input[data-k="fan"]').fill('0');
 await p.locator('.room').nth(1).locator('.gang').nth(0).locator('input[data-k="heavy"]').fill('0');await p.locator('.room').nth(1).locator('.gang').nth(0).locator('input[data-k="sockD"]').fill('0');
 ok('editing the copy does not change the original',await p.locator('.gang').first().locator('input[data-k="fan"]').inputValue()==='1');
 // room 3
 await p.click('[data-add="room"]');await p.locator('.room-name').nth(2).fill('Kitchen');
 await p.locator('.room').nth(2).locator('input[data-k="floor"]').fill('Ground floor');
 await p.locator('.room').nth(2).locator('.gang input[data-k="sw"]').fill('2');
 // lighting
 await p.click('#tab-light');
 ok('lighting tab shows floor/ceiling/false ceiling',await p.locator('.room').first().locator('input[data-k="ceilH"]').inputValue()==='10'&&await p.locator('.room').first().locator('[data-seg="falseCeil"].on, [data-seg="falseCeil"][aria-pressed="true"]').first().innerText()==='Yes');
 await p.locator('[data-add="light"]').first().click();
 await p.selectOption('.light select[data-k="type"]','Strip 8mm');
 ok('strip shows watts per metre + length labels',/Watts per metre/i.test(await p.locator('.light').first().textContent())&&/Length \(metres\)/i.test(await p.locator('.light').first().textContent()));
 await p.click('.light [data-seg="temp"][data-val="4K"]');await p.fill('.light input[data-k="watts"]','9.6');await p.fill('.light input[data-k="qty"]','12.5');
 await p.locator('[data-add="light"]').nth(2).click();
 const kl=p.locator('.room').nth(2).locator('.light');await kl.locator('select[data-k="type"]').selectOption('Spot');
 await kl.locator('input[data-k="watts"]').fill('7');await kl.locator('input[data-k="qty"]').fill('6');await kl.locator('input[data-k="angle"]').fill('36');await kl.locator('[data-seg="temp"][data-val="6K"]').click();
 // summary
 await p.click('#tab-sum');const sum=await p.locator('#view').innerText();
 ok('summary: 8 modular total = 6 boards',/8 modular – total\s+6/.test(sum),sum.slice(0,600));
 ok('summary: grouped config with 2-way',/3 switches \+ 1 fan \+ 1 heavy load \+ 1 double socket · 2-way/.test(sum));
 ok('summary: identical boards counted together with rooms',/4 switches/.test(sum)&&/Master Bedroom, Guest Bedroom/.test(sum));
 ok('summary: single socket line',/1 single socket/.test(sum));
 ok('summary: total boards 7',/Total boards\s+7/.test(sum));
 ok('summary: item totals include single/double sockets + devices',/Single sockets\s+2/.test(sum)&&/Double sockets\s+1/.test(sum)&&/Curtain motor\s+4/.test(sum),sum.match(/Item totals[\s\S]{0,400}/)[0]);
 ok('summary: lighting load 162 W',/162 W/.test(sum));
 ok('summary: rooms overview grouped by floor',sum.indexOf('Ground floor')>sum.indexOf('1st floor'),'');
 // quotation
 await p.click('#tab-quote');
 const row=(name)=>p.locator('tr[data-qrow]',{has:p.locator('td.c-item',{hasText:new RegExp('^'+name+'$')})});
 const sr=row('Switch');
 ok('quote has Switch line with qty 17 nos',/17 nos/.test(await sr.locator('.c-qty').innerText()),await sr.locator('.c-qty').innerText());
 await sr.locator('[data-qf="model"]').fill('AK-SW1');await sr.locator('[data-qf="mrp"]').fill('500');await sr.locator('[data-qf="disc"]').fill('10');
 ok('typing discount % computes discounted price',await sr.locator('[data-qf="price"]').inputValue()==='450',await sr.locator('[data-qf="price"]').inputValue());
 ok('line total = qty × discounted price',/7,650\.00/.test(await sr.locator('.qtot').innerText()),await sr.locator('.qtot').innerText());
 await sr.locator('[data-qf="price"]').fill('400');
 ok('typing price computes discount %',await sr.locator('[data-qf="disc"]').inputValue()==='20',await sr.locator('[data-qf="disc"]').inputValue());
 await sr.locator('[data-qf="mrp"]').fill('600');
 ok('changing MRP keeps typed price, updates %',await sr.locator('[data-qf="price"]').inputValue()==='400'&&await sr.locator('[data-qf="disc"]').inputValue()==='33.33',await sr.locator('[data-qf="disc"]').inputValue());
 await sr.locator('[data-qf="disc"]').fill('25');await sr.locator('[data-qf="mrp"]').fill('800');
 ok('after discount entry, MRP change recomputes price',await sr.locator('[data-qf="price"]').inputValue()==='600',await sr.locator('[data-qf="price"]').inputValue());
 await sr.locator('[data-qf="price"]').fill('450');await sr.locator('[data-qf="mrp"]').fill('500');
 const br=row('8 modular board');await br.locator('[data-qf="mrp"]').fill('1000');await br.locator('[data-qf="price"]').fill('900');
 await p.click('[data-add="extra"]');
 const ex=p.locator('tr[data-qrow]').last();await ex.locator('[data-qf="item"]').fill('Installation');await ex.locator('[data-qf="price"]').fill('5000');
 let qt=await p.locator('#qtotals').innerText();
 ok('totals: sub-total = 6×900 + 17×450 + 5000 = 18,050',/18,050\.00/.test(qt),qt);
 ok('totals: GST 18% = 3,249 and grand 21,299',/3,249\.00/.test(qt)&&/21,299\.00/.test(qt),qt);
 await p.fill('#gstIn','12');qt=await p.locator('#qtotals').innerText();
 ok('changing GST % updates totals (12% → 2,166 / 20,216)',/2,166\.00/.test(qt)&&/20,216\.00/.test(qt),qt);
 ok('unpriced lines notice shown',/no discounted price/.test(qt));
 ok('quotation labelled "Discounted price"',/Discounted price/i.test(await p.locator('.qtbl').innerText()));
 // second site + price list memory
 await p.click('#btnNewSite');
 ok('new site starts blank, 2 sites in switcher',await p.inputValue('#siteName')===''&&await p.locator('#siteSel option').count()===2);
 await p.click('#tab-auto');await p.locator('.gang input[data-k="sw"]').fill('2');await p.click('#tab-quote');
 const sr2=row('Switch');
 ok('price list remembered: Switch model/MRP/price prefilled on new site',await sr2.locator('[data-qf="model"]').inputValue()==='AK-SW1'&&await sr2.locator('[data-qf="mrp"]').inputValue()==='500'&&await sr2.locator('[data-qf="price"]').inputValue()==='450');
 await p.fill('#siteName','Second Site');
 await p.selectOption('#siteSel',{index:0});
 ok('switching back to first site restores its data',await p.inputValue('#siteName')==='Sharma Residence'&&await p.locator('#segType .on').innerText()==='Retrofit');
 // reload
 await p.waitForTimeout(500);await p.reload();
 ok('data + current site survive refresh',await p.inputValue('#siteName')==='Sharma Residence'&&await p.locator('#siteSel option').count()===2&&await p.inputValue('#siteLoc')==='Kakinada, AP');
 await p.click('#tab-auto');ok('rooms/gangs survive refresh',await p.locator('.room').count()===3&&await p.locator('.gang').count()===7);
 await p.click('#tab-quote');ok('quotation prices survive refresh',await row('Switch').locator('[data-qf="price"]').inputValue()==='450');
 // excel
 await p.click('#btnDownload');await p.waitForFunction(()=>window.__saves.length>0,null,{timeout:8000});
 let sv=await p.evaluate(()=>window.__saves[0]);
 ok('Excel file name',/^AK_BOM_Sharma_Residence_\d{4}-\d{2}-\d{2}\.xlsx$/.test(sv.filename),sv.filename);
 const wb=new ExcelJS.Workbook();await wb.xlsx.load(Buffer.from(sv.b64,'base64'));
 ok('Excel has 5 sheets',wb.worksheets.map(w=>w.name).join(',')==='Automation,Lighting,Summary,Quotation',wb.worksheets.map(w=>w.name).join(','));
 ok('Excel: logo on every sheet',wb.worksheets.every(w=>w.getImages().length===1));
 ok('Excel: site name + location at top',wb.getWorksheet('Automation').getCell('C2').value==='Sharma Residence'&&wb.getWorksheet('Automation').getCell('C3').value==='Kakinada, AP');
 const qs=wb.getWorksheet('Quotation');let grand=null;qs.eachRow(r=>{if(r.getCell(6).value==='GRAND TOTAL')grand=r.getCell(9).value});
 ok('Excel: quotation grand total 20,216',grand&&grand.result===20216,JSON.stringify(grand));
 // backup / restore
 await p.click('#btnBackup');await p.waitForFunction(()=>window.__saves.length>1,null,{timeout:5000});
 sv=await p.evaluate(()=>window.__saves[1]);const bk=JSON.parse(Buffer.from(sv.b64,'base64').toString());
 ok('backup file has 2 sites + price list',bk.app==='ak-site-bom'&&bk.sites.length===2&&Object.keys(bk.prices).length>0&&/^AK_Site_BOM_backup_.*\.json$/.test(sv.filename),sv.filename);
 fs.writeFileSync(D+'/xt/backup.json',Buffer.from(sv.b64,'base64'));
 await p.selectOption('#siteSel',{index:1});
 await p.click('#btnDelSite');await p.click('#mOk');
 ok('delete site needs second confirmation (still 2 sites)',await p.locator('#siteSel option').count()===2&&/Step 2 of 2/i.test(await p.locator('#mStep').innerText()));
 await p.click('#mOk');
 ok('site deleted after 2 confirmations',await p.locator('#siteSel option').count()===1&&await p.inputValue('#siteName')==='Sharma Residence');
 await p.setInputFiles('#fileRestore',D+'/xt/backup.json');
 await p.waitForSelector('#modal',{state:'visible',timeout:3000}).catch(()=>{});ok('restore asks for confirmation',await p.locator('#modal').isVisible());
 await p.click('#mOk');
 await p.waitForTimeout(200);ok('restore brings the deleted site back',await p.locator('#siteSel option').count()===2);
 await p.setInputFiles('#fileRestore',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"hello":1}')});
 ok('bad backup file rejected with message',await p.locator('#toast').isVisible()&&/not an AK Site BOM backup/.test(await p.locator('#toast').innerText())&&!(await p.locator('#modal').isVisible()));
 // clear all
 await p.selectOption('#siteSel',{index:0});await p.click('#tab-auto');
 await p.click('#btnClear');
 ok('clear: step 1 of 2',/Step 1 of 2/i.test(await p.locator('#mStep').innerText()));
 await p.click('#mCancel');ok('cancel keeps data',await p.inputValue('#siteName')==='Sharma Residence');
 await p.click('#btnClear');await p.click('#mOk');
 ok('clear: step 2, not yet cleared',/Step 2 of 2/i.test(await p.locator('#mStep').innerText())&&await p.inputValue('#siteName')==='Sharma Residence');
 await p.click('#mOk');
 ok('clear: current site emptied, other site kept',await p.inputValue('#siteName')===''&&await p.locator('.room').count()===1&&await p.locator('#siteSel option').count()===2);
 await p.reload();ok('cleared state persists after refresh',await p.inputValue('#siteName')===''&&await p.locator('.room').count()===1);
 // restore full data again for mobile checks
 await p.setInputFiles('#fileRestore',D+'/xt/backup.json');await p.waitForSelector('#modal',{state:'visible'});await p.click('#mOk');await p.click('#tab-auto');
 ok('restore replaces cleared site by id',await p.inputValue('#siteName')==='Sharma Residence'&&await p.locator('.room').count()===3);
 // mobile
 await p.setViewportSize({width:390,height:800});
 for(const t of ['auto','light','sum','quote']){
  await p.click('#tab-'+t);
  const ov=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  ok('phone: no sideways scroll on '+t,ov<=0,'overflow '+ov);
 }
 const tb=await p.locator('.wrap.tabs').boundingBox();
 ok('phone: tab bar fixed at bottom',Math.abs((tb.y+tb.height)-800)<2,JSON.stringify(tb));
 await p.click('#tab-quote');
 ok('phone: quotation shown as cards (header hidden)',!(await p.locator('.qtbl thead').isVisible())&&await p.locator('tr[data-qrow]').first().evaluate(e=>getComputedStyle(e).display)==='grid');
 await p.click('#tab-auto');
 const hs=await p.evaluate(()=>{const m=s=>Math.min(...[...document.querySelectorAll(s)].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect().height));return {btn:m('.btn'),seg:m('.seg button'),stp:m('.step .stp'),input:m('.room input[type=text]'),tab:m('.tab')}});
 ok('phone: touch targets ≥ 40px',hs.btn>=40&&hs.seg>=44&&hs.stp>=40&&hs.input>=44&&hs.tab>=44,JSON.stringify(hs));
 const fs16=await p.evaluate(()=>[...document.querySelectorAll('input[type=text],input[type=number],select,textarea')].filter(e=>e.offsetParent).every(e=>parseFloat(getComputedStyle(e).fontSize)>=16));
 ok('phone: inputs 16px (no iOS zoom)',fs16);
 const before=await p.locator('.gang').count();await p.locator('[data-toggle="room"]').first().click();
 ok('phone: room folds away',await p.locator('.gang').count()<before&&/gang box/.test(await p.locator('.fold-sum').first().innerText()));
 await p.locator('[data-toggle="room"]').first().click();ok('room expands again',await p.locator('.gang').count()===before);
 ok('phone: Clear all + Download visible in header',await p.locator('#btnClear').isVisible()&&await p.locator('#btnDownload').isVisible());
 await p.emulateMedia({colorScheme:'dark'});await p.waitForTimeout(400);
 ok('dark theme',await p.evaluate(()=>getComputedStyle(document.body).backgroundColor)==='rgb(14, 23, 27)');
 await p.screenshot({path:D+'/xt/m_auto.png'});
 await p.click('#tab-quote');await p.waitForTimeout(300);await p.screenshot({path:D+'/xt/m_quote.png'});
 await p.click('#tab-sum');await p.waitForTimeout(300);await p.screenshot({path:D+'/xt/m_sum.png'});
 await p.emulateMedia({colorScheme:'light'});await p.setViewportSize({width:1100,height:900});await p.click('#tab-sum');await p.waitForTimeout(300);await p.screenshot({path:D+'/xt/d_sum.png'});
 ok('no console/page errors (main flow)',errs.length===0,errs.join(' | '));
 await ctx.close();

 // migration from old saved data
 const seed=()=>{if(!localStorage.getItem('__seeded')){localStorage.setItem('__seeded','1');localStorage.setItem('site-bom-builder-v1',JSON.stringify({site:'Old Site',loc:'Rajahmundry',tab:'light',rooms:[{id:'a1',name:'Hall',gangs:[{id:'g1',size:'6',name:'main',sw:2,fan:1,sock:2,heavy:0,twoWay:'Present'}],ir:'Yes',presence:1,door:0,note:'x',lights:[{id:'l1',type:'COB',place:'Ceiling',temp:'4K',tunable:'No',dimmable:'Yes',angle:24,qty:3,note:''}]}]}));}};
 const m=await mk(b,seed);await m.p.goto(URL);
 ok('migration: old site name + location kept',await m.p.inputValue('#siteName')==='Old Site'&&await m.p.inputValue('#siteLoc')==='Rajahmundry');
 ok('migration: opens on the same tab',await m.p.locator('#tab-light').getAttribute('aria-selected')==='true');
 await m.p.click('#tab-auto');
 ok('migration: old sockets become single sockets',await m.p.locator('.gang input[data-k="sockS"]').inputValue()==='2'&&await m.p.locator('.gang input[data-k="sockD"]').inputValue()==='0');
 ok('migration: gang, room, IR kept',await m.p.locator('.room-name').inputValue()==='Hall'&&await m.p.locator('.gang [data-seg="twoWay"].on').innerText()==='Present');
 await m.p.click('#tab-light');ok('migration: lights kept',await m.p.locator('.light input[data-k="angle"]').inputValue()==='24');
 ok('no errors (migration)',m.errs.length===0,m.errs.join('|'));
 await m.ctx.close();await b.close();
 console.log(res.join('\n'));console.log('\n'+res.filter(x=>x.startsWith('PASS')).length+' pass / '+res.filter(x=>x.startsWith('FAIL')).length+' fail');
})().catch(e=>{console.log(res.join('\n'));console.log('CRASH',e.message.slice(0,900));process.exit(1)});
