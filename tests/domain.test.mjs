import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyState,id,newOrder,validateState,upsert,edit,remove,transition,setApproval,stock,total,lineTotal,paid,balance,parseMoney,parseQuantity,today} from '../domain.mjs';
import {demoState} from '../demo.mjs';
function base(){const s=emptyState();s.customers.push({id:id(),name:'Cliente sintético',phone:'',email:'',document:'',notes:''});s.vehicles.push({id:id(),customerId:s.customers[0].id,type:'scooter',powertrain:'electric',brand:'QA',model:'48 V',year:'2025',plate:'',serial:'QA-1',mileage:1,battery:{serial:'QA-BAT',voltage:'48',capacity:'20',health:'90'},notes:''});s.parts.push({id:id(),sku:'QA',name:'Peça QA',supplier:'',stock:5,min:1,cost:100,price:200});s.orders.push(newOrder(s,{customerId:s.customers[0].id,vehicleId:s.vehicles[0].id,symptoms:'Inspeção'}));return validateState(s);}
function budget(s,qty=2){return edit(s,n=>{n.orders[0].items=[{id:id(),kind:'part',partId:n.parts[0].id,name:'Peça QA',qty,price:200},{id:id(),kind:'labor',partId:'',name:'Serviço',qty:1,price:500}];});}
function repair(s){s=transition(s,s.orders[0].id,'diagnosis');s=transition(s,s.orders[0].id,'approval');s=setApproval(s,s.orders[0].id,'approved');return transition(s,s.orders[0].id,'repair');}
const invalid=(s,code)=>assert.throws(()=>validateState(s),e=>!code||e.code===code);
test('empty and representative demo workspace validate',()=>{assert.equal(validateState(emptyState()).schema,1);assert.equal(validateState(demoState()).orders.length,6);});
test('a newly received order starts diagnostics without estimate items (regression)',()=>{const s=base();assert.equal(transition(s,s.orders[0].id,'diagnosis').orders[0].status,'diagnosis');assert.equal(s.orders[0].status,'received');});
test('new electric scooter receives electrical inspection template',()=>{assert.ok(base().orders[0].inspection.some(i=>i.label==='inspection.battery'));});
test('work cannot start without explicit approval',()=>{let s=budget(base());s=transition(s,s.orders[0].id,'approval');assert.throws(()=>transition(s,s.orders[0].id,'repair'),{code:'APPROVAL_REQUIRED'});});
test('empty estimates cannot enter repair even after approval',()=>{let s=base();s=transition(s,s.orders[0].id,'approval');s=setApproval(s,s.orders[0].id,'approved');assert.throws(()=>transition(s,s.orders[0].id,'repair'));});
test('inventory is consumed only on repair, once through ready and delivery',()=>{let s=budget(base());assert.equal(stock(s,s.parts[0].id),5);s=repair(s);assert.equal(stock(s,s.parts[0].id),3);s=transition(s,s.orders[0].id,'ready');s=transition(s,s.orders[0].id,'delivered');assert.equal(stock(s,s.parts[0].id),3);});
test('cancelling repair releases stock',()=>{let s=repair(budget(base()));s=transition(s,s.orders[0].id,'cancelled');assert.equal(stock(s,s.parts[0].id),5);});
test('insufficient stock rejects repair atomically',()=>{const s=budget(base(),6);assert.throws(()=>repair(s),{code:'INSUFFICIENT_STOCK'});assert.equal(s.orders[0].status,'received');});
test('tiny fractional deficits are not rounded away (regression)',()=>{const s=repair(budget(base(),5));s.parts[0].stock=4.9996;invalid(s,'INSUFFICIENT_STOCK');});
test('fractional part quantities have at most three decimals',()=>{assert.throws(()=>budget(base(),1.0004),{code:'INVALID_QUANTITY'});});
test('decimal half-cent rounding is deterministic across PHP and JS (regression)',()=>{assert.equal(lineTotal({qty:1.005,price:100}),101);assert.equal(lineTotal({qty:0.005,price:100}),1);assert.equal(lineTotal({qty:1.015,price:100}),102);});
test('money remains integer cents with correct discount and outstanding',()=>{let s=budget(base());s=edit(s,n=>{n.orders[0].discount=100;});assert.equal(total(s.orders[0]),800);s=upsert(s,'payments',{id:id(),orderId:s.orders[0].id,amount:300,method:'pix',date:today(),note:''});assert.equal(paid(s,s.orders[0].id),300);assert.equal(balance(s,s.orders[0]),500);});
test('overpayment is rejected without changing prior records',()=>{const s=budget(base());assert.throws(()=>upsert(s,'payments',{id:id(),orderId:s.orders[0].id,amount:901,method:'cash',date:today(),note:''}),{code:'OVERPAYMENT'});assert.equal(s.payments.length,0);});
test('discount cannot exceed subtotal',()=>{const s=budget(base());s.orders[0].discount=901;invalid(s,'INVALID_DISCOUNT');});
test('orders with receipts cannot be cancelled',()=>{let s=budget(base());s=upsert(s,'payments',{id:id(),orderId:s.orders[0].id,amount:100,method:'pix',date:today(),note:''});assert.throws(()=>transition(s,s.orders[0].id,'cancelled'),{code:'HAS_PAYMENTS'});});
test('invalid workflow skipping is rejected',()=>{const s=base();assert.throws(()=>transition(s,s.orders[0].id,'delivered'),{code:'INVALID_TRANSITION'});});
test('delivered work order cannot change status',()=>{let s=repair(budget(base()));s=transition(s,s.orders[0].id,'ready');s=transition(s,s.orders[0].id,'delivered');assert.throws(()=>transition(s,s.orders[0].id,'repair'),{code:'INVALID_TRANSITION'});});
test('removing a referenced part/customer preserves history',()=>{const s=budget(base());assert.throws(()=>remove(s,'parts',s.parts[0].id),{code:'PART_REQUIRED'});assert.throws(()=>remove(s,'customers',s.customers[0].id),{code:'CUSTOMER_REQUIRED'});});
test('a vehicle must belong to the order customer',()=>{const s=base();s.customers.push({...s.customers[0],id:id()});s.orders[0].customerId=s.customers[1].id;invalid(s,'VEHICLE_CUSTOMER_MISMATCH');});
test('battery backup readings reject impossible health and text',()=>{const s=base();s.vehicles[0].battery.health='101';invalid(s);s.vehicles[0].battery.health='90';s.vehicles[0].battery.voltage='unknown';invalid(s);});
test('calendar dates reject normalization of invalid days',()=>{const s=base();s.orders[0].dueDate='2026-02-31';invalid(s);});
test('history timestamps require UTC ISO format',()=>{const s=base();s.orders[0].history[0].at='November 26, 2026';invalid(s);});
test('duplicate order numbers are rejected',()=>{const s=base();s.orders.push({...structuredClone(s.orders[0]),id:id()});invalid(s);});
test('SVG photo payloads are rejected',()=>{const s=base();s.orders[0].attachments.push({id:id(),name:'x.svg',data:'data:image/svg+xml;base64,PHN2Zz4=',at:new Date().toISOString()});invalid(s,'INVALID_PHOTO');});
test('PT and EN decimal monetary input parses to cents',()=>{assert.equal(parseMoney('1.234,56'),123456);assert.equal(parseMoney('1234.56'),123456);assert.equal(parseMoney('0,01'),1);assert.throws(()=>parseMoney('1e8'));assert.throws(()=>parseMoney('-2'));assert.throws(()=>parseMoney('1.234'));});
test('quantities reject nonfinite, negative and zero',()=>{assert.equal(parseQuantity('1,5'),1.5);for(const v of ['0','-1','NaN','Infinity'])assert.throws(()=>parseQuantity(v));});
test('each new demo is independent',()=>{const a=demoState(),b=demoState();a.settings.name='Changed';assert.notEqual(a.customers[0].id,b.customers[0].id);assert.notEqual(a.settings.name,b.settings.name);});
