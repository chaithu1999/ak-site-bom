const ExcelJS=require('exceljs');const B=require('./build.js');
const g=(o)=>Object.assign({id:Math.random().toString(36).slice(2),size:'8',name:'',sw:0,fan:0,sockS:0,sockD:0,heavy:0,twoWay:'Absent'},o);
const L=(o)=>Object.assign({type:'Panel',place:'',temp:'4K',tunable:'No',dimmable:'No',angle:'',watts:'',qty:1,note:''},o);
const st={site:'Sharma Residence',loc:'Kakinada, AP',siteType:'Retrofit',neutral:'Yes',gst:18,extras:[{id:'x1',item:'Installation',qty:1,model:'',mrp:'',disc:'',price:5000,by:'price'}],
 quote:{'board:8':{model:'AK-8M',mrp:1000,disc:10,price:900,by:'disc'},'switch':{model:'AK-SW',mrp:500,disc:'',price:450,by:'price'}},
 rooms:[
 {name:'Master Bedroom',floor:'1st floor',ceilH:10,falseCeil:'Yes',ir:'Yes',presence:1,door:0,note:'n1',devices:[{name:'Curtain motor',qty:2,note:'left'},{name:'AC controller',qty:1,note:''}],
  gangs:[g({sw:4}),g({sw:3,fan:1,heavy:1,twoWay:'Present'}),g({sockS:1}),g({sockD:2})],
  lights:[L({type:'Panel',watts:12,qty:4,angle:90}),L({type:'Strip 8mm',watts:9.6,qty:12.5,temp:'3K',dimmable:'Yes'})]},
 {name:'Kitchen',floor:'Ground floor',ceilH:'',falseCeil:'No',ir:'No',presence:0,door:1,note:'',devices:[],
  gangs:[g({sw:4}),g({sw:3,fan:1,heavy:1,twoWay:'Present'}),g({size:'4',sw:2})],lights:[L({type:'Spot',watts:7,qty:6,temp:'6K',angle:36})]},
 {name:'Guest Bedroom',floor:'1st floor',ceilH:9,falseCeil:'No',ir:'No',presence:0,door:0,note:'',devices:[{name:'curtain motor',qty:1,note:''}],
  gangs:[g({sw:4}),g({sw:5,sockS:4})],lights:[]}]};
const T=B.totals(st);console.log('boardGroups',JSON.stringify(B.boardGroups(st),null,1));
console.log('over',T.over,'watts',T.watts,'devices',JSON.stringify(T.devices));
const QT=B.quoteTotals(st);console.log('quote',JSON.stringify({mrp:QT.mrp,disc:QT.discount,sub:QT.sub,gst:QT.gstAmt,grand:QT.grand,unpriced:QT.unpriced,n:QT.lines.length}));
(async()=>{const wb=B.buildWorkbook(ExcelJS,st,'28 Nov 2026');await wb.xlsx.writeFile('out2.xlsx');
 const w2=new ExcelJS.Workbook();await w2.xlsx.readFile('out2.xlsx');
 w2.eachSheet(ws=>{console.log('\n=== '+ws.name+' rows='+ws.rowCount+' images='+ws.getImages().length);
  ws.eachRow((row,n)=>{const v=row.values.slice(1).map(x=>x&&x.formula?('='+x.formula+'→'+x.result):x);console.log(n+': '+JSON.stringify(v))});});
})();
