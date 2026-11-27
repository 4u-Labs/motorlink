export const COLLECTIONS = ['customers','vehicles','parts','orders','payments','appointments'];
export const STATUSES = ['received','diagnosis','approval','repair','ready','delivered','cancelled'];
export const TYPES = ['car','motorcycle','bicycle','scooter','other'];
export const POWERTRAINS = ['combustion','electric','hybrid','human'];
export const CONSUMING = ['repair','ready','delivered'];
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const id = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
export function emptyState() { return {schema:1, settings:{name:'',phone:'',email:'',address:'',currency:'BRL',technicians:[]}, ...Object.fromEntries(COLLECTIONS.map(k=>[k,[]]))}; }
export class DomainError extends Error { constructor(code) { super(code); this.code=code; } }
function assert(test,code='INVALID_DATA') { if (!test) throw new DomainError(code); }
const isObject = v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function text(v,max=1000,required=false) { assert(typeof v==='string'&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)&&(!required||v.trim().length>0)); }
function number(v,max=1e12,integer=false) { assert(typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max&&(!integer||Number.isInteger(v))); }
function date(v,optional=false) { assert(typeof v==='string'&&((optional&&v==='')||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(`${v}T12:00:00Z`).toISOString().slice(0,10)===v))); }
function stamp(v) { assert(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?Z$/.test(v)&&Number.isFinite(Date.parse(v))); date(v.slice(0,10)); }
export function lineTotal(item) { return Math.floor((Math.round(item.qty*1000)*item.price+500)/1000); }
export function total(order) { return Math.max(0,order.items.reduce((sum,i)=>sum+lineTotal(i),0)-order.discount); }
export function paid(state,orderId) { return state.payments.filter(p=>p.orderId===orderId).reduce((s,p)=>s+p.amount,0); }
export function balance(state,order) { return Math.max(0,total(order)-paid(state,order.id)); }
export function stock(state,partId,excludeOrder='') { const part=state.parts.find(p=>p.id===partId); return part ? (part.stock-state.orders.filter(o=>o.id!==excludeOrder&&CONSUMING.includes(o.status)).flatMap(o=>o.items).filter(i=>i.partId===partId&&i.kind==='part').reduce((s,i)=>s+i.qty,0)) : 0; }
export function validateState(s) {
 assert(isObject(s)&&s.schema===1&&isObject(s.settings),'INVALID_BACKUP');
 assert(new TextEncoder().encode(JSON.stringify(s)).length<=6000000,'TOO_LARGE');
 ['name','phone','email','address','currency'].forEach(k=>text(s.settings[k],k==='address'?1000:200));
 assert(s.settings.currency==='BRL'); assert(Array.isArray(s.settings.technicians)&&s.settings.technicians.length<=100); s.settings.technicians.forEach(v=>text(v,100,true));
 const ids = new Set(); COLLECTIONS.forEach(k=>{assert(Array.isArray(s[k])&&s[k].length<=10000);s[k].forEach(v=>{assert(isObject(v)&&uuid.test(v.id)&&!ids.has(v.id));ids.add(v.id);});});
 const has=(k,i)=>s[k].some(r=>r.id===i);
 s.customers.forEach(c=>{text(c.name,200,true);['phone','email','document'].forEach(k=>text(c[k],200));text(c.notes,4000);});
 s.vehicles.forEach(v=>{assert(has('customers',v.customerId),'CUSTOMER_REQUIRED'); assert(TYPES.includes(v.type)&&POWERTRAINS.includes(v.powertrain)); text(v.brand,100);text(v.model,200,true);text(v.year,4);assert(v.year===''||/^\d{4}$/.test(v.year));text(v.plate,30);text(v.serial,100);number(v.mileage,1e9);text(v.notes,4000);assert(isObject(v.battery));text(v.battery.serial,100);['voltage','capacity','health'].forEach(k=>{text(v.battery[k],30);if(v.battery[k]!==''){assert(/^\d+(?:[.,]\d+)?$/.test(v.battery[k]));const reading=Number(v.battery[k].replace(',','.'));number(reading,k==='health'?100:100000);}});});
 s.parts.forEach(p=>{text(p.name,200,true);text(p.sku,100);text(p.supplier,200);number(p.stock,1e8);number(p.min,1e8);number(p.cost,1e10,true);number(p.price,1e10,true);});
 const orderNumbers=new Set();
 s.orders.forEach(o=>{
  assert(has('customers',o.customerId)&&has('vehicles',o.vehicleId),'VEHICLE_REQUIRED');assert(s.vehicles.find(v=>v.id===o.vehicleId).customerId===o.customerId,'VEHICLE_CUSTOMER_MISMATCH');
  number(o.number,1e9,true);assert(o.number>0&&!orderNumbers.has(o.number));orderNumbers.add(o.number);
  assert(STATUSES.includes(o.status)&&['normal','high'].includes(o.priority));text(o.technician,100);stamp(o.createdAt);date(o.dueDate,true);text(o.symptoms,4000,true);text(o.notes,4000);number(o.mileage,1e9);number(o.discount,1e10,true);
  assert(Array.isArray(o.items)&&o.items.length<=200);const itemIds=new Set();o.items.forEach(i=>{assert(isObject(i)&&uuid.test(i.id)&&!itemIds.has(i.id));itemIds.add(i.id);assert(['part','labor'].includes(i.kind));text(i.name,200,true);number(i.qty,1e6);assert(i.qty>=0.001&&Math.abs(i.qty*1000-Math.round(i.qty*1000))<0.00001,'INVALID_QUANTITY');number(i.price,1e10,true);text(i.partId,36);assert(i.kind!=='part'||i.partId===''||has('parts',i.partId),'PART_REQUIRED');assert(i.kind!=='labor'||i.partId==='');});
  assert(o.discount<=o.items.reduce((a,i)=>a+lineTotal(i),0),'INVALID_DISCOUNT');
  assert(['pending','approved','declined'].includes(o.approval));text(o.approvedAt,40);assert(!CONSUMING.includes(o.status)||o.approval==='approved','APPROVAL_REQUIRED');assert(!CONSUMING.includes(o.status)||o.items.length>0);
  assert(Array.isArray(o.inspection)&&o.inspection.length<=100);o.inspection.forEach(i=>{assert(isObject(i)&&uuid.test(i.id)&&['pending','ok','attention','urgent'].includes(i.result));text(i.label,200,true);text(i.note,2000);});
  assert(Array.isArray(o.history)&&o.history.length<=1000);o.history.forEach(h=>{stamp(h.at);assert(STATUSES.includes(h.status));text(h.note,1000);});
  assert(Array.isArray(o.attachments)&&o.attachments.length<=5,'PHOTO_LIMIT');o.attachments.forEach(a=>{assert(uuid.test(a.id));text(a.name,200,true);stamp(a.at);assert(typeof a.data==='string'&&a.data.length<=750000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(a.data),'INVALID_PHOTO');});
  assert(total(o)<=1e12,'TOO_LARGE');
 });
 s.payments.forEach(p=>{assert(has('orders',p.orderId),'ORDER_REQUIRED');number(p.amount,1e12,true);assert(p.amount>0);assert(['pix','cash','card','transfer','other'].includes(p.method));date(p.date);text(p.note,1000);assert(s.orders.find(o=>o.id===p.orderId).status!=='cancelled','CANCELLED_ORDER');});
 s.orders.forEach(o=>{assert(paid(s,o.id)<=total(o),'OVERPAYMENT');});
 s.parts.forEach(p=>assert(stock(s,p.id)>=-0.000001,'INSUFFICIENT_STOCK'));
 s.appointments.forEach(a=>{assert(has('customers',a.customerId)&&has('vehicles',a.vehicleId),'VEHICLE_REQUIRED');assert(s.vehicles.find(v=>v.id===a.vehicleId).customerId===a.customerId,'VEHICLE_CUSTOMER_MISMATCH');date(a.date);assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time));text(a.service,500,true);text(a.technician,100);assert(['scheduled','done','cancelled'].includes(a.status));});
 return s;
}
export function edit(s,callback) { const next=structuredClone(s);callback(next);return validateState(next); }
export function upsert(s,key,record) { assert(COLLECTIONS.includes(key));return edit(s,n=>{const ix=n[key].findIndex(r=>r.id===record.id); if(ix<0)n[key].push(record);else n[key][ix]=record;}); }
export function remove(s,key,recordId) { return edit(s,n=>{ assert(COLLECTIONS.includes(key)); if(key==='orders'){assert(!n.payments.some(p=>p.orderId===recordId),'HAS_PAYMENTS');} n[key]=n[key].filter(r=>r.id!==recordId); }); }
const transitions={received:['diagnosis','approval','cancelled'],diagnosis:['approval','cancelled'],approval:['repair','diagnosis','cancelled'],repair:['ready','cancelled'],ready:['delivered','repair','cancelled'],delivered:[],cancelled:[]};
export function transition(s,orderId,status,note='') { return edit(s,n=>{const o=n.orders.find(v=>v.id===orderId);assert(o&&transitions[o.status].includes(status),'INVALID_TRANSITION');assert(status!=='cancelled'||paid(n,o.id)===0,'HAS_PAYMENTS');assert(status!=='repair'||o.items.length>0,'INVALID_DATA');o.status=status;o.history.push({at:now(),status,note});}); }
export function setApproval(s,orderId,approval) { return edit(s,n=>{const o=n.orders.find(v=>v.id===orderId);assert(o&&['received','diagnosis','approval'].includes(o.status),'ORDER_LOCKED');assert(['approved','declined'].includes(approval));o.approval=approval;o.approvedAt=now();o.history.push({at:now(),status:o.status,note:approval==='approved'?'approval:approved':'approval:declined'});}); }
export function checklist(electric=false) { return ['inspection.body','inspection.tires','inspection.brakes','inspection.lights',...(electric?['inspection.battery','inspection.connector','inspection.motor']:['inspection.fluids','inspection.engine']),'inspection.accessories'].map(label=>({id:id(),label,result:'pending',note:''})); }
export function newOrder(s,values) {const vehicle=s.vehicles.find(v=>v.id===values.vehicleId);return {id:id(),number:Math.max(0,...s.orders.map(o=>o.number))+1,customerId:values.customerId,vehicleId:values.vehicleId,status:'received',priority:'normal',technician:'',createdAt:now(),dueDate:'',symptoms:'',notes:'',mileage:vehicle?.mileage||0,discount:0,items:[],inspection:checklist(['electric','hybrid'].includes(vehicle?.powertrain)),history:[{at:now(),status:'received',note:''}],approval:'pending',approvedAt:'',attachments:[],...values};}
export function parseMoney(v) { let str=String(v).trim();if(str==='')return 0; if(str.includes(','))str=str.replace(/\./g,'').replace(',','.');assert(/^\d+(\.\d{1,2})?$/.test(str),'INVALID_MONEY');const result=Math.round(Number(str)*100);assert(Number.isSafeInteger(result),'INVALID_MONEY');return result; }
export function parseQuantity(v) {const x=Number(String(v).replace(',','.'));assert(Number.isFinite(x)&&x>0,'INVALID_QUANTITY');return x;}
