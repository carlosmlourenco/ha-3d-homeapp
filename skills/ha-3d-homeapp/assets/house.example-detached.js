// An invented detached house: two floors, pitched roof, garage, pool and a sloping garden.
// Copy this file for a house. For a flat, start from house.example.js.
// All measures are in metres. Both floors and the garden share the same x and y.
window.HOUSE = {
 name:'Example house', lang:'en-GB',
 lat:55.7, lon:12.6,     // city level is enough (this is Copenhagen)
 bearing:75,             // compass bearing of the +x side of the plan
 outdoor:'17°', status:'Everything closed', wallColor:'#e9e3d8',
 floors:[
 {name:'Ground floor',
  rooms:{
   study:{name:'Study', rects:[[0,0,3.6,3.6]], lamp:[1.8,1.8], label:[1.9,2.7], blind:100, on:false},
   hall:{name:'Hall', rects:[[3.6,0,6,3.6],[6,2,10,3.6]], lamp:[7.6,2.8], label:[7.6,2.8], small:true, daylight:.4, on:false},
   wc:{name:'WC', rects:[[6,0,8,2]], floor:'tile', lamp:[7,1], small:true, on:false},
   utility:{name:'Utility', rects:[[8,0,10,2]], floor:'tile', lamp:[9,1], small:true, on:false},
   living:{name:'Living room', rects:[[0,3.6,6,8]], lamp:[3,5.8], label:[4.1,7.3], blind:100, on:true},
   kitchen:{name:'Kitchen', rects:[[6,3.6,10,5.2],[6,5.2,8.2,8]], floor:'tile', lamp:[7.6,5], label:[7.5,6.9], blind:100, on:true},
   entrance:{name:'Entrance', rects:[[8.2,5.2,10,8]], floor:'tile', lamp:[9.1,6.6], label:[9.1,7.2], small:true, on:false},
   garage:{name:'Garage', rects:[[10,0,14,5]], floor:'concrete', lamp:[12,2.5], label:[12.2,4.3], daylight:.2, on:false}
  },
  outside:[{rect:[0,8,10,11.6], floor:'granite'}],
  covered:[[0,8,6,11]],   // under the pergola: keeps high sun out
  walls:[
   {y:.12,from:.12,to:13.9,h:'back',thick:.25,windows:[{from:1,to:2.4,sill:.9,head:2.2,room:'study'}]}, {x:.12,from:.12,to:7.9,h:'back',thick:.25,windows:[{from:5,to:6.6,sill:.9,head:2.2,room:'living'}]},
   {x:3.6,from:0,to:3.6,h:'mid',doors:[{from:2.5,to:3.3}]}, {x:6,from:0,to:2,h:'mid'}, {x:8,from:0,to:2,h:'mid'}, {y:2,from:6,to:10,h:'mid',doors:[{from:6.6,to:7.4},{from:8.6,to:9.4}]},
   {y:3.6,from:0,to:10,h:'mid',doors:[{from:3.8,to:4.7},{from:6.6,to:7.5}]}, {x:6,from:3.6,to:8,h:'mid',doors:[{from:4.4,to:6.4,frame:false}]}, {x:8.2,from:5.2,to:8,h:'mid',doors:[{from:5.5,to:6.3}]}, {y:5.2,from:8.2,to:10,h:'mid'},
   {x:10,from:0,to:5.1,h:'mid',thick:.2,doors:[{from:2.4,to:3.2}]}, {x:9.9,from:5.1,to:7.9,h:'low',thick:.25,doors:[{from:5.9,to:6.9}]}, {x:13.9,from:.12,to:4.9,h:'low',thick:.25,doors:[{from:.7,to:4.3,frame:false}]}, {y:4.9,from:10,to:13.9,h:'low',thick:.25},
   {y:7.9,from:.12,to:9.9,h:'low',thick:.25,windows:[{from:.8,to:3.2,sill:.05,head:2.3,room:'living'},{from:3.9,to:5.5,sill:.05,head:2.3,room:'living'},{from:6.5,to:7.9,sill:.95,head:2.2,room:'kitchen'}]}
  ],
  items:[
   {type:'desk',x:.5,y:.3,w:1.8,d:.7},{type:'shelf',x:.28,y:1.5,w:.35,d:1.8,face:'e'},{type:'exerciseBike',x:2.6,y:.6,w:.5,d:1.1},
   {type:'stairs',x:4.9,y:.28,w:1,d:2.3},
   {type:'toilet',x:6.3,y:.28,w:.4,d:.65},{type:'basin',x:7.1,y:.28,w:.7,d:.45,room:'wc'},{type:'box',x:8.2,y:.28,w:.6,d:.6,h:.88,color:'#dfe1e3'},{type:'box',x:8.85,y:.28,w:.6,d:.6,h:.88,color:'#c9ccd0'},
   {type:'fireplace',x:.3,y:3.68,w:1.3,d:.45},{type:'rug',x:.7,y:4.9,w:2.4,d:2.2,color:'#c9b89a',inner:'#dccfb8'},{type:'sofa',x:.6,y:6.7,w:2.5,d:.95,face:'n',color:'#4f6b5c',cushions:['#d9a441','#e6e0d2']},{type:'coffeeTable',x:1.3,y:5.4,w:1,d:.7},{type:'tv',x:1.9,y:3.7,w:1.7,d:.4,color:'#8a6242'},{type:'plant',x:.35,y:7.2,w:.45,d:.45},{type:'table',x:4.2,y:5.1,w:1.1,d:1.1,sides:2,chairColor:'#c9a77a',bowl:'#a63a2e'},
   {type:'counter',x:6.1,y:7.2,w:2,d:.6,face:'n',hob:false,plain:true,color:'#e8e6e0'},{type:'counter',x:8.1,y:3.7,w:1.75,d:.6,sink:false,plain:true,color:'#e8e6e0'},{type:'fridge',x:7.55,y:3.7,w:.55,d:.62},{type:'wardrobe',x:8.3,y:7.1,w:.5,d:.7,face:'e',h:1.2,plain:true,color:'#d9d3c7'},
   {type:'car',x:11,y:1.6,w:1.75,d:2.8,color:'#a63a2e'},{type:'bicycle',x:13.2,y:.4,w:.4,d:1.65}
  ],
  callouts:[
   {at:[1,3.8,1.1], lift:150, left:true, title:'21.0°', sub:'Living room', tone:'warm'},
   {at:[9.9,6.4,.4], lift:-120, title:'Door closed', sub:'Entrance', tone:'ok'},
   {at:[7.2,7.9,.5], lift:-120, left:true, title:s => s.lights.kitchen ? 'Light on' : 'Light off', sub:'Kitchen', tone:s => s.lights.kitchen ? 'warm' : ''},
   {at:[12,.2,2.4], lift:60, title:'Charging', sub:'Garage', tone:'ok'}
  ]},
 {name:'First floor',
  rooms:{
   bath:{name:'Bathroom', rects:[[0,0,3.6,3.6]], floor:'tile', lamp:[1.8,1.8], label:[2,2.7], daylight:.5, on:false},
   landing:{name:'Landing', rects:[[3.6,0,6,3.6]], lamp:[4.3,1.8], label:[4.5,3.1], small:true, on:true},
   kids:{name:'Kids', rects:[[6,0,10,3.6]], floor:'carpet', lamp:[8,1.8], label:[7.7,2.8], blind:100, on:false},
   master:{name:'Bedroom', rects:[[0,3.6,5,8]], lamp:[2.5,5.8], label:[3.6,6.9], blind:70, on:true},
   guest:{name:'Guest room', rects:[[5,3.6,10,8]], lamp:[7.5,5.8], label:[7.3,6.4], blind:100, on:false}
  },
  walls:[
   {y:.12,from:.12,to:10,h:'back',thick:.25,windows:[{from:1.2,to:2.2,sill:1.2,head:2.2},{from:7.2,to:8.8,sill:.9,head:2.2,room:'kids',curtain:true}]}, {x:.12,from:.12,to:7.9,h:'back',thick:.25,windows:[{from:5.2,to:6.6,sill:.9,head:2.2,room:'master'}]},
   {x:3.6,from:0,to:3.6,h:'mid',doors:[{from:2.6,to:3.4}]}, {x:6,from:0,to:3.6,h:'mid',doors:[{from:2.6,to:3.4}]}, {y:3.6,from:0,to:10,h:'mid',doors:[{from:3.8,to:4.6},{from:5.15,to:5.9}]}, {x:5,from:3.6,to:8,h:'mid'},
   {x:9.9,from:.12,to:7.9,h:'low',thick:.25,windows:[{from:1,to:2.4,sill:.9,head:2.2,room:'kids'},{from:5,to:6.4,sill:.9,head:2.2,room:'guest'}]},
   {y:7.9,from:.12,to:9.9,h:'low',thick:.25,windows:[{from:1,to:2.2,sill:.9,head:2.2,room:'master'},{from:2.8,to:4,sill:.9,head:2.2,room:'master'},{from:6,to:7.2,sill:.9,head:2.2,room:'guest'},{from:7.8,to:9,sill:.9,head:2.2,room:'guest'}]}
  ],
  items:[
   {type:'bath',x:.3,y:.3,w:.75,d:1.7,face:'e'},{type:'shower',x:2.5,y:.28,w:1,d:.9},{type:'basin',x:.28,y:2.3,w:.45,d:1,face:'e',mirror:false},{type:'toilet',x:1.5,y:.28,w:.4,d:.65},
   {type:'stairs',x:4.9,y:.28,w:1,d:2.3,down:true},{type:'rail',x:4.82,y:.28,w:.04,d:2.3},
   {type:'bed',x:8.85,y:.35,w:.95,d:1.95,wood:'#e8e6e0',blanket:'#5f9e8f'},{type:'shelf',x:6.15,y:.28,w:.95,d:.35,h:1.3},{type:'rug',x:6.8,y:1.1,w:1.7,d:1.3,color:'#d9a441',inner:'#f0dcae'},
   {type:'bed',x:1.5,y:3.72,w:1.6,d:2.05,wood:'#8a6242',blanket:'#7c8b86'},{type:'nightstand',x:.98,y:3.72,w:.42,d:.4,room:'master'},{type:'nightstand',x:3.2,y:3.72,w:.42,d:.4,room:'master'},{type:'wardrobe',x:.3,y:7.2,w:3.6,d:.55,face:'n',h:1,plain:true,color:'#d9d3c7'},
   {type:'bed',x:7,y:3.72,w:1.5,d:2,wood:'#c9a77a',blanket:'#c98f5f'},{type:'armchair',x:8.7,y:6.6,w:.8,d:.8,face:'n',color:'#d9a441'},{type:'dresser',x:5.1,y:5.6,w:.42,d:1.4,face:'e',tv:true}
  ],
  callouts:[
   {at:[8,.2,2.4], lift:90, title:'20.1°', sub:'Kids'},
   {at:[2.6,7.9,.4], lift:-110, left:true, title:s => `Blind ${s.blinds.master}%`, sub:'Bedroom'},
   {at:[8.4,7.9,.4], lift:-110, title:s => s.lights.guest ? 'Light on' : 'Light off', sub:'Guest room', tone:s => s.lights.guest ? 'warm' : ''}
  ]}
 ],
 building:{
  type:'house', color:'#efe6d6', site:[-4,-2,25,18],
  volumes:[{rect:[0,0,10,8], z:[0,5.6]}, {rect:[10,0,14,5], z:[0,3], color:'#a06a52', material:6}],
  roofs:[{rect:[0,0,10,8], z:5.6, rise:2.3, ridge:'x'}, {rect:[10,0,14,5], z:3}],
  pergolas:[{rect:[0,8,6,11], z:2.8, posts:'front'}],
  openings:[
   {side:'s',at:8,from:.8,to:3.2,z:[.05,2.3],room:'living'}, {side:'s',at:8,from:3.9,to:5.5,z:[.05,2.3],room:'living'}, {side:'s',at:8,from:6.5,to:7.9,z:[.95,2.2],room:'kitchen'},
   {side:'s',at:8,from:1,to:2.2,z:[3.8,5.1],room:'master'}, {side:'s',at:8,from:2.8,to:4,z:[3.8,5.1],room:'master'}, {side:'s',at:8,from:6,to:7.2,z:[3.8,5.1],room:'guest'}, {side:'s',at:8,from:7.8,to:9,z:[3.8,5.1],room:'guest'},
   {side:'e',at:10,from:1,to:2.4,z:[3.8,5.1],room:'kids'}, {side:'e',at:10,from:5,to:6.4,z:[3.8,5.1],room:'guest'}, {type:'door',side:'e',at:10,from:5.9,to:6.9,z:[0,2.1],color:'#2f5d73'}, {type:'garage',side:'e',at:14,from:.7,to:4.3,z:[0,2.4]}
  ],
  // heights measured from the ground floor: [x, y, z]
  terrain:{points:[[-4,-2,.2],[10,-3,0],[-4,17,-.7],[8,18,-1],[16,17,-1.2]], flats:[{rect:[-1,-1,15,11.6],z:-.1,blend:3},{rect:[-.5,8,10.5,16.6],z:-.12,blend:2},{rect:[23.3,-40,60,60],z:-1.3,blend:3}]},
  drives:[{rect:[14,.4,16.5,4.6],z:-.03}, {rect:[16.5,.4,23.5,4.6],z:[-.03,-1.28],along:'x'}],
  slabs:[{rect:[0,8,10,11.6],z:0}, {rect:[10,5.5,13,7.3],z:-.03}, {rect:[13.2,5.5,14.4,7.3],z:-.06}],
  paving:[{rect:[23.5,-40,24.8,60],color:'#a3a19b'}, {rect:[24.8,-40,31,60],color:'#54565a'}],
  walls:[{x:23.4,from:-2,to:.2,h:1}, {x:23.4,from:4.8,to:18,h:1}, {y:18,from:-4,to:23.4,h:.7}, {y:.2,from:14.2,to:23.4,h:.4,offset:-.4}],
  items:[
   {type:'pool',x:1.2,y:12.3,w:7.4,d:3.9}, {type:'lounger',x:9.3,y:12.6,w:.65,d:1.6}, {type:'lounger',x:10.2,y:12.6,w:.65,d:1.6}, {type:'table',x:2.2,y:8.9,w:1.4,d:1,chairs:4,z:0}, {type:'barbecue',x:7.6,y:8.05,w:1.5,d:.55,z:0},
   {type:'car',x:17.5,y:1.6,w:4.1,d:1.75,face:'e',color:'#3a4654',z:-.75}, {type:'tree',x:15.5,y:9.5,w:3,d:3,h:4.6}, {type:'tree',x:-3.6,y:2.5,w:2.4,d:2.4,h:4}, {type:'tree',x:18.5,y:13.8,w:2.4,d:2.4,h:3.6},
   {type:'shrub',x:22.1,y:5.6,w:1.1,d:1.1}, {type:'shrub',x:22.1,y:6.8,w:1.1,d:1.1,color:'#6b9440'}, {type:'shrub',x:22.1,y:8,w:1.1,d:1.1}, {type:'shrub',x:10.4,y:7.6,w:1,d:1,color:'#6b9440'}, {type:'stone',x:12.6,y:8.6,w:.9,d:.7}
  ],
  lamps:[[3,10],[12,6.4],[16,2.5]],
  callouts:[
   {at:[4,14,.1], lift:-50, left:true, title:'26°', sub:'Pool', tone:'ok'},
   {at:[14.1,2.5,2.4], lift:120, title:s => s.garage ? 'Open' : 'Closed', sub:'Garage', tone:s => s.garage ? 'warm' : 'ok'},
   {at:[3.4,8,4.5], lift:190, left:true, title:s => s.lights.master ? 'Light on' : 'Light off', sub:'Bedroom', tone:s => s.lights.master ? 'warm' : ''}
  ]
 },
 cards:[{title:'Using now', value:'520', unit:'W', note:'Example value'}, {title:'Solar today', value:'11.4', unit:'kWh', note:'Example value'}, {title:'Pool', value:'26°', note:'Example value'}],
 pages:[
  {icon:'temp', title:'Climate', sub:'21.0° at home · 17° outside', ac:[{name:'Living room',now:21,set:21,on:true},{name:'Bedroom',now:19.2,set:19,on:false},{name:'Kids',now:20.1,set:20,on:false}], rows:[['Humidity','48%'],['Windows','Closed','g']]},
  {icon:'bolt', title:'Energy', sub:'520 W now', bars:{title:'This month', unit:'kWh', items:[['Heating',160],['Car',120],['Pool pump',85],['Kitchen',52],['Lights',14]]}}
 ]
};
