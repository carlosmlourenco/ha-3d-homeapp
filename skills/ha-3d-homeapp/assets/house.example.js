// An invented flat, 10 x 8 m. Copy this file and describe your own home.
// All measures are in metres. x grows to the right of the plan, y grows downwards.
window.HOUSE = {
 name: 'Example home', lang: 'en-GB',
 lat: 55.7, lon: 12.6,   // city level is enough (this is Copenhagen)
 bearing: 60,            // compass bearing of the +x side of the plan
 outdoor: '6°', status: 'Everything closed', wallColor: '#e4dfd6',
 rooms: {
  master:  {name:'Bedroom', rects:[[0,0,3.6,3.6]], floor:'carpet', lamp:[1.8,1.8], label:[1.7,2.9], blind:80, on:false},
  bath:    {name:'Bathroom', rects:[[3.6,0,5.8,2.4]], floor:'tile', lamp:[4.7,1.2], small:true, on:true},
  hall:    {name:'Hall', rects:[[3.6,2.4,5.8,3.6]], floor:'wood', small:true, daylight:.4},
  kids:    {name:'Kids', rects:[[5.8,0,10,3.6]], floor:'wood', lamp:[7.9,1.8], label:[7.7,2.7], blind:100, on:false},
  kitchen: {name:'Kitchen', rects:[[0,3.6,3.4,8]], floor:'tile', lamp:[1.7,5.6], label:[2.2,4.4], blind:100, on:true},
  living:  {name:'Living room', rects:[[3.4,3.6,10,8]], floor:'wood', lamp:[6.6,5.8], label:[6.7,6.4], blind:100, on:false}
 },
 walls: [
  // far walls: full height
  {y:0, from:0, to:10, h:'back'},
  {x:0, from:0, to:8, h:'back', windows:[{from:1, to:2.6, sill:.8, head:2.2, room:'master', curtain:true}, {from:5, to:6.6, sill:1.1, head:2.2, room:'kitchen'}]},
  // inner walls
  {x:3.6, from:0, to:3.6, h:'mid', doors:[{from:2.6, to:3.4}]}, {x:5.8, from:0, to:3.6, h:'mid', doors:[{from:2.6, to:3.4}]},
  {y:2.4, from:3.6, to:5.8, h:'mid', doors:[{from:4.3, to:5.1}]}, {y:3.6, from:0, to:10, h:'mid', color:'#b5583c', doors:[{from:3.8, to:5.6, frame:false}]},
  // walls next to the camera: low, so the rooms stay visible
  {y:8, from:0, to:10, h:'low', windows:[{from:.8, to:2.4, sill:.9, head:2.2, room:'kitchen'}, {from:4.2, to:6.2, sill:.2, head:2.3, room:'living'}, {from:7.2, to:9.2, sill:.2, head:2.3, room:'living'}]},
  {x:10, from:0, to:8, h:'low', windows:[{from:1, to:2.6, sill:.9, head:2.2, room:'kids'}], doors:[{from:4.2, to:5.1, frame:false}]}
 ],
 items: [
  {type:'bed', x:.9, y:.1, w:1.6, d:2.05, wood:'#c9a77a', blanket:'#2f5d73'}, {type:'nightstand', x:.35, y:.1, w:.42, d:.38, color:'#c9a77a', room:'master'}, {type:'nightstand', x:2.65, y:.1, w:.42, d:.38, color:'#c9a77a', room:'master'}, {type:'dresser', x:.5, y:3.15, w:1.6, d:.38, face:'n'},
  {type:'bath', x:3.7, y:.1, w:.75, d:1.7, face:'e'}, {type:'basin', x:4.65, y:.07, w:1, d:.45, room:'bath'}, {type:'toilet', x:5.15, y:1.3, w:.6, d:.4, face:'w'},
  {type:'rug', x:6.9, y:1.2, w:2, d:1.5, color:'#d9a441', inner:'#f0dcae'}, {type:'bed', x:6, y:.1, w:.95, d:1.95, wood:'#e8e6e0', blanket:'#5f9e8f'}, {type:'bed', x:8.9, y:.1, w:.95, d:1.95, wood:'#e8e6e0', blanket:'#d27a5a'}, {type:'shelf', x:7.3, y:.08, w:1.2, d:.35, h:1.3},
  {type:'counter', x:.1, y:4, w:.62, d:3.8, face:'e', color:'#f3f3f0', plain:true, top:'#5a5d60', tall:true}, {type:'fridge', x:.9, y:3.7, w:.7, d:.65, color:'#e9e9e6'}, {type:'table', x:1.75, y:5.6, w:.95, d:.95, round:true, chairs:4, chairColor:'#3d4a52'},
  {type:'rug', x:5.2, y:4.7, w:2.8, d:2.2, color:'#d8d2c4', inner:'#c3baa8'}, {type:'sofa', x:5.4, y:6.6, w:2.6, d:.95, face:'n', color:'#2f5d73', cushions:['#d9a441','#e6e0d2']}, {type:'coffeeTable', x:6.1, y:5.4, w:1, d:.7},
  {type:'tv', x:5.8, y:3.7, w:2, d:.42, color:'#c9a77a'}, {type:'armchair', x:8.3, y:5.6, w:.8, d:.8, face:'w', color:'#d9a441'}, {type:'shelf', x:3.55, y:5.4, w:.35, d:1.8, face:'e', color:'#c9a77a'}, {type:'plant', x:9.3, y:7.2, w:.5, d:.5}, {type:'plant', x:3.6, y:7.35, w:.4, d:.4, h:1.1}, {type:'floorLamp', x:9.4, y:6.5, w:.3, d:.3, room:'living'},
  {type:'robot', x:9.65, y:3.75, w:.25, d:.35, face:'w', color:'#e9e9e6'}
 ],
 robot: {dock:[9.4,3.95], cleaning:[4.6,5], color:'#e9e9e6'},
 callouts: [
  {at:[1.7,1.2,.8], lift:150, title:'18.5°', sub:'Bedroom'},
  {at:[7.9,.3,1.3], lift:120, title:'20.4°', sub:'Kids'},
  {at:[1.2,7.8,.9], lift:-90, left:true, title:s => s.lights.kitchen ? 'Light on' : 'Light off', sub:'Kitchen', tone:s => s.lights.kitchen ? 'warm' : ''},
  {at:[10,4.65,.3], lift:-130, title:'Door closed', sub:'Entrance', tone:'ok'},
  {at:[5.6,7.9,.3], lift:-90, left:true, title:'21.3° · heating', sub:'Living room', tone:'warm'}
 ],
 building: {
  faces: 150, width:20, depth:8, floors:3, myFloor:2, color:'#e2d9c8', recess:'#cfc4b0', trim:'#8f9a94',
  facade: [{type:'window', from:1, to:2.6, room:'kitchen'}, {type:'window', from:4.2, to:6.2, room:'living'}, {type:'window', from:7.2, to:9.2, room:'living'}, {type:'window', from:11, to:13}, {type:'balcony', from:14.5, to:19}],
  door:10.1, cars:[{at:12.5, color:'#a63a2e'}],
  callouts: [{at:[1.8,8.1,6.2], lift:170, left:true, title:s => s.lights.kitchen ? 'Light on' : 'Light off', sub:'Kitchen', tone:s => s.lights.kitchen ? 'warm' : ''}, {at:[8.2,8.1,6.2], lift:230, title:s => s.lights.living ? 'Light on' : 'Light off', sub:'Living room', tone:s => s.lights.living ? 'warm' : ''}]
 },
 cards: [{title:'Using now', value:'310', unit:'W', note:'Example value'}, {title:'Solar today', value:'4.2', unit:'kWh', note:'Example value'}, {title:'Robot vacuum', value:'100%', note:'Docked, example value'}],
 pages: [
  {icon:'temp', title:'Climate', sub:'21.3° at home · 6° outside',
   ac:[{name:'Living room', now:21.3, set:22, on:true}, {name:'Bedroom', now:18.5, set:18, on:false}, {name:'Kids', now:20.4, set:21, on:true}],
   rows:[['Hall','20.1°'],['Humidity','46%'],['Windows','Closed','g']]},
  {icon:'bolt', title:'Energy', sub:'310 W now',
   cards:[{title:'Using now', value:'310', unit:'W', note:'Example value'}, {title:'Solar today', value:'4.2', unit:'kWh', note:'Example value'}, {title:'Cost this month', value:'€41.60', note:'Example value'}],
   columns:{title:'This week, kWh', items:[['Mon',7.4],['Tue',8.1],['Wed',6.2],['Thu',9.3],['Fri',7.9],['Sat',11.2],['Sun',10.4]]},
   bars:{title:'This month', unit:'kWh', items:[['Heating and cooling',74],['Kitchen',46],['Washing',28],['Lights',12]]}}
 ]
};
