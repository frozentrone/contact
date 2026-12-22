'use strict';const APP_VERSION='3.1.0-rc.5';
const INTERNAL_LOG_TABS = new Set(['PWA_Call_Log', 'PWA_Lead_Status_Log']);
const $=s=>document.querySelector(s),CFG=window.CONTACT_CALLER_CONFIG||{},SCOPE='https://www.googleapis.com/auth/drive.file',MIME='application/vnd.google-apps.spreadsheet';const REQUIRED=['Contact ID','Remark','Last Call Attempt','Last Call Outcome','Attempt Count','Next Follow-up','Last Updated','Call Outcome','Lead Status','WhatsApp Username'];const A={name:['customer name','customer','name','full name','contact name','client name','client'],phone:['phone number','phone','telephone','tel','mobile','mobile number','contact number','handphone','whatsapp'],remark:['remark','remarks','notes','comment','comments','call notes'],address:['address','location','area','town','city']};let reconnectRequired=false,authInFlight=false,reconnectCount=null,worksheetSwitchBusy=false,manualSyncBusy=false,tokenClient,token='',pickerReady=false,googleReady=false,lastAuthError='',book=null,tab=null,headers=[],hr=0,cols={},contacts=[],view=[],idx=0,sessionQueueFrozen=false,statusFilter='All leads',outcomeFilter='All outcomes',activity=[],historyOpen=false,history=[],historyId='',pinnedContact=null,historyRequestId=0,callSaveBusy=false,leadSaveBusy=false,animating=false,timer=0,pointer=null,startX=0,waitingWorker=null,exitArmed=false,exitInProgress=false,exitPromptOpen=false,localHistoryReady=false,localCallRows=[],localLeadRows=[],snapshotTimer=0,syncingLocal=false,remoteSyncActive=false,autosyncTimer=0,autosyncRunning=false,batchPhoneCandidates=[],duplicateGroups=new Map(),activeDuplicateSignature='';const norm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim(),sheet=s=>`'${String(s).replaceAll("'","''")}'`,a1=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};const pref=()=>({country:localStorage.country||'60',agentName:localStorage.agentName||'',businessName:localStorage.businessName||'',area:localStorage.serviceArea||'',agentPhone:localStorage.agentPhone||''});function toast(m){let e=$('#toast');e.textContent=m;e.style.display='block';setTimeout(()=>e.style.display='none',2800)}function state(m){$('#syncState').textContent=reconnectRequired&&!authInFlight?'Reconnect to sync'+(reconnectCount===null?'':' · '+reconnectCount+' pending'):m;updateBannerSync()}
async function refreshReconnectCount(){const source=book?.id;try{const pending=await pendingForWorkbook();if(reconnectRequired&&book?.id===source){reconnectCount=pending.length;state('Reconnect to sync')}}catch{}}
function requireGoogleReconnect(rejectedToken){if(!rejectedToken||token!==rejectedToken)return;token='';reconnectRequired=true;reconnectCount=null;state('Reconnect to sync');void refreshReconnectCount()}
async function loadVisibleVersion(){const version=APP_VERSION;$('#versionLabel').textContent='v'+version;$('#menuVersionLabel').textContent='v'+version;document.title='Contact Caller v'+version}function diagnostic(message,error=''){lastAuthError=error||'';const keyReady=Boolean(CFG.GOOGLE_API_KEY&&!String(CFG.GOOGLE_API_KEY).includes('PASTE_'));const client=String(CFG.GOOGLE_CLIENT_ID||'');const lines=[message,`Origin: ${location.origin}`,`OAuth client: ${client?client.slice(0,12)+'…'+client.slice(-20):'missing'}`,`Picker API key: ${keyReady?'configured':'missing or placeholder'}`,`Google Identity: ${window.google?.accounts?.oauth2?'loaded':'not loaded'}`,`Google Picker: ${pickerReady?'ready':window.gapi?'loading':'not loaded'}`];if(error)lines.push(`Error: ${error}`);$('#authDiagnosticText').textContent=lines.join('\n');if(error)$('#authDiagnostics').open=true}
function waitFor(check,eventName,errorName,timeout=15000){if(check())return Promise.resolve();return new Promise((resolve,reject)=>{let done=false;const finish=(ok,message)=>{if(done)return;done=true;clearTimeout(timer);window.removeEventListener(eventName,onReady);window.removeEventListener(errorName,onError);ok?resolve():reject(Error(message))};const onReady=()=>check()?finish(true):setTimeout(()=>check()&&finish(true),0);const onError=()=>finish(false,`${eventName} script failed to load`);window.addEventListener(eventName,onReady,{once:true});window.addEventListener(errorName,onError,{once:true});const timer=setTimeout(()=>check()?finish(true):finish(false,`${eventName} timed out`),timeout)})}
async function initialiseOAuth(){if(googleReady&&tokenClient)return true;$('#signInBtn').disabled=true;diagnostic('Loading Google Identity Services…');try{await waitFor(()=>Boolean(window.google?.accounts?.oauth2),'google-gis-ready','google-gis-error');if(!CFG.GOOGLE_CLIENT_ID)throw Error('OAuth Client ID is missing from config.js');tokenClient=google.accounts.oauth2.initTokenClient({client_id:CFG.GOOGLE_CLIENT_ID,scope:SCOPE,callback:()=>{},error_callback:e=>{const type=e?.type||'unknown';const message=e?.message||'Google sign-in popup failed';diagnostic('Google sign-in failed.',`${type}: ${message}`);authInFlight=false;state('Sign-in failed');$('#signInBtn').disabled=false}});googleReady=true;$('#signInBtn').disabled=false;diagnostic('Google sign-in is ready.');return true}catch(e){googleReady=false;tokenClient=null;diagnostic('Google sign-in could not initialise.',e.message);state('Google sign-in unavailable');$('#signInBtn').disabled=false;return false}}
async function initialisePicker(){if(pickerReady)return true;try{await waitFor(()=>Boolean(window.gapi),'google-gapi-ready','google-gapi-error');await new Promise((resolve,reject)=>{let settled=false;const timer=setTimeout(()=>{if(!settled){settled=true;reject(Error('Google Picker module timed out'))}},10000);gapi.load('picker',()=>{if(!settled){settled=true;clearTimeout(timer);pickerReady=true;resolve()}})});diagnostic(googleReady?'Google sign-in is ready.':'Google Picker is ready.');return true}catch(e){pickerReady=false;diagnostic(googleReady?'Google sign-in is ready; Picker is not ready.':'Google services are not ready.',e.message);return false}}
async function initialiseGoogle(){const oauth=await initialiseOAuth();initialisePicker();return oauth}
async function init(){await loadVisibleVersion();$('#country').value=pref().country;initSharedTemplates();$('#agentName').value=pref().agentName;$('#businessName').value=pref().businessName;$('#serviceArea').value=pref().area;$('#agentPhone').value=pref().agentPhone;bindCriticalAuthHandlers();await initialiseOAuth();initialisePicker();try{const x=JSON.parse(localStorage.selection||'null');book=x?.book;tab=x?.tab;if(book)$('#selectedFile').textContent='Previously selected: '+book.name;updateSourceDisplay()}catch{}}
function auth(after){if(authInFlight)return;if(!googleReady||!tokenClient){diagnostic('Google sign-in is not ready.',lastAuthError||'Retrying Google initialisation…');$('#authDiagnostics').open=true;initialiseOAuth().then(ok=>{if(ok)auth(after)});return}authInFlight=true;state('Opening Google sign-in…');$('#signInBtn').disabled=true;tokenClient.callback=r=>{authInFlight=false;$('#signInBtn').disabled=false;if(r.error){diagnostic('Google returned an OAuth error.',`${r.error}${r.error_description?': '+r.error_description:''}`);state('Sign-in failed');return}if(!r.access_token){diagnostic('Google did not return an access token.','empty_token_response');state('Sign-in failed');return}token=r.access_token;reconnectRequired=false;reconnectCount=null;state('Google connected');diagnostic('Google sign-in succeeded.');$('#authDiagnostics').open=false;const keyReady=Boolean(CFG.GOOGLE_API_KEY&&!String(CFG.GOOGLE_API_KEY).includes('PASTE_'));$('#chooseSheetBtn').disabled=!keyReady;if(!keyReady){$('#selectedFile').textContent='Signed in, but the Picker API key is missing from config.js.';$('#authDiagnostics').open=true}after?.()};try{tokenClient.requestAccessToken({prompt:token||reconnectRequired?'':'select_account consent'})}catch(e){authInFlight=false;$('#signInBtn').disabled=false;diagnostic('Google sign-in request could not start.',e.message);state('Sign-in failed')}}
function bindCriticalAuthHandlers(){const sign=$('#signInBtn'),retry=$('#retryGoogleBtn');if(sign&&!sign.dataset.bound){sign.onclick=()=>auth(()=>book&&listTabs());sign.dataset.bound='1'}if(retry&&!retry.dataset.bound){retry.onclick=initialiseGoogle;retry.dataset.bound='1'}}
window.addEventListener('google-gis-ready',()=>initialiseOAuth());window.addEventListener('google-gapi-ready',()=>initialisePicker());window.addEventListener('google-gis-error',()=>diagnostic('Google sign-in library failed to load.','google-gis-error'));window.addEventListener('google-gapi-error',()=>diagnostic('Google Picker library failed to load.','google-gapi-error'));
function picker(){if(!token)return auth(picker);if(!CFG.GOOGLE_API_KEY||String(CFG.GOOGLE_API_KEY).includes('PASTE_')){diagnostic('Google sign-in succeeded, but Picker cannot open.','Picker API key is missing from config.js');$('#authDiagnostics').open=true;return}if(!pickerReady){initialisePicker().then(ok=>ok?picker():toast('Google Picker could not load'));return}let v=new google.picker.DocsView(google.picker.ViewId.SPREADSHEETS).setMimeTypes(MIME);new google.picker.PickerBuilder().setAppId(CFG.GOOGLE_PROJECT_NUMBER).setOAuthToken(token).setDeveloperKey(CFG.GOOGLE_API_KEY).addView(v).setOrigin(location.origin).setCallback(async d=>{if(d.action===google.picker.Action.PICKED){let f=d.docs[0];book={id:f.id,name:f.name};tab=null;saveSelection();await listTabs()}}).build().setVisible(true)}function updateSourceDisplay(){void refreshConflictBadge().catch(()=>{});const a=$('#activeSpreadsheet'),b=$('#activeWorksheet');if(a)a.textContent=book?.name||'None selected';if(b)b.textContent=tab?.title||'None selected';updatePositionWorksheet();updateBannerSync()}
function updatePositionWorksheet(){const name=String(tab?.title??''), label=$('#positionWorksheet'), button=$('#worksheetSwitchBtn');label.textContent=name;button.hidden=!name;button.title=name;button.setAttribute('aria-label',name?'Switch worksheet: '+name:'Switch worksheet')}
const LOCAL_DB='ContactCallerLocalV1';function openLocalDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open(LOCAL_DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('snapshots'))db.createObjectStore('snapshots',{keyPath:'key'});if(!db.objectStoreNames.contains('queue'))db.createObjectStore('queue',{keyPath:'id'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}async function idbPut(store,value){const db=await openLocalDb();return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(value);tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error||Error('Local save failed'))})}async function idbGet(store,key){const db=await openLocalDb();return new Promise((resolve,reject)=>{const req=db.transaction(store).objectStore(store).get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}async function idbAll(store){const db=await openLocalDb();return new Promise((resolve,reject)=>{const req=db.transaction(store).objectStore(store).getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error)})}async function idbDelete(store,key){const db=await openLocalDb();return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).delete(key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}function workbookKey(){return book&&tab?`${book.id}:${tab.id}`:''}function updateLocalSyncStatus(text){const el=$('#localSyncStatus');if(el)el.textContent=text}let lastQueueTimestamp=0;function nextQueueTimestamp(){lastQueueTimestamp=Math.max(Date.now(),lastQueueTimestamp+1);return new Date(lastQueueTimestamp).toISOString()}
// Conservative conflict guard for single-cell edits, grouped by queued operation.
function syncValue(v){return String(v??'')}
function comparisonValue(v,header){const raw=syncValue(v),key=String(header??'').trim().toLowerCase();if(['last call outcome','call outcome','call status'].includes(key)&&(!raw.trim()||raw.trim().toLowerCase()==='not contacted'))return 'Not contacted';if(key==='attempt count'&&(!raw.trim()||Number(raw)===0))return '0';if(key==='lead status'&&(!raw.trim()||raw.trim().toLowerCase()==='new'))return 'New';return raw;}
function compareField(field,remote){return compareEdit(comparisonValue(field.base,field.header),comparisonValue(field.local,field.header),comparisonValue(remote,field.header));}
function visibleConflictValue(v){return syncValue(v).trim()?syncValue(v):'(Empty)'}
function compareEdit(base,local,remote){return syncValue(local)===syncValue(remote)?'equal':syncValue(base)===syncValue(remote)?'upload':syncValue(base)===syncValue(local)?'remote':'conflict'}
function conflictTime(value){const d=new Date(value||'');return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'long'}):'Modification time unknown'}
async function queuedBaseline(data){
 const snap=await idbGet('snapshots',workbookKey());if(!snap)return null;
 const result=[];for(const x of data){const m=/!([A-Z]+)(\d+)$/.exec(x.range);if(!m||x.values?.length!==1||x.values[0].length!==1)return null;
 let col=0;for(const ch of m[1])col=col*26+ch.charCodeAt(0)-64;col--;const c=snap.contacts.find(c=>c.row===Number(m[2]));if(!c||!c.id)return null;
 const fields={remark:'savedRemark',last:'last',outcome:'outcome',attempt:'attempts',follow:'followUp',callOutcome:'callOutcome',waUsername:'waUsername'};
 let base,known=false;for(const [k,f] of Object.entries(fields))if(snap.cols[k]===col){base=c[f];known=true;break}
 if(col===snap.cols.leadStatus){base=encodeLeadStatus(c.leadStatus,c.messageFollowUp);known=true}
 const phone=(c.allPhoneCells||c.phones).find(p=>p.col===col);if(phone){base=phone.value;known=true}
 if(col===snap.cols.updated){continue}if(!known)return null;
 result.push({contactId:String(c.id),name:c.name,column:col,header:snap.headers[col],base:syncValue(base),local:syncValue(x.values[0][0]),range:x.range});
 }return result;
}
function retargetQueuedGroup(item,rows,headerIndex,columns,headers,title){
 const body=JSON.parse(item.opt.body),base=item.baseline,prefix=sheet(title)+'!';
 if(!body.data.length&&!base.length)return {body,baseline:base};
 if(!base.length||!Number.isInteger(columns.id)||rows[headerIndex]?.[columns.id]!==headers[columns.id])throw Error('Cannot verify Contact ID column');
 const rowIds=new Map();for(let i=headerIndex+1;i<rows.length;i++){const id=syncValue(rows[i]?.[columns.id]);if(id)rowIds.set(id,rowIds.has(id)?null:i+1)}
 const rowMap=new Map(),seen=new Set(),baseline=base.map(field=>{
  const oldRange=new RegExp('^'+a1(field.column)+'([1-9][0-9]*)$').exec(field.range.slice(prefix.length));
  if(!field.range.startsWith(prefix)||!oldRange||seen.has(field.range)||rows[headerIndex]?.[field.column]!==field.header)throw Error('Column or range changed; pending edits retained');
  seen.add(field.range);const target=rowIds.get(String(field.contactId));if(!target)throw Error('Contact ID missing or duplicated; pending edits retained');
  if(rowMap.has(oldRange[1])&&rowMap.get(oldRange[1])!==target)throw Error('Conflicting contact row references');rowMap.set(oldRange[1],target);
  return {...field,range:prefix+a1(field.column)+target};
 });
 const ranges=new Map(base.map((x,i)=>[x.range,baseline[i].range]));const used=new Set();
 const data=body.data.map(cell=>{if(!cell.range.startsWith(prefix)||used.has(cell.range)||cell.values?.length!==1||cell.values[0]?.length!==1)throw Error('Unrecognised queued write');used.add(cell.range);let range=ranges.get(cell.range);
  if(!range){const match=Number.isInteger(columns.updated)&&new RegExp('^'+a1(columns.updated)+'([1-9][0-9]*)$').exec(cell.range.slice(prefix.length));if(!match||!rowMap.has(match[1])||rows[headerIndex]?.[columns.updated]!==headers[columns.updated])throw Error('Cannot verify grouped metadata');range=prefix+a1(columns.updated)+rowMap.get(match[1]);}
  return {...cell,range};
 });
 if(base.some(x=>!used.has(x.range)))throw Error('Queued baseline does not match write');return {body:{...body,data},baseline};
}
async function reviewQueuedItem(item){
 if(item.path!=='/values:batchUpdate')return true;
 if(!item.baseline){item.lastError='Original values unknown: review legacy pending edits';await idbPut('queue',item);return false}
 if(item.key!==workbookKey()){item.lastError='Load original worksheet to review pending edits';await idbPut('queue',item);return false}
 const key=workbookKey(),title=tab.title,rows=await vals(sheet(title));if(key!==workbookKey())return false;
 const conflicts=[];let audit=null;
 try{const retarget=retargetQueuedGroup(item,rows,hr,cols,headers,title);item.baseline=retarget.baseline;item.opt={...item.opt,body:JSON.stringify(retarget.body)}}catch(error){item.conflicts=[];item.lastError=error.message;await idbPut('queue',item);return false}
 const rowForRange=range=>rows[Number(/\d+$/.exec(range)[0])-1];
 item.reviewValues=item.baseline.map(x=>({...x,remote:syncValue(rowForRange(x.range)[x.column])}));
 for(const field of item.reviewValues){const remote=field.remote,decision=compareField(field,remote);if(decision==='conflict'||decision==='remote'||(field.approvedRemote!==undefined&&remote!==field.approvedRemote&&remote!==field.local)){
 if(audit===null){try{audit=await vals(sheet(CHANGE_LOG)+'!A2:J')}catch{audit=[]}if(key!==workbookKey())return false}
 const event=audit.filter(r=>String(r[1])===String(tab.id)&&String(r[2])===field.contactId&&r[3]===field.header).at(-1);const verified=event&&syncValue(event[5])===remote;conflicts.push({...field,remote,remoteRowUpdated:rowForRange(field.range)[cols.updated]||'',remoteEventTime:verified?event[6]:'',remoteAgent:verified?event[7]:'',remoteDevice:verified?event[8]:''});}
 }
 item.conflicts=conflicts;if(!conflicts.length&&item.lastError){delete item.lastError;await idbPut('queue',item)}if(conflicts.length){item.lastError='Conflict requires review';await idbPut('queue',item);return false}return true;
}
let resolvingConflict=false;
function remarkConflictGroup(item,x,remarkColumn,updatedColumn){
 const data=JSON.parse(item.opt.body).data,match=/!([A-Z]+)(\d+)$/.exec(x.range);if(!match||x.column!==remarkColumn||item.baseline?.length!==1)return false;
 const timestampRange=x.range.slice(0,match.index+1)+a1(updatedColumn)+match[2];return data.length===2&&data.some(v=>v.range===x.range)&&data.some(v=>v.range===timestampRange);
}
function statusConflictGroup(item,columns){
 const fields=item.baseline||[],allowed=new Set([columns.outcome,columns.callOutcome,columns.last,columns.follow,columns.attempt,columns.leadStatus,columns.messageFollowUp].filter(Number.isInteger));
 return fields.length>0&&new Set(fields.map(x=>x.contactId)).size===1&&fields.every(x=>allowed.has(x.column));
}
function reviewSignature(fields){return JSON.stringify((fields||[]).map(x=>[x.range,x.contactId,x.header,x.local,x.remote]));}
function reviseStatusGroup(item,choice){
 const next=JSON.parse(JSON.stringify(item)),body=JSON.parse(next.opt.body);
 if(!['local','remote'].includes(choice)||next.reviewValues?.length!==next.baseline.length)throw Error('Grouped review is incomplete');
 const observed=new Map(next.reviewValues.map(x=>[x.range,x.remote]));
 next.resolutions=[...(next.resolutions||[]),...next.baseline.map(x=>({before:{...x},remote:observed.get(x.range),choice,value:choice==='local'?x.local:observed.get(x.range),resolvedAt:new Date().toISOString()}))];
 if(choice==='remote'){body.data=[];next.baseline=[]}else for(const x of next.baseline){x.base=observed.get(x.range);x.approvedRemote=x.base}
 next.opt.body=JSON.stringify(body);next.conflicts=[];delete next.lastError;return next;
}
function reviseConflict(item,field,choice,merged){
 const next=JSON.parse(JSON.stringify(item)),target=next.baseline.find(x=>x.range===field.range);if(!target)throw Error('Missing original field');
 const body=JSON.parse(next.opt.body),cell=body.data.find(x=>x.range===field.range);if(!cell)throw Error('Missing queued cell');
 const before={...target};target.base=field.remote;
 if(choice==='remote'){body.data=remarkConflictGroup(item,field,cols.remark,cols.updated)?[]:body.data.filter(x=>x.range!==field.range);next.baseline=next.baseline.filter(x=>x.range!==field.range)}
 else if(choice==='merge'){target.local=String(merged);cell.values=[[target.local]]}
 else if(choice!=='local')throw Error('Invalid resolution');
 next.opt.body=JSON.stringify(body);next.conflicts=[];delete next.lastError;
 next.resolutions=[...(next.resolutions||[]),{before,remote:field.remote,choice,value:choice==='remote'?field.remote:target.local,resolvedAt:new Date().toISOString()}];return next;
}
async function resolveOne(item,field,choice,merged){
 if(resolvingConflict||syncingLocal||autosyncRunning||remoteSyncActive||!token)return toast('Reconnect or finish current sync first');resolvingConflict=true;
 try{const fresh=(await pendingForWorkbook()).find(x=>x.id===item.id);if(!fresh||fresh.key!==workbookKey())throw Error('Pending item changed');
 await reviewQueuedItem(fresh);const actual=fresh.conflicts?.find(x=>x.range===field.range);if(fresh.lastError!=='Conflict requires review'||!actual||actual.remote!==field.remote||actual.local!==field.local)throw Error('Remote value changed. Reopen conflict review.');
 const grouped=statusConflictGroup(fresh,cols);if(grouped&&reviewSignature(fresh.reviewValues)!==reviewSignature(item.reviewValues))throw Error('A grouped value changed. Reopen conflict review.');
 if(!grouped&&!(fresh.baseline?.length===1&&JSON.parse(fresh.opt.body).data.length===1)&&!remarkConflictGroup(fresh,actual,cols.remark,cols.updated))throw Error('Grouped operation not supported');const next=grouped?reviseStatusGroup(fresh,choice):reviseConflict(fresh,actual,choice,merged);await idbPut('queue',next);void refreshConflictBadge().catch(()=>{});toast('Resolution saved locally. Sync will recheck remote values.');$('#conflictDialog').close();await showConflicts();
 }catch(error){toast(error.message)}finally{resolvingConflict=false}
}
function conflictActions(box,item,x){
 if(statusConflictGroup(item,cols)){
  if(x!==item.conflicts[0])return;
  addTextElement(box,'p','This choice applies to the whole queued status update. Existing activity history is not changed.');
  for(const field of item.reviewValues||[])addTextElement(box,'p',field.header+': '+visibleConflictValue(field.local)+' (this device) / '+visibleConflictValue(field.remote)+' (Google Sheets)');
  for(const [label,choice] of [['Keep local group','local'],['Keep remote group','remote']]){const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent=label;button.onclick=()=>{if(confirm(label+' for all fields shown?'))void resolveOne(item,x,choice)};box.append(button)}return;
 }
 if(!(item.baseline?.length===1&&JSON.parse(item.opt.body).data.length===1)&&!remarkConflictGroup(item,x,cols.remark,cols.updated)){addTextElement(box,'small','Grouped operation: manual resolution not yet supported.');return}
 for(const [label,choice] of [['Keep local','local'],['Keep remote','remote'],...(x.column===cols.remark?[['Combine & edit','merge']]:[])]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=()=>{let merged;if(choice==='merge'){merged=prompt('Edit combined remark',[x.remote,x.local].filter(Boolean).join('\n'));if(merged===null)return}if(confirm(label+' for this pending field?'))void resolveOne(item,x,choice,merged)};box.append(b)}
}
async function showConflicts(){const list=$('#conflictList');list.replaceChildren();const items=await pendingForWorkbook();for(const item of items.filter(x=>x.lastError)){const box=document.createElement('section');addTextElement(box,'h3',item.lastError);addTextElement(box,'p','Agent: '+(item.agent||'Unknown')+' | Device: '+(item.device?String(item.device).slice(0,8):'Unknown'));for(const x of item.conflicts||[]){addTextElement(box,'h4',x.name+' - '+x.header);addTextElement(box,'p','Original: '+visibleConflictValue(x.base));const local=document.createElement('div'),remote=document.createElement('div');local.className=remote.className='conflictValuePanel';addTextElement(local,'h4','This device');addTextElement(local,'strong',conflictTime(item.createdAt));const lt=Date.parse(item.createdAt),rt=Date.parse(x.remoteEventTime);if(Number.isFinite(lt)&&Number.isFinite(rt)&&lt>rt)addTextElement(local,'small','Newer recorded time');addTextElement(local,'p',visibleConflictValue(x.local));addTextElement(remote,'h4','Google Sheets');addTextElement(remote,'strong',x.remoteEventTime?'Last matching logged edit: '+conflictTime(x.remoteEventTime):'Field modification time unknown');if(x.remoteAgent||x.remoteDevice)addTextElement(remote,'small','Logged agent: '+(x.remoteAgent||'Unknown')+' | Device: '+String(x.remoteDevice||'Unknown').slice(0,8));if(!x.remoteEventTime&&x.remoteRowUpdated)addTextElement(remote,'small','Row last updated: '+conflictTime(x.remoteRowUpdated));if(Number.isFinite(lt)&&Number.isFinite(rt)&&rt>lt)addTextElement(remote,'small','Newer recorded time');addTextElement(remote,'p',visibleConflictValue(x.remote));box.append(local,remote);const actions=document.createElement('div');actions.className='conflictActions';conflictActions(actions,item,x);box.append(actions);}list.append(box)}if(!list.children.length)addTextElement(list,'p','No flagged pending operations.');openAppDialog($('#conflictDialog'))}

async function queueWrite(path,opt){
 const item={id:crypto.randomUUID(),key:workbookKey(),bookId:book.id,path,opt,createdAt:nextQueueTimestamp(),attempts:0};
 if(path==='/values:batchUpdate'){item.baseline=await queuedBaseline(JSON.parse(opt.body).data);item.agent=String(pref().agentName||'').trim()||'Unknown';item.device=localStorage.ccDeviceId||(localStorage.ccDeviceId=crypto.randomUUID());}await idbPut('queue',item);
 try{const count=(await idbAll('queue')).filter(x=>x.bookId===item.bookId).length;if(book?.id===item.bookId){if(reconnectRequired)reconnectCount=count;updateLocalSyncStatus(`${count} pending local change${count===1?'':'s'}`);state('Local \u00b7 pending sync');await saveLocalSnapshot()}}catch(error){console.warn('Write queued, but local status or snapshot could not be updated',error)}
 return{queued:true};
}
function operationContacts(item){
 if(item.path==='/values:batchUpdate')return item.baseline?.length?new Set(item.baseline.map(x=>String(x.contactId))):null;
 if(item.path.includes(':append?')){try{const rows=JSON.parse(item.opt.body).values;if(rows.length&&rows.every(r=>r[1]))return new Set(rows.map(r=>String(r[1])))}catch{}}
 return null;
}
function overlapsBlocked(ids,blocked){return !ids||[...ids].some(id=>blocked.has(id))}
async function refreshConflictBadge(){const source=workbookKey(),items=await pendingForWorkbook();if(source!==workbookKey())return;const count=items.filter(x=>x.conflicts?.length&&x.lastError==='Conflict requires review').length;const b=$('#bannerConflicts');b.hidden=!count;b.textContent=count+' conflict'+(count===1?'':'s');}
async function archiveResolution(item){if(!item.resolutions?.length)return;await idbPut('snapshots',{key:'resolution:'+item.id,bookId:item.bookId,worksheetKey:item.key,agent:item.agent||'',device:item.device||'',resolutions:item.resolutions,completedAt:new Date().toISOString()})}
const CHANGE_LOG='PWA_Change_Log';
const CHANGE_HEADERS=['Event ID','Worksheet ID','Contact ID','Field','Original','Value','Modified UTC','Agent','Device','Resolution'];
async function getChangeSheet(){const meta=await api('?fields=sheets(properties(sheetId,title,hidden))');let p=meta.sheets?.find(x=>x.properties.title===CHANGE_LOG)?.properties;if(!p){const r=await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{addSheet:{properties:{title:CHANGE_LOG,hidden:true}}}]})});p=r.replies[0].addSheet.properties;await api('/values/'+encodeURIComponent(sheet(CHANGE_LOG)+'!A1:J1')+'?valueInputOption=RAW',{method:'PUT',body:JSON.stringify({values:[CHANGE_HEADERS]})})}const head=await vals(sheet(CHANGE_LOG)+'!A1:J1');if(JSON.stringify(head[0])!==JSON.stringify(CHANGE_HEADERS))throw Error('Change log headers do not match; no upload attempted');return p.sheetId}
function auditRows(item,worksheetId){return (item.baseline||[]).map((x,i)=>[item.id+':'+i,String(worksheetId),x.contactId,x.header,x.base,x.local,item.createdAt,item.agent||'',item.device||'',JSON.stringify(item.resolutions||[])]);}
async function sharedAudit(item){if(!item.baseline?.length)return;const was=remoteSyncActive;remoteSyncActive=true;try{const rows=auditRows(item,tab.id),id=await getChangeSheet(),existing=await vals(sheet(CHANGE_LOG)+'!A2:A'),seen=new Set(existing.map(r=>r[0])),missing=rows.filter(r=>!seen.has(r[0]));if(!missing.length)return;await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{appendCells:{sheetId:id,rows:missing.map(r=>({values:r.map(v=>({userEnteredValue:{stringValue:String(v??'')}}))})),fields:'userEnteredValue'}}]})})}finally{remoteSyncActive=was}}
function missingLogRows(rows,remote){const seen=new Set(remote.map(r=>String(r[0])));return rows.filter(r=>{const id=String(r[0]);if(seen.has(id))return false;seen.add(id);return true});}
async function pendingAppendOptions(item){
 const path=decodeURIComponent(item.path),match=/^\/values\/'(PWA_Call_Log|PWA_Lead_Status_Log)'!A:H:append\?/.exec(path);if(!match)return item.opt;
 const body=JSON.parse(item.opt.body);if(!body.values?.length||body.values.some(r=>!r[0]))return item.opt;
 const remaining=missingLogRows(body.values,await vals(sheet(match[1])+'!A2:A'));
 return remaining.length?{...item.opt,body:JSON.stringify({...body,values:remaining})}:null;
}
async function syncPendingChanges(){
 if(resolvingConflict||syncingLocal||messageFollowUpBusy||!token||!book)return;
 const source=book.id,usedToken=token;let problem='';syncingLocal=true;
 try{
  const items=(await idbAll('queue')).filter(x=>x.bookId===source).sort((a,b)=>String(a.createdAt??'').localeCompare(String(b.createdAt??'')));
  const blocked=new Set();
  for(const item of items){
   if(book?.id!==source||token!==usedToken)break;
   if(item.valuesAccepted){if(item.key!==workbookKey())break;try{await sharedAudit(item);await archiveResolution(item);await idbDelete('queue',item.id);continue}catch(error){problem='Values saved; audit pending: '+error.message;break}}
   const ids=operationContacts(item);if(blocked.size&&overlapsBlocked(ids,blocked)){if(!ids)break;for(const id of ids)blocked.add(id);continue;}
   if(!await reviewQueuedItem(item)){problem=item.lastError;if(item.lastError==='Conflict requires review'&&ids){for(const id of ids)blocked.add(id);continue}break;}
   if(item.path==='/values:batchUpdate'&&!JSON.parse(item.opt.body).data.length){await archiveResolution(item);await idbDelete('queue',item.id);continue;}
   try{
    const opt=await pendingAppendOptions(item);if(book?.id!==source||token!==usedToken||item.path==='/values:batchUpdate'&&item.key!==workbookKey())break;if(!opt){await idbDelete('queue',item.id);continue}
    const r=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+item.bookId+item.path,{...opt,headers:{Authorization:'Bearer '+usedToken,'Content-Type':'application/json'}});
    if(r.ok){if(item.path==='/values:batchUpdate'){item.valuesAccepted=true;await idbPut('queue',item);if(item.key!==workbookKey())break;await sharedAudit(item);}await archiveResolution(item);await idbDelete('queue',item.id);continue}
    if(r.status===401){requireGoogleReconnect(usedToken);break}
    let body;try{body=await r.json()}catch{}
    problem=body?.error?.message||`Google API ${r.status}`;
    if(r.status!==429){item.attempts=(item.attempts||0)+1;item.lastError=problem;await idbPut('queue',item)}
    break;
   }catch(error){problem=navigator.onLine?(error.message||'Sync request failed'):'Offline';break}
  }
  const left=(await idbAll('queue')).filter(x=>x.bookId===source).length;
  if(book?.id===source){if(reconnectRequired){reconnectCount=left;state('Reconnect to sync')}updateLocalSyncStatus(left?`${left} pending local change${left===1?'':'s'}${problem?' \u00b7 '+problem:''}`:`Synced \u00b7 ${new Date().toLocaleString()}`)}
  return problem;
 }finally{syncingLocal=false;void refreshConflictBadge().catch(()=>{})}
}
async function saveLocalSnapshot(){if(!workbookKey()||!contacts.length)return;await idbPut('snapshots',{key:workbookKey(),leadCellSchema:2,book,tab,headers,hr,cols,contacts,callRows:localCallRows,leadRows:localLeadRows,savedAt:new Date().toISOString()});updateLocalSyncStatus(`Local copy saved · ${new Date().toLocaleString()}`)}function scheduleLocalSnapshot(){clearTimeout(snapshotTimer);snapshotTimer=setTimeout(()=>saveLocalSnapshot().catch(()=>{}),250)}async function restoreLocalSnapshot(){const snap=await idbGet('snapshots',workbookKey());if(!snap)return false;headers=snap.headers||[];hr=snap.hr||0;cols=snap.cols||{};contacts=(snap.contacts||[]).map(c=>{const saved=decodeLeadStatus(c.leadStatus);return {...c,callOutcome:callOutcome(c.outcome,c.followUp),leadStatus:migrateLeadStatus(c.outcome,saved.leadStatus),messageFollowUp:Boolean(c.messageFollowUp||saved.messageFollowUp),legacyMessageFollowUp:c.legacyMessageFollowUp??(snap.leadCellSchema!==2&&cols.messageFollowUp>=0&&Boolean(c.messageFollowUp))}});localCallRows=snap.callRows||[];localLeadRows=snap.leadRows||[];localHistoryReady=true;buildDuplicateGroups();$('#connectPanel').classList.add('hidden');$('#tabPanel').classList.add('hidden');$('#appPanel').classList.remove('hidden');updateSourceDisplay();state('Local copy');filter();updateLocalSyncStatus(`Local copy · ${contacts.length} contacts · ${new Date(snap.savedAt).toLocaleString()}`);scheduleAutosync();return true}async function primeHistoryCache(force=false){if(localHistoryReady&&!force)return;await Promise.all([ensureLog(),ensureLeadStatusLog()]);[localCallRows,localLeadRows]=await Promise.all([vals("'PWA_Call_Log'!A2:H"),vals("'PWA_Lead_Status_Log'!A2:H")]);localHistoryReady=true;await saveLocalSnapshot()}function autosyncMinutes(){const v=Number(localStorage.autosyncInterval||1);return[1,5,10].includes(v)?v:1}async function pendingForWorkbook(){if(!book?.id)return[];return(await idbAll('queue')).filter(x=>x.bookId===book.id)}function scheduleAutosync(){clearInterval(autosyncTimer);const minutes=autosyncMinutes();const select=$('#autosyncInterval');if(select)select.value=String(minutes);autosyncTimer=setInterval(runAutosync,minutes*60000)}function pullReady(){return Boolean(exitWorksheetLoaded()&&token&&navigator.onLine&&!worksheetSwitchBusy&&!callSaveBusy&&!leadSaveBusy&&!messageFollowUpBusy&&!usernameSaving&&!navigationBusy&&!contactHistoryClearBusy&&!exitBusy&&!document.querySelector('dialog[open]')&&$('#phoneEditor').classList.contains('hidden')&&document.activeElement!==$('#remark')&&(!current()||$('#remark').value.trim()===String(current().savedRemark??'')))}
function reconcileHistoryRows(rows){const seen=new Set();return rows.filter(r=>{if(!r[0])return true;if(seen.has(r[0]))return false;seen.add(r[0]);return true})}
function prepareRemoteContacts(rows,mapping,columns,oldContacts){
 const ids=new Set(),prior=new Map(oldContacts.map(c=>[String(c.id),c])),next=[];
 for(let r=mapping.headerRow+1;r<rows.length;r++){
  const row=rows[r]||[];if(!row.some(v=>String(v??'').trim()))continue;
  const id=String(row[columns.id]??'');if(!id||ids.has(id))throw Error('Missing or duplicate Contact ID. Review worksheet online.');ids.add(id);
  const old=prior.get(id);if(!old)throw Error('New contact detected. Refresh local copy manually.');
  const phones=contactPhones(row,mapping.phones),oldCol=old.phones[old.selected]?.col,selected=Math.max(0,phones.findIndex(p=>p.col===oldCol));
  const lead=decodeLeadStatus(row[columns.leadStatus],row[columns.messageFollowUp]);
  const outcome=row[columns.outcome]||'Not contacted',followUp=row[columns.follow]||'',remark=String(row[columns.remark]??'');
  const reserved=new Set([mapping.name,...mapping.phones,...mapping.addresses,...Object.values(columns)]),extra={};headers.forEach((h,i)=>{if(!reserved.has(i)&&row[i])extra[h]=row[i]});
  next.push({...old,id,row:r+1,name:row[mapping.name]||'Unnamed',phones,selected,allPhoneCells:mapping.phones.flatMap(col=>String(row[col]??'').trim()?[{col,label:headers[col],value:String(row[col]).trim()}]:[]),address:ContactCallerMapping.addressParts(row,mapping.addresses),extra,remark,savedRemark:remark,outcome,followUp,last:row[columns.last]||'',attempts:Number(row[columns.attempt]||0),callOutcome:callOutcome(outcome,followUp),...lead,leadStatus:migrateLeadStatus(outcome,lead.leadStatus),waUsername:String(row[columns.waUsername]??'')});
 }
 if(next.length!==oldContacts.length)throw Error('Contact rows changed. Refresh local copy manually.');return next;
}
function preservePendingContacts(next,old,pending){const blocked=new Set();for(const item of pending){const ids=operationContacts(item);if(!ids)return null;for(const id of ids)blocked.add(id)}const prior=new Map(old.map(c=>[String(c.id),c]));return next.map(c=>blocked.has(String(c.id))?prior.get(String(c.id)):c)}
async function pullRemoteChanges(){
 if(!pullReady())return false;const source=workbookKey(),original=contacts;
 const pendingBefore=await pendingForWorkbook();if(pendingBefore.some(x=>!operationContacts(x)))return false;
 const saved=JSON.parse(localStorage.getItem(mapStorageKey())||'null');if(!saved)return false;
 const [rows,calls,leads]=await Promise.all([vals(sheet(tab.title)),vals("'PWA_Call_Log'!A2:H"),vals("'PWA_Lead_Status_Log'!A2:H")]);
 if(source!==workbookKey()||contacts!==original||!pullReady())return false;
 if(JSON.stringify(rows[hr]||[])!==JSON.stringify(headers))throw Error('Headers changed. Use Map columns to review.');
 const mapping=ContactCallerMapping.resolve(rows,saved);if(!mapping||mapping.headerRow!==hr)throw Error('Mapping changed. Review columns.');
 const pendingAfter=await pendingForWorkbook();if(JSON.stringify(pendingAfter)!==JSON.stringify(pendingBefore))return false;
 const next=preservePendingContacts(prepareRemoteContacts(rows,mapping,cols,contacts),contacts,pendingAfter);if(!next)return false;
 if(pendingAfter.length&&next.some(c=>!c||!rows[c.row-1]||String(rows[c.row-1][cols.id])!==String(c.id)))return false;
 if(!pullReady()||source!==workbookKey())return false;
 const openId=current()?.id,position=$('#card').scrollTop,priorIds=filteredNavAnchor||view.map(c=>String(c.id));
 contacts=next;localCallRows=reconcileHistoryRows([...calls,...(pendingAfter.length?localCallRows:[])]);localLeadRows=reconcileHistoryRows([...leads,...(pendingAfter.length?localLeadRows:[])]);localHistoryReady=true;
 buildDuplicateGroups();filter(false,{openId,priorIds});$('#card').scrollTop=position;if(historyOpen&&current())await loadHistory();await saveLocalSnapshot();return true;
}
async function runAutosync(){if(autosyncRunning||syncingLocal||remoteSyncActive||!book?.id||!token||worksheetSwitchBusy)return;if(!navigator.onLine){state('Offline - changes remain local');return}autosyncRunning=true;try{const pending=await pendingForWorkbook();if(pending.length)await syncPendingChanges();const left=(await pendingForWorkbook()).length;if(await pullRemoteChanges())state(left?'Remote refreshed - pending edits preserved':'Synced - remote refreshed');else if(left)state('Pending local edits')}catch(error){state('Sync delayed: '+error.message)}finally{autosyncRunning=false}}
function saveSelection(){localStorage.selection=JSON.stringify({book,tab});updateSourceDisplay()}async function api(path,opt={}){
 const write=(opt.method||'GET')!=='GET';
 const localEdit=path==='/values:batchUpdate'||(path.startsWith('/values/')&&path.includes(':append?'));
 if(write&&!remoteSyncActive&&(token||localEdit)&&workbookKey())return queueWrite(path,opt);
 const usedToken=token;if(!usedToken)throw Error('Reconnect Google');
 const r=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+book.id+path,{...opt,headers:{Authorization:'Bearer '+usedToken,'Content-Type':'application/json'}});
 if(r.status===401)requireGoogleReconnect(usedToken);
 const j=await r.json();if(!r.ok)throw Error(j.error?.message||'Google API '+r.status);return j;
}
async function listTabs(){let j=await api('?fields=properties.title,sheets.properties');book.name=j.properties.title;$('#selectedFile').textContent='Selected: '+book.name;$('#sheetTab').innerHTML='';j.sheets.filter(({properties:p}) => !INTERNAL_LOG_TABS.has(p.title)&&p.title!==CHANGE_LOG&&p.title!==SETTINGS_TAB).forEach(({properties:p})=>{let o=new Option(p.title,p.sheetId);o.dataset.title=p.title;$('#sheetTab').add(o)});$('#tabPanel').classList.remove('hidden');saveSelection()}async function vals(range){return(await api('/values/'+encodeURIComponent(range)+'?majorDimension=ROWS')).values||[]}async function batch(data,valueInputOption='USER_ENTERED'){return api('/values:batchUpdate',{method:'POST',body:JSON.stringify({valueInputOption,data})})}function col(alias){return headers.findIndex(x=>alias.includes(norm(x)))}function header(rows){let b={r:0,s:-1};rows.slice(0,20).forEach((row,r)=>{let n=row.map(norm),s=n.filter(x=>A.name.includes(x)).length*3+n.filter(x=>A.phone.includes(x)).length*3;if(s>b.s)b={r,s}});return b.r}function callOutcome(outcome,followUp){if(outcome==='Successful'||outcome==='Interested')return'Answered';if(outcome==='Answered')return'Answered';if(outcome==='Failed')return'Failed';if(outcome==='No answer')return'No answer';if(outcome==='Call later')return'Call later';return'Not contacted'}function decodeLeadStatus(value, legacyFlag=''){
 const raw=String(value??'').trim(), tagged=/(?:^|\s*\|\s*)Messaged$/i;
 const marked=tagged.test(raw), base=raw.replace(tagged,'').trim();
 const legacyMessageFollowUp=/^messaged$/i.test(String(legacyFlag??'').trim());
 return {leadStatus:!base||/^new$/i.test(base)?'New':base,messageFollowUp:marked||legacyMessageFollowUp,legacyMessageFollowUp};
}
function encodeLeadStatus(status,marked){
 const base=decodeLeadStatus(status).leadStatus, cell=base==='New'?'':base;
 return marked?(cell?cell+' | Messaged':'Messaged'):cell;
}
function leadCellWrite(c,status=c.leadStatus,marked=c.messageFollowUp){
 return {range:`${sheet(tab.title)}!${a1(cols.leadStatus)}${c.row}`,values:[[encodeLeadStatus(status,marked)]]};
}
const LEGACY_CONTACT_BLOCK='Do not contact';
function migrateLeadStatus(outcome,value){if(RETIRED_LEADS.has(value))return value;if(value&&['New','Interested','Not interested','Appointed agent','Viewing arranged','Negotiating','Deal completed',LEGACY_CONTACT_BLOCK].includes(value))return value;return'New'}function isFollowUpFuture(c){const t=new Date(c.followUp||'').getTime();return c.outcome==='Call later'&&c.followUp&&!Number.isNaN(t)&&t>Date.now()}function leadStatusLabel(value){return String(value||'New').toUpperCase()}function statusRule(sheetId,statusCol,value,bg,fg,bold=false){return{addConditionalFormatRule:{rule:{ranges:[{sheetId,startRowIndex:hr+1,startColumnIndex:statusCol,endColumnIndex:statusCol+1}],booleanRule:{condition:{type:'TEXT_EQ',values:[{userEnteredValue:value}]},format:{backgroundColorStyle:{rgbColor:bg},textFormat:{foregroundColorStyle:{rgbColor:fg},bold}}}},index:0}}}

// Reuse the app's light-theme Call Outcome palette in Google Sheets.
function callOutcomeFormatRequests(formats, sheetId, column, firstRowIndex, leadDeletions, leadAdditions) {
  if (!Number.isInteger(column) || column < 0) return [];
  const rgb = hex => ({red: (hex >> 16) / 255, green: ((hex >> 8) & 255) / 255, blue: (hex & 255) / 255});
  const sameRgb = (a, b) => a && b && ['red', 'green', 'blue'].every(k => Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < 0.00001) && (a.alpha ?? 1) === (b.alpha ?? 1);
  const removed = new Set(leadDeletions);
  const pending = [];
  let index = formats.length - removed.size + leadAdditions;
  for (const [value, background, text, bold] of [
    ['Not contacted', 0xe8eaed, 0x3c4043, false],
    ['Answered',      0xd7f4df, 0x145c2b, true],
    ['No answer',     0xffe5bd, 0x824705, true],
    ['Failed',        0xf9d5d8, 0x821923, true],
    ['Call later',    0xd8e9ff, 0x184d88, true]
  ]) {
    const bg = rgb(background), fg = rgb(text);
    // Keep existing equivalent rules in place. Do not replace custom rules.
    const exists = formats.some((rule, i) => {
      if (removed.has(i) || rule.ranges?.length !== 1) return false;
      const r = rule.ranges[0], b = rule.booleanRule, f = b?.format, t = f?.textFormat;
      return r.sheetId === sheetId && (r.startRowIndex ?? 0) === firstRowIndex && r.endRowIndex == null &&
        (r.startColumnIndex ?? 0) === column && r.endColumnIndex === column + 1 &&
        b?.condition?.type === 'TEXT_EQ' && b.condition.values?.length === 1 && b.condition.values[0].userEnteredValue === value &&
        sameRgb(f?.backgroundColorStyle?.rgbColor ?? f?.backgroundColor, bg) &&
        sameRgb(t?.foregroundColorStyle?.rgbColor ?? t?.foregroundColor, fg) && Boolean(t?.bold) === bold;
    });
    if (!exists) {
      const request = statusRule(sheetId, column, value, bg, fg, bold);
      request.addConditionalFormatRule.index = index++;
      pending.push(request);
    }
  }
  return pending;
}
async function configureWorksheetColumns(){const technical=[cols.id,cols.last,cols.outcome,cols.attempt,cols.updated,cols.legacyStatus].filter(i=>i>=0),visible=[cols.callOutcome,cols.leadStatus,cols.remark,cols.follow].filter(i=>i>=0),requests=[];for(const i of technical)requests.push({updateDimensionProperties:{range:{sheetId:tab.id,dimension:'COLUMNS',startIndex:i,endIndex:i+1},properties:{hiddenByUser:true},fields:'hiddenByUser'}});for(const i of visible)requests.push({updateDimensionProperties:{range:{sheetId:tab.id,dimension:'COLUMNS',startIndex:i,endIndex:i+1},properties:{hiddenByUser:false},fields:'hiddenByUser'}});const meta=await api('?includeGridData=false&fields=sheets(properties(sheetId),conditionalFormats)');const sh=meta.sheets?.find(x=>x.properties?.sheetId===tab.id),formats=sh?.conditionalFormats||[],values=new Set(['New','Interested','Not interested','Appointed agent','Viewing arranged','Negotiating','Deal completed',LEGACY_CONTACT_BLOCK]);const deletions=[];formats.forEach((rule,index)=>{const v=rule.booleanRule?.condition?.values?.[0]?.userEnteredValue,ranges=rule.ranges||[];if(values.has(v)&&ranges.some(r=>r.sheetId===tab.id&&r.startColumnIndex===cols.leadStatus&&r.endColumnIndex===cols.leadStatus+1))deletions.push(index)});deletions.sort((a,b)=>b-a).forEach(index=>requests.push({deleteConditionalFormatRule:{sheetId:tab.id,index}}));const rules=[['New',{red:.88,green:.89,blue:.91},{red:.30,green:.32,blue:.36},false],['Interested',{red:.91,green:.84,blue:1},{red:.33,green:.12,blue:.55},true],['Not interested',{red:.94,green:.88,blue:.88},{red:.48,green:.22,blue:.22},false],['Appointed agent',{red:.78,green:.94,blue:.82},{red:.05,green:.35,blue:.16},true],['Viewing arranged',{red:.77,green:.87,blue:1},{red:.06,green:.25,blue:.55},true],['Negotiating',{red:1,green:.93,blue:.55},{red:.48,green:.30,blue:.01},true],['Deal completed',{red:.62,green:.90,blue:.72},{red:.02,green:.28,blue:.12},true]];for(const [value,bg,fg,bold] of rules)requests.push(statusRule(tab.id,cols.leadStatus,value,bg,fg,bold));requests.push(...callOutcomeFormatRequests(formats,tab.id,cols.callOutcome,hr+1,deletions,rules.length));if(requests.length)await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests})})}

// Snapshot the phone flags from the same rows and normalisation used by Contact Caller.
// A new online load recomputes the snapshot. No cell contents or base styles are written.
const PHONE_FLAG_SPECS = [
  ['=N("CONTACT_CALLER_PHONE_FLAGS_DUPLICATE_V1")=0', {red:1,green:0.88,blue:0.64}],
  ['=N("CONTACT_CALLER_PHONE_FLAGS_MISSING_V1")=0', {red:1,green:0.83,blue:0.85}]
];
function phoneFlagRanges(rows, firstRowIndex, phoneColumns, sheetId) {
  const columns = [...new Set(phoneColumns)].sort((a,b)=>a-b);
  if (!columns.length) return [[],[]];
  const owners = new Map(), duplicates = new Set();
  const missing = new Map([[columns[0],[]]]);
  const matches = new Map(columns.map(c=>[c,[]]));
  const read = value => String(value ?? '').trim();
  for (let r=firstRowIndex;r<rows.length;r++) {
    const row=rows[r] || [];
    if (!row.some(v=>read(v)!=='')) continue;
    let present=false;
    for (const col of columns) {
      const value=read(row[col]);
      if (!value) continue;
      present=true;
      const key=duplicatePhoneKey(value);
      if (!key) continue;
      if (!owners.has(key)) owners.set(key,r);
      else if (owners.get(key)!==r) duplicates.add(key);
    }
    if (!present) missing.get(columns[0]).push(r);
  }
  if (duplicates.size) {
    for (let r=firstRowIndex;r<rows.length;r++) for (const col of columns) {
      const value=read(rows[r]?.[col]);
      if (value && duplicates.has(duplicatePhoneKey(value))) matches.get(col).push(r);
    }
  }
  function compact(byColumn) {
    const result=[];
    for (const [col, indexes] of byColumn) {
      let current;
      for (const r of indexes) {
        if (current && current.endRowIndex===r) current.endRowIndex++;
        else {
          current={sheetId,startRowIndex:r,endRowIndex:r+1,startColumnIndex:col,endColumnIndex:col+1};
          result.push(current);
        }
      }
    }
    return result;
  }
  return [compact(matches),compact(missing)];
}
function phoneFlagRequests(formats, rangesByKind, sheetId) {
  const requests=[];
  const formulas=new Set(PHONE_FLAG_SPECS.map(([formula])=>formula));
  for (let index=formats.length-1;index>=0;index--) {
    const condition=formats[index].booleanRule?.condition;
    if (condition?.type==='CUSTOM_FORMULA' && formulas.has(condition.values?.[0]?.userEnteredValue)) {
      requests.push({deleteConditionalFormatRule:{sheetId,index}});
    }
  }
  let index=0;
  PHONE_FLAG_SPECS.forEach(([formula,rgbColor],kind)=>{
    const ranges=rangesByKind[kind];
    for (let i=0;i<ranges.length;i+=500) {
      requests.push({addConditionalFormatRule:{index:index++,rule:{ranges:ranges.slice(i,i+500),booleanRule:{condition:{type:'CUSTOM_FORMULA',values:[{userEnteredValue:formula}]},format:{backgroundColorStyle:{rgbColor}}}}}});
    }
  });
  return requests;
}
async function configurePhoneFlags(rows, firstRowIndex, phoneColumns, sheetId) {
  const ranges=phoneFlagRanges(rows,firstRowIndex,phoneColumns,sheetId);
  const meta=await api('?includeGridData=false&fields=sheets(properties(sheetId),conditionalFormats)');
  const target=meta.sheets?.find(s=>s.properties?.sheetId===sheetId);
  if (!target) throw Error('Contact worksheet not found');
  const requests=phoneFlagRequests(target.conditionalFormats || [],ranges,sheetId);
  if (requests.length) await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests})});
}
/* Contact Caller column-mapping component. Not an installable app update.
 * Input: formatted worksheet values. All indexes are zero-based.
 * Persist the result of capture() by spreadsheet ID and sheet ID.
 * If resolve() returns null, show the mapping UI again before writing.
 */
'use strict';
const ContactCallerMapping = (() => {
 const text = v => String(v ?? '').trim();
 const normalized = v => text(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const letter = i => { let s=''; for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s; return s; };
 const key = (spreadsheetId,sheetId) => 'cc.columnMapping:'+JSON.stringify([spreadsheetId,sheetId]);
 function addressParts(row,columns){const seen=new Set();return columns.map(i=>text(row[i])).filter(v=>{const key=v.toLowerCase().replace(/\s+/g,' ');if(!key||seen.has(key))return false;seen.add(key);return true}).join(', ')}
 function capture(rows, headerRow, name, address, phones){
 const addresses=Array.isArray(address)?[...address]:address==null?[]:[address];
  const h=rows[headerRow];
  if(!Number.isInteger(headerRow)||headerRow<0||!Array.isArray(h))throw Error('Choose a valid header row.');
  if(!Array.isArray(phones)||!phones.length)throw Error('Select at least one phone column.');
  const selected=[name,...addresses,...phones];
  if(selected.some(i=>!Number.isInteger(i)||i<0||i>=h.length||!text(h[i])))throw Error('Choose columns with nonblank headers.');
  if(new Set(selected).size!==selected.length)throw Error('Each mapped field must use a different column.');
  return {headerRow,name,address:addresses[0]??null,addresses,phones:[...phones],headers:h.map(text)};
 }
 function resolve(rows,saved){
  try{
   const prev=capture([saved.headers],0,saved.name,saved.addresses??saved.address,saved.phones);
   const h=rows[saved.headerRow]?.map(text);if(!h)return null;
   const same=h.length===prev.headers.length&&h.every((v,i)=>v===prev.headers[i]);
   const remap=i=>{
    const label=normalized(prev.headers[i]);
    const hits=h.flatMap((v,j)=>normalized(v)===label?[j]:[]);
    if(same&&hits.length===1)return i;
    if(hits.length!==1||prev.headers.filter(v=>normalized(v)===label).length!==1)throw Error('Ambiguous or missing header');
    return hits[0];
   };
   return capture(rows,saved.headerRow,remap(prev.name),prev.addresses.map(remap),prev.phones.map(remap));
  }catch{return null;}
 }
 function preview(rows,mapping){
  const result=[];
  for(let i=mapping.headerRow+1;i<rows.length&&result.length<3;i++){
   const row=rows[i]??[],name=text(row[mapping.name]),address=addressParts(row,mapping.addresses??(mapping.address===null?[]:[mapping.address]));
   const phones=mapping.phones.flatMap(column=>text(row[column])?[{column,label:mapping.headers[column],value:text(row[column])}]:[]);
   if(name||phones.length)result.push({row:i+1,name,address,phones});
  }
  return result;
 }
 return Object.freeze({key,letter,capture,resolve,preview,addressParts});
})();
const MAP_FIELDS=new Set([...REQUIRED,'Call Status','Message follow-up'].map(norm));
const mapAllowed=h=>String(h??'').trim()&&!MAP_FIELDS.has(norm(h));
const mapStorageKey=()=>ContactCallerMapping.key(book.id,tab.id);
function suggestColumns(h){
 const pick=keys=>h.findIndex(x=>mapAllowed(x)&&keys.includes(norm(x)));
 return {name:pick(A.name),addresses:h.flatMap((x,i)=>mapAllowed(x)&&(A.address.includes(norm(x))||/^(?:address(?: line)? [1-9]|street|postcode|postal code|zip code|state|province|country|district)$/.test(norm(x)))?[i]:[]),phones:h.flatMap((x,i)=>mapAllowed(x)&&(A.phone.includes(norm(x))||/^(?:(?:office|work|home|mobile|cell|business|alternate) ?(?:phone|number|telephone|tel)?|(?:phone|mobile|number|contact number) [0-9]+)$/.test(norm(x)))?[i]:[])};
}
function mappingDialog(rows,start,saved){
 const d=$('#columnMapping'),head=$('#mappingHeader'),name=$('#mappingName'),address=$('#mappingAddress'),phones=$('#mappingPhones'),save=$('#mappingSave'),preview=$('#mappingPreview'),msg=$('#mappingError');
 $('#mappingTitleHelp').textContent='Worksheet: '+tab.title;
 head.max=String(rows.length);head.value=String(start+1);
 const draw=(init=null)=>{
  const h=rows[Number(head.value)-1]||[], suggested=init||suggestColumns(h);
  name.replaceChildren(new Option('Choose name column',''));address.replaceChildren();phones.replaceChildren();$('#mappingPrimary').replaceChildren();$('#mappingPrimary').dataset.preferred=String(init?.phones[0]??suggested.phones.find(i=>/mobile|cell|handphone/i.test(h[i]))??suggested.phones[0]??'');
  h.forEach((label,i)=>{if(!mapAllowed(label))return;const title=ContactCallerMapping.letter(i)+' \u00b7 '+label;
   name.add(new Option(title,String(i)));const al=document.createElement('label'),ab=document.createElement('input');ab.type='checkbox';ab.value=String(i);ab.checked=(suggested.addresses??[]).includes(i);al.append(ab,document.createTextNode(title));address.append(al);
   const l=document.createElement('label'), cb=document.createElement('input');cb.type='checkbox';cb.value=String(i);cb.checked=suggested.phones.includes(i);l.append(cb,document.createTextNode(title));phones.append(l);
  });name.value=suggested.name>=0?String(suggested.name):'';refresh();
 };
 let choice=null;
 function refresh(){
  preview.replaceChildren();choice=null;
  const chosen=[...phones.querySelectorAll('input:checked')].map(x=>Number(x.value)),primary=$('#mappingPrimary'),old=primary.value||primary.dataset.preferred,h=rows[Number(head.value)-1]||[];
  primary.replaceChildren(...chosen.map(i=>new Option(ContactCallerMapping.letter(i)+' - '+h[i],String(i))));
  const suggested=chosen.find(i=>/mobile|cell|handphone/i.test(h[i]));primary.value=chosen.includes(Number(old))&&old!==''?old:String(suggested??chosen[0]??'');
  try{choice=ContactCallerMapping.capture(rows,Number(head.value)-1,name.value===''?-1:Number(name.value),[...address.querySelectorAll('input:checked')].map(x=>Number(x.value)),[...phones.querySelectorAll('input:checked')].map(x=>Number(x.value)));choice.phones=[Number(primary.value),...choice.phones.filter(i=>i!==Number(primary.value))];choice.primaryConfirmed=true;msg.textContent='';
   for(const item of ContactCallerMapping.preview(rows,choice)){const li=document.createElement('li');li.textContent=['Row '+item.row,item.name,item.address,...item.phones.map(p=>p.label+': '+p.value)].filter(Boolean).join(' \u00b7 ');preview.append(li)}
  }catch(error){msg.textContent=error.message}
  save.disabled=!choice;
 }
 $('#mappingPrimary').onchange=refresh;head.oninput=()=>draw();name.onchange=address.onchange=phones.onchange=refresh;draw(saved);
 return new Promise(resolve=>{
  let result=null;
  save.onclick=()=>{if(choice){result=choice;d.close('save')}};
  d.addEventListener('close',()=>resolve(result),{once:true});openAppDialog(d);
 });
}
const SETTINGS_TAB='PWA_Settings';
const SETTINGS_HEADERS=['Worksheet ID','Mapping JSON','Saved UTC'];
async function sharedMappingRows(){const meta=await api('?fields=sheets(properties(sheetId,title,hidden))');const p=meta.sheets?.find(x=>x.properties.title===SETTINGS_TAB)?.properties;if(!p)return null;const rows=await vals(sheet(SETTINGS_TAB)+'!A:C');if(JSON.stringify(rows[0])!==JSON.stringify(SETTINGS_HEADERS))throw Error('PWA_Settings headers do not match');return rows;}
function selectSharedMapping(rows,id){const row=(rows||[]).slice(1).filter(r=>String(r[0])===String(id)).at(-1);return row?JSON.parse(row[1]):null;}
let mappingReadVersion=null;
async function publishMapping(mapping){let rows=await sharedMappingRows();if(!rows){const result=await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{addSheet:{properties:{title:SETTINGS_TAB,hidden:true}}}]})});const id=result.replies[0].addSheet.properties.sheetId;await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{updateCells:{start:{sheetId:id,rowIndex:0,columnIndex:0},rows:[{values:SETTINGS_HEADERS.map(stringValue=>({userEnteredValue:{stringValue}}))}],fields:'userEnteredValue'}}]})});rows=[SETTINGS_HEADERS]}
 const prior=selectSharedMapping(rows,tab.id);if(prior&&JSON.stringify(prior)===JSON.stringify(mapping))return;if(JSON.stringify(prior)!==mappingReadVersion)throw Error('Shared mapping changed on another device. Reload before publishing.');await api('/values/'+encodeURIComponent(sheet(SETTINGS_TAB)+'!A:C')+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',body:JSON.stringify({values:[[String(tab.id),JSON.stringify(mapping),new Date().toISOString()]]})});}
async function getContactMapping(rows,force){
 const key=mapStorageKey();let saved=null;
 try{saved=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 const shared=selectSharedMapping(await sharedMappingRows(),tab.id);mappingReadVersion=JSON.stringify(shared);if(shared)saved=shared;
 const resolved=saved?ContactCallerMapping.resolve(rows,saved):null;
 if(resolved&&[resolved.name,...resolved.addresses,...resolved.phones].every(i=>i===null||mapAllowed(rows[resolved.headerRow][i]))&&!force&&saved.primaryConfirmed){resolved.primaryConfirmed=true;return resolved;}
 const start=resolved?.headerRow??(saved&&rows[saved.headerRow]?saved.headerRow:header(rows));
 return mappingDialog(rows,start,resolved);
}
async function ensureContactHeaders(rows,headerRow,missing){
 const start=rows.reduce((width,row)=>Math.max(width,row.length),0);
 const meta=await api('?fields=sheets(properties(sheetId,gridProperties(columnCount)) )'.replaceAll(' ',''));
 const count=meta.sheets?.find(x=>x.properties.sheetId===tab.id)?.properties.gridProperties?.columnCount;
 if(!Number.isInteger(count)||count<start)throw Error('Could not verify worksheet column capacity.');
 const requests=[],needed=start+missing.length-count;
 if(needed>0)requests.push({appendDimension:{sheetId:tab.id,dimension:'COLUMNS',length:needed}});
 requests.push({updateCells:{start:{sheetId:tab.id,rowIndex:headerRow,columnIndex:start},rows:[{values:missing.map(stringValue=>({userEnteredValue:{stringValue}}))}],fields:'userEnteredValue'}});
 await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests})});
}
function contactPhones(row,indices){
 const seen=new Set();return indices.flatMap(col=>{
  const value=String(row[col]??'').trim();if(!value)return [];
  const v=validatePhone(value),key=v.valid?v.normalised:value;
  if(seen.has(key))return [];seen.add(key);
  return [{col,label:headers[col],value}];
 });
}
function preferredPhone(numbers){
 const valid=numbers.map(p=>validatePhone(p.value));const mobile=valid.findIndex((p,i)=>p.valid&&(p.type==='mobile'||/\b(mobile|cell|handphone)\b/i.test(numbers[i].label)));
 return mobile>=0?mobile:Math.max(0,valid.findIndex(p=>p.valid));
}
function compactCard(c){
 const wrap=document.querySelector('#card .leadStatusButtonsWrap'),message=canToggleMessage(c),lead=callOutcome(c.outcome,c.followUp)==='Answered'&&c.leadStatus!==LEGACY_CONTACT_BLOCK;
 wrap.hidden=!message&&!lead;wrap.querySelector('.leadStatusHeading').textContent=message?'Message status':'Lead status';
 for(const b of wrap.querySelectorAll('[data-lead-status]'))b.hidden=!lead;
 $('#notMessagedBtn').hidden=$('#messagedBtn').hidden=!message;
 const name=String(c.waUsername||'').trim(),button=$('#waCompact');
 button.textContent=name?'WhatsApp: '+(name.startsWith('@')?'':'@')+name+' / Edit':'+ Add WhatsApp username';button.title=button.textContent;
 resizeCompactRemark();
}
function resizeCompactRemark(){const t=$('#remark');t.style.setProperty('--rh','60px');t.style.setProperty('--rh',Math.min(120,Math.max(60,t.scrollHeight+2))+'px')}
function showWhatsAppUsername(c,reset=false){
 const label=$('#waUsernameContext'),field=$('#waUsername'),p=c?.phones?.[c.selected];
 if(reset){field.value=c?.waUsername||'';$('#waUsernameStatus').textContent=''}
 label.textContent=p?'Selected number: '+p.label+' \u00b7 '+p.value:'No phone number selected';
 $('#saveWaUsername').disabled=!c||!(cols.waUsername>=0)||usernameSaving;
 if(c&&!(cols.waUsername>=0))$('#waUsernameStatus').textContent='Reload the worksheet online to set up this field.';
}
let usernameSaving=false;
async function saveWhatsAppUsername(){
 const c=current(),field=$('#waUsername'),status=$('#waUsernameStatus'),source=workbookKey(),column=cols.waUsername;
 if(!c||!source||usernameSaving||remoteSyncActive||!(column>=0))return;
 const value=field.value.trim(),before=c.waUsername||'';if(value===before){status.textContent='No changes';return}
 if(before&&!confirm(value?'Replace the saved WhatsApp username?':'Clear the saved WhatsApp username?'))return;
 usernameSaving=true;showWhatsAppUsername(c);
 try{
  const data=[{range:`${sheet(tab.title)}!${a1(column)}${c.row}`,values:[[value]]}];
  await queueWrite('/values:batchUpdate',{method:'POST',body:JSON.stringify({valueInputOption:'RAW',data})});
  if(workbookKey()===source){c.waUsername=value;await saveLocalSnapshot().catch(()=>{});if(current()===c){compactCard(c);status.textContent='Saved on this device; pending sync.'}}
 }catch(error){if(current()===c)status.textContent='Not saved: '+error.message}
 finally{usernameSaving=false;showWhatsAppUsername(current())}
}
async function remapCurrentWorksheet(){
 const source=workbookKey();if(!exitWorksheetLoaded()||!token){toast('Load the worksheet online before changing its mapping.');return}
 if(worksheetActivityBlocked()||usernameSaving)return;
 try{
  if(!await saveRemarkForExit())throw Error('Save the current remark before remapping.');
  if(workbookKey()!==source||worksheetActivityBlocked())return;
  if((await pendingForWorkbook()).length)throw Error('Sync pending edits before remapping.');
  const previous=captureWorksheetState(),target={...tab};
  worksheetSwitchBusy=true;
  try{await load(null,target,true)}catch(error){restoreWorksheetState(previous);state('Worksheet unchanged');if(error.code!=='mapping-cancelled')toast(error.message)}finally{worksheetSwitchBusy=false}
 }catch(error){toast(error.message)}
}

async function load(event,target=null,forceMapping=false){const strict=Boolean(target),o=$('#sheetTab').selectedOptions[0],oldTab=tab,source=book?.id;if(!target&&!o){toast('Choose a worksheet first.');return}if(remoteSyncActive&&!worksheetSwitchBusy)return;tab=target||{id:+o.value,title:o.dataset.title};const pending=(await idbAll('queue')).filter(x=>x.key===workbookKey());if(strict&&pending.length)throw Error('The target worksheet still has pending changes.');if(!strict&&pending.length&&await restoreLocalSnapshot()){updateLocalSyncStatus(`${pending.length} pending local change${pending.length===1?'':'s'}`);state('Local · pending sync');toast('Restored unsynchronised local changes');return}remoteSyncActive=true;try{state('Loading');const title=sheet(tab.title),targetKey=workbookKey();let rows=await vals(title);
const mapping=await getContactMapping(rows,forceMapping);
if(!mapping){const cancelled=Error('Column mapping cancelled.');cancelled.code='mapping-cancelled';throw cancelled}
if(source!==book?.id||targetKey!==workbookKey())throw Error('Worksheet changed while mapping.');
const fresh=await vals(title),chosenHeaders=JSON.stringify(mapping.headers);if(source!==book?.id||targetKey!==workbookKey())throw Error('Worksheet changed while loading.');
if(JSON.stringify(fresh[mapping.headerRow]?.map(v=>String(v??'').trim()))!==chosenHeaders)throw Error('Headers changed while mapping. Load again to review them.');
rows=fresh;hr=mapping.headerRow;headers=[...(rows[hr]||[])];let n=headers.map(norm),missing=REQUIRED.filter(x=>!(x==='Remark'&&n.some(y=>A.remark.includes(y)))&&!n.includes(norm(x)));if(missing.length){const confirmFields=missing.filter(x=>x!=='WhatsApp Username');if(confirmFields.length&&!confirm('Add missing app fields?\n\n'+confirmFields.join('\n')))throw Error('Required fields not added');await ensureContactHeaders(rows,hr,missing);rows=await vals(title);headers=rows[hr]||[];if(JSON.stringify(headers.slice(0,mapping.headers.length).map(v=>String(v??'').trim()))!==chosenHeaders)throw Error('Source headers changed during setup. Load again to review them.')}
let nc=mapping.name,pcs=mapping.phones,ac=mapping.addresses;cols={id:col(['contact id']),remark:col(A.remark),last:col(['last call attempt']),outcome:col(['last call outcome']),attempt:col(['attempt count']),updated:col(['last updated']),follow:col(['next follow up']),callOutcome:col(['call outcome']),leadStatus:col(['lead status']),messageFollowUp:col(['message follow up']),legacyStatus:col(['call status']),address:ac[0]??-1,addressColumns:ac,phoneColumns:pcs,primaryPhoneColumn:pcs[0],waUsername:col(['whatsapp username'])};contacts=[];let updates=[];for(let r=hr+1;r<rows.length;r++){let row=rows[r]||[];if(!row.some(Boolean))continue;let id=row[cols.id];if(!id){id=crypto.randomUUID();updates.push({range:`${sheet(tab.title)}!${a1(cols.id)}${r+1}`,values:[[id]]})}const savedLead=decodeLeadStatus(row[cols.leadStatus],row[cols.messageFollowUp]);const numbers=contactPhones(row,pcs);let reserved=new Set([nc,...pcs,...ac,...Object.values(cols)]),extra={};headers.forEach((h,i)=>{if(!reserved.has(i)&&row[i])extra[h]=row[i]});contacts.push({id,row:r+1,name:row[nc]||'Unnamed',phones:numbers,allPhoneCells:pcs.flatMap(col=>String(row[col]??'').trim()?[{col,label:headers[col],value:String(row[col]).trim()}]:[]),selected:0,waUsername:String(row[cols.waUsername]??''),address:ContactCallerMapping.addressParts(row,ac),remark:row[cols.remark]||'',outcome:row[cols.outcome]||'Not contacted',last:row[cols.last]||'',followUp:row[cols.follow]||'',callOutcome:row[cols.callOutcome]||callOutcome(row[cols.outcome]||'Not contacted',row[cols.follow]||''),...savedLead,leadStatus:migrateLeadStatus(row[cols.outcome]||'Not contacted',savedLead.leadStatus),attempts:+(row[cols.attempt]||0),savedRemark:row[cols.remark]||'',extra})}for(const c of contacts){c.callOutcome=callOutcome(c.outcome,c.followUp);c.leadStatus=migrateLeadStatus(c.outcome,c.leadStatus);updates.push({range:`${sheet(tab.title)}!${a1(cols.callOutcome)}${c.row}`,values:[[c.callOutcome]]})}if(updates.length)await batch(updates);buildDuplicateGroups();await configureWorksheetColumns();const phoneFlagError=await configurePhoneFlags(rows,hr+1,pcs,tab.id).then(()=>null,error=>error);$('#connectPanel').classList.add('hidden');$('#tabPanel').classList.add('hidden');$('#appPanel').classList.remove('hidden');if(!strict)updateSourceDisplay();state('Synchronising local copy');filter();await syncPendingChanges();await primeHistoryCache(true);await saveLocalSnapshot();try{await publishMapping(mapping);localStorage.setItem(mapStorageKey(),JSON.stringify(mapping))}catch{toast('Mapping could not be remembered on this device.')}saveSelection();remoteSyncActive=false;scheduleAutosync();state('Synced');if(phoneFlagError){console.warn('Phone highlighting failed',phoneFlagError);toast('Phone highlighting not refreshed: '+phoneFlagError.message)}}catch(e){remoteSyncActive=false;if(strict)throw e;if(e.code==='mapping-cancelled'){tab=oldTab;updateSourceDisplay();state('Load cancelled');return}if(await restoreLocalSnapshot()){state('Local copy - online load failed');toast('Online load failed: '+e.message);}else{state('Load failed');toast(e.message)}}}function duplicateDecisionKey(){return 'duplicateSeparate:'+(workbookKey()||'unspecified')}function duplicateSeparateSet(){try{return new Set(JSON.parse(localStorage.getItem(duplicateDecisionKey())||'[]'))}catch{return new Set()}}function duplicatePhoneKey(value){const result=validatePhone(value);if(result.valid)return result.normalised;let raw=String(value||'').replace(/\D/g,'');if(raw.startsWith('00'))raw=raw.slice(2);if(raw.startsWith('0'))raw=(pref().country||'60')+raw.slice(1);return raw.length>=8?raw:''}function buildDuplicateGroups(){duplicateGroups=new Map();for(const c of contacts){c.duplicateGroup=[];c.duplicateSuppressed=false;c.duplicateSignature='';c.duplicatePrimary=true;}const parent=contacts.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i])),join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a},owners=new Map();contacts.forEach((c,i)=>c.phones.filter(p=>p.col===cols.primaryPhoneColumn).map(p=>duplicatePhoneKey(p.value)).filter(Boolean).forEach(key=>{if(owners.has(key))join(i,owners.get(key));else owners.set(key,i)}));const grouped=new Map();contacts.forEach((c,i)=>{const root=find(i);if(!grouped.has(root))grouped.set(root,[]);grouped.get(root).push(c)});const separate=duplicateSeparateSet();for(const group of grouped.values()){if(group.length<2)continue;group.sort((a,b)=>a.row-b.row);const signature=group.map(c=>c.id).sort().join('|'),isSeparate=separate.has(signature);group.forEach((c,i)=>{c.duplicateSignature=signature;c.duplicateGroup=group;c.duplicatePrimary=isSeparate||i===0;c.duplicateSuppressed=!isSeparate&&i>0});duplicateGroups.set(signature,group)}}function isQueueContact(c){return !c.duplicateSuppressed}function showDuplicateGroup(c){const group=c?.duplicateGroup||[];if(group.length<2)return;activeDuplicateSignature=c.duplicateSignature;const box=$('#duplicateList');box.innerHTML='';group.forEach((item,i)=>{const row=document.createElement('div');row.className='duplicateRow';const title=document.createElement('strong');title.textContent=(i===0?'Primary · ':'')+item.name;const meta=document.createElement('small');meta.textContent='Worksheet row '+item.row+' · '+item.phones.map(p=>p.value).join(' · ')+' · '+callOutcome(item.outcome,item.followUp)+' · '+item.leadStatus;row.append(title,meta);box.append(row)});$('#keepDuplicatesSeparate').classList.toggle('hidden',!group.some(x=>x.duplicateSuppressed));openAppDialog($('#duplicateDialog'))}function current(){return pinnedContact||view[idx]}function isPendingNow(c){return !['Not interested','Deal completed',LEGACY_CONTACT_BLOCK].includes(c.leadStatus)&&c.outcome!=='Failed'&&!isFollowUpFuture(c)}function matchesStatus(c){if(statusFilter==='All leads')return true;if(statusFilter==='Pending')return isPendingNow(c);return c.leadStatus===statusFilter}const RETIRED_LEADS=new Set(['Viewing arranged','Negotiating','Appointed agent','Deal completed']);
const MESSAGE_FILTER='No answer - not messaged', MESSAGED_FILTER='No answer - messaged';
let messageFollowUpBusy=false;
function isMessageFilter(value){return value===MESSAGE_FILTER||value===MESSAGED_FILTER}
function isUnanswered(c){return Boolean(c&&callOutcome(c.outcome,c.followUp)==='No answer')}
function canToggleMessage(c){return isUnanswered(c)&&c.leadStatus!==LEGACY_CONTACT_BLOCK&&isQueueContact(c)}
function needsMessageFollowUp(c){return canToggleMessage(c)&&!c.messageFollowUp}
function isMessagedNoAnswer(c){return isUnanswered(c)&&Boolean(c.messageFollowUp)&&isQueueContact(c)}
function syncMessageFollowUp(c){
 const eligible=canToggleMessage(c),marked=Boolean(c?.messageFollowUp);
 const mapped=Number.isInteger(cols.leadStatus)&&cols.leadStatus>=0;
 for(const [id,value] of [['#notMessagedBtn',false],['#messagedBtn',true]]){
  const button=$(id),selected=eligible&&marked===value;
  button.setAttribute('aria-pressed',String(selected));
  button.classList.toggle('latestValue',selected);
  button.disabled=!eligible||!mapped||messageFollowUpBusy;
  button.title=!eligible?'Available for eligible No answer contacts':!mapped?'Reload the worksheet to locate Lead Status':'';
 }
}
async function setMessageFollowUp(next){
 const c=current(),source=workbookKey(),bookId=book?.id,column=cols.leadStatus;
 const blocked=()=>callSaveBusy||leadSaveBusy||remoteSyncActive||syncingLocal||autosyncRunning||contactHistoryClearBusy;
 if(!source||!canToggleMessage(c)||messageFollowUpBusy||typeof next!=='boolean'||Boolean(c.messageFollowUp)===next)return;
 if(blocked()){toast('A save or sync is running. Try again when it finishes.');return}
 if(!Number.isInteger(column)||column<0||!Number.isInteger(c.row)||c.row<=hr+1)return;
 messageFollowUpBusy=true;
 syncMessageFollowUp(c);
 try{
  // Leaving a filtered row may replace the remark editor. Preserve any draft first.
  if(isMessageFilter(outcomeFilter)&&!await saveRemarkForExit())throw Error('Could not save the current remark. Message status was not changed.');
  if(workbookKey()!==source||current()!==c||!canToggleMessage(c)||cols.leadStatus!==column||blocked())throw Error('Contact or sync state changed. Try again.');
  const data=[leadCellWrite(c,c.leadStatus,next)];
  const legacy=cols.messageFollowUp;
  if(c.legacyMessageFollowUp&&Number.isInteger(legacy)&&legacy>=0&&legacy!==column){
   data.push({range:`${sheet(tab.title)}!${a1(legacy)}${c.row}`,values:[['']]});
  }
  const opt={method:'POST',body:JSON.stringify({valueInputOption:'RAW',data})};
  await queueWrite('/values:batchUpdate',opt);
  c.messageFollowUp=next;
  c.legacyMessageFollowUp=false;
  if(reconnectRequired)void refreshReconnectCount();
  if(workbookKey()===source){
   let activityError=null;
   try{await log('Message status',next?'Messaged':'Not messaged',c.phones?.[c.selected]?.value||'','',c)}catch(error){activityError=error}
   if(workbookKey()!==source)return;
   try{await saveLocalSnapshot()}catch(error){console.warn('Queued message status, but snapshot save failed',error)}
   state(activityError?'Saved · log failed':'Local · pending sync');
   if(activityError)toast('Message status saved, but the activity log could not be updated: '+activityError.message);
   if(isMessageFilter(outcomeFilter)&&current()===c)filter(false);
   renderPerformance();
  }
 }catch(error){toast(error.message||'Could not save the message status.')}
 finally{messageFollowUpBusy=false;syncMessageFollowUp(current())}
}
function matchesOutcome(c){if(outcomeFilter===MESSAGE_FILTER)return needsMessageFollowUp(c);if(outcomeFilter===MESSAGED_FILTER)return isMessagedNoAnswer(c);return outcomeFilter==='All outcomes'||callOutcome(c.outcome,c.followUp)===outcomeFilter}
// Activity filters are session-only, scoped to the loaded worksheet.
let activityDateFilter=null, activityMatches=new Map();
const activityRanges={today:'Today',yesterday:'Yesterday',week:'Last 7 days',custom:'Custom range'};
function activityRangeBounds(preset,from,to,now=new Date()){
 const midnight=(d,offset=0)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+offset);
 const parse=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const d=new Date(value+'T00:00:00');const [y,m,day]=value.split('-').map(Number);return d.getFullYear()===y&&d.getMonth()+1===m&&d.getDate()===day?d:null;};
 if(preset==='custom'){const first=parse(from),last=parse(to);if(!first||!last||first>last)throw Error('Choose both dates. From must be on or before To.');return [+first,+midnight(last,1)];}
 return [+midnight(now,preset==='week'?-6:preset==='yesterday'?-1:0),+midnight(now,preset==='yesterday'?0:1)];
}
function latestActivityForContacts(calls,leads,type,start,end){
 const matches=new Map();
 function add(id,time,label){const at=Date.parse(time);if(id==null||id===''||!Number.isFinite(at)||at<start||at>=end)return;const key=String(id);if(!matches.has(key)||at>matches.get(key).at)matches.set(key,{label,at});}
 if(type!=='lead')for(const r of calls){if(String(r[4]??'').trim().toLowerCase()!=='call')continue;const outcome=String(r[6]??'').trim(),opened=outcome.toLowerCase()==='opened';if(!outcome||((type==='dialler')!==opened))continue;add(r[1],r[5],opened?'Dialler opened':'Call outcome recorded: '+outcome);}
 if(type==='lead')for(const r of leads){const entry={kind:'lead',previous:r[4],next:r[5],note:r[6]};if(r[5]&&showActivityEntry(entry))add(r[1],r[3],'Lead status: '+(r[4]?(r[4]+' \u2192 '):'')+r[5]);}
 return matches;
}
function rebuildActivityMatches(){const f=activityDateFilter;if(f&&f.source!==workbookKey())activityDateFilter=null;const a=activityDateFilter;activityMatches=a?latestActivityForContacts(localCallRows,localLeadRows,a.type,...activityRangeBounds(a.preset,a.from,a.to)):new Map();}
function matchesActivityDate(c){return !activityDateFilter||activityMatches.has(String(c.id));}
function showActivityDateControls(){const f=activityDateFilter;$('#activityDateOpen').textContent=f?'Activity date: '+activityRanges[f.preset]+' \u25be':'Activity date \u25be';
 const summary=$('#activityDateSummary');summary.hidden=!f;summary.textContent=f?'Activity date: '+activityRanges[f.preset]+' \u00b7 '+view.length+' matching contact'+(view.length===1?'':'s'):'';}
function showMatchedActivity(c){const el=$('#matchedActivity');const hit=c&&activityMatches.get(String(c.id));el.hidden=!hit;el.textContent=hit?'Latest match: '+hit.label+' \u00b7 '+new Date(hit.at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'';}
function bindActivityDateFilter(){
 const dlg=$('#activityDateDialog'),preset=$('#activityDatePreset'),type=$('#activityDateType'),from=$('#activityDateFrom'),to=$('#activityDateTo'),message=$('#activityDateMessage'),apply=$('#applyActivityDate');
 const change=()=>{$('#customActivityDates').hidden=preset.value!=='custom';message.textContent='';};preset.onchange=change;from.oninput=to.oninput=()=>{message.textContent='';};
 function open(){const f=activityDateFilter;preset.value=f?.preset||'today';type.value=f?.type||'outcome';from.value=f?.from||'';to.value=f?.to||'';$('#clearActivityDate').disabled=!f;change();openAppDialog(dlg);}
 $('#activityDateOpen').onclick=open;$('#emptyActivityDate').onclick=open;$('#activityDateSummary').onclick=open;
 $('#clearActivityDate').onclick=()=>{activityDateFilter=null;filter(false);dlg.close();$('#statusDialog').close();};
 apply.onclick=async()=>{const source=workbookKey(),draft={source,preset:preset.value,type:type.value,from:from.value,to:to.value};
  try{activityRangeBounds(draft.preset,draft.from,draft.to);}catch(error){message.textContent=error.message;return;}
  if(!contacts.length){message.textContent='Load a worksheet with contacts first.';return;}
  apply.disabled=true;
  try{
   if(!localHistoryReady){const snap=await idbGet('snapshots',source);
    if(!dlg.open||source!==workbookKey())return;
    if(!localHistoryReady&&snap&&(snap.historyReady||snap.callRows?.length||snap.leadRows?.length)){localCallRows=snap.callRows||[];localLeadRows=snap.leadRows||[];localHistoryReady=true;}
    if(!localHistoryReady)throw Error('Activity history is not available on this device. Load the worksheet online first.');
   }
   if(!dlg.open||source!==workbookKey())return;
   activityDateFilter=draft;filter(true);dlg.close();$('#statusDialog').close();$('#card').scrollTop=0;
  }catch(error){message.textContent=error.message;}finally{apply.disabled=false;}
 };
}

let filteredNavAnchor=null;
function filter(reset=false,refresh=null){rebuildActivityMatches();const prior=current(),q=$('#search').value.trim().toLowerCase();pinnedContact=null;filteredNavAnchor=null;sessionQueueFrozen=statusFilter!=='All leads'||outcomeFilter!=='All outcomes'||Boolean(q);view=contacts.filter(c=>isQueueContact(c)&&matchesStatus(c)&&matchesOutcome(c)&&matchesActivityDate(c)&&[c.name,...c.phones.map(p=>p.value),c.address,c.remark,c.leadStatus,callOutcome(c.outcome,c.followUp)].join(' ').toLowerCase().includes(q));if(reset)idx=0;else{const id=refresh?refresh.openId:prior?.id;const found=id==null?-1:view.findIndex(c=>String(c.id)===String(id));idx=found>=0?found:Math.max(0,Math.min(idx,view.length-1));
 if(refresh&&id!=null&&found<0){pinnedContact=contacts.find(c=>String(c.id)===String(id))||null;if(pinnedContact)filteredNavAnchor=refresh.priorIds;}}
 syncStatusControls();renderSearchResults(q);render()}function refreshFilteredViewWithoutNavigation(contact){if(activityDateFilter){filter(false);renderPerformance();return;}const q=$('#search').value.trim().toLowerCase();if(sessionQueueFrozen&&!isMessageFilter(outcomeFilter)){if(pinnedContact===contact){syncStatusControls();renderSearchResults(q);renderPerformance();render();return;}pinnedContact=null;filteredNavAnchor=null;const queuedIndex=view.indexOf(contact);if(queuedIndex>=0)idx=queuedIndex;syncStatusControls();renderSearchResults(q);renderPerformance();render();return}pinnedContact=null;filteredNavAnchor=null;view=contacts.filter(c=>isQueueContact(c)&&matchesStatus(c)&&matchesOutcome(c)&&matchesActivityDate(c)&&[c.name,...c.phones.map(p=>p.value),c.address,c.remark,c.leadStatus,callOutcome(c.outcome,c.followUp)].join(' ').toLowerCase().includes(q));const liveIndex=view.indexOf(contact);idx=liveIndex>=0?liveIndex:Math.min(idx,Math.max(0,view.length-1));syncStatusControls();renderSearchResults(q);renderPerformance();render()}function syncStatusControls(){showActivityDateControls();$('#statusFilter').value=statusFilter;$('#statusMainBtn').textContent='Leads: '+statusFilter+' ▾';$('#outcomeMainBtn').textContent='Calls: '+outcomeFilter+' ▾';$('#clearStatusFilter').disabled=statusFilter==='All leads'&&outcomeFilter==='All outcomes';document.querySelectorAll('#statusDialog [data-status-filter]').forEach(b=>{const selected=b.dataset.statusFilter===statusFilter;b.classList.toggle('selectedFilter',selected);b.setAttribute('aria-pressed',String(selected))});document.querySelectorAll('#outcomeDialog .statsFilterGrid [data-outcome-filter]').forEach(b=>{const selected=b.dataset.outcomeFilter===outcomeFilter;b.classList.toggle('selectedFilter',selected);b.setAttribute('aria-pressed',String(selected))})}function setStatusFilter(value){statusFilter=value||'All leads';filter(true);renderPerformance()}function setOutcomeFilter(value){outcomeFilter=value||'All outcomes';filter(true);renderPerformance()}function clearAllFilters(){statusFilter='All leads';outcomeFilter='All outcomes';filter(true);renderPerformance()}function renderSearchResults(q){const box=$('#searchResults');$('#searchCount').textContent=q?`${view.length} match${view.length===1?'':'es'}`:`${view.length} shown · ${statusFilter} · ${outcomeFilter}`;if(!q){box.innerHTML='';return}box.innerHTML='';view.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.className='searchResult';const num=document.createElement('span');num.className='searchResultIndex';num.textContent=String(i+1);const text=document.createElement('span'),name=document.createElement('strong'),phone=document.createElement('small');name.textContent=c.name;phone.textContent=c.phones.map(p=>p.value).join(' · ');text.append(name,phone);b.append(num,text);b.onclick=async()=>{if(!await saveRemark(true))return;pinnedContact=null;filteredNavAnchor=null;idx=i;if($('#searchDialog').open)$('#searchDialog').close();if($('#statusDialog').open)$('#statusDialog').close();resetCard();render();$('#card').scrollTop=0};box.append(b)})}function openGoTo(){if(!view.length)return;$('#goToInput').max=String(view.length);$('#goToInput').value=String(idx+1);$('#goToContext').textContent=`${view.length} ${statusFilter.toLowerCase()} contact${view.length===1?'':'s'}`;previewGoTo();openAppDialog($('#goToDialog'));setTimeout(()=>$('#goToInput').select(),0)}function previewGoTo(){const n=Math.max(1,Math.min(view.length,Number($('#goToInput').value)||1)),c=view[n-1];$('#goToPreview').textContent=c?`${n}. ${c.name}`:''}async function goToPosition(){if(!view.length)return;let n=Number($('#goToInput').value);if(!Number.isInteger(n)||n<1||n>view.length){toast(`Enter a number from 1 to ${view.length}`);return}if(!await saveRemark(true))return;pinnedContact=null;filteredNavAnchor=null;idx=n-1;$('#goToDialog').close();resetCard();render();$('#card').scrollTop=0}function fmt(v){if(!v)return'No attempts logged';let d=new Date(v);return isNaN(d)?String(v):d.toLocaleString()}function applyStatusStyle(c){const status=callOutcome(c.outcome,c.followUp);const panel=$('#latestStatusPanel'),styles={'Answered':['status-successful','☎ ANSWERED'],'Failed':['status-failed','✕ FAILED'],'No answer':['status-no-answer','○ NO ANSWER'],'Call later':['status-follow-up-scheduled','⏱ CALL LATER'],'Not contacted':['status-not-contacted','○ NOT CONTACTED']},entry=styles[status]||styles['Not contacted'];panel.classList.remove('status-interested','status-successful','status-failed','status-no-answer','status-follow-up-scheduled','status-follow-up-due','status-not-contacted');panel.classList.add(entry[0]);$('#latestOutcome').textContent=entry[1];const badge=$('#leadStatusBadge');badge.textContent=c.leadStatus===LEGACY_CONTACT_BLOCK?'Messaging blocked':leadStatusLabel(c.leadStatus);badge.className='leadStatusBadge lead-'+c.leadStatus.toLowerCase().replace(/[^a-z]+/g,'-');c.callOutcome=status}function render(){let c=current(),empty=!c;showMatchedActivity(c);$('#card').classList.toggle('hidden',empty);$('#empty').classList.toggle('hidden',!empty);progress();if(empty){const hasContacts=contacts.length>0,query=$('#search').value.trim(),filtered=statusFilter!=='All leads'||outcomeFilter!=='All outcomes'||Boolean(query)||Boolean(activityDateFilter);$('#emptyTitle').textContent=hasContacts?'No matching contacts':'No contacts found';$('#emptyMessage').textContent=hasContacts?(filtered?'The current filters or search exclude every contact. Clear the filters or choose a different view.':'No contacts are available in this worksheet.'):'No contacts are available in this worksheet.';$('#emptyClearFilters').classList.toggle('hidden',!hasContacts||!filtered);$('#emptySearch').classList.toggle('hidden',!hasContacts);$('#emptyLeadFilter').classList.toggle('hidden',!hasContacts);$('#emptyOutcomeFilter').classList.toggle('hidden',!hasContacts);return;}const visibleIndex=view.findIndex(x=>x.id===c.id);$('#counter').textContent=visibleIndex>=0?`${visibleIndex+1} of ${view.length}`:(outcomeFilter==='Not contacted'&&!matchesOutcome(c)?'No longer matches Not contacted':'Outside current results');$('#counter').title=visibleIndex<0?$('#counter').textContent:'';$('#positionBtn').disabled=view.length===0;$('#name').textContent=c.name;$('#extra').textContent=[c.address,...Object.entries(c.extra).map(([k,v])=>`${k}: ${v}`)].filter(Boolean).join(' · ');const duplicateCount=c.duplicateGroup?.length||0;$('#duplicateBadge').classList.toggle('hidden',duplicateCount<2);$('#duplicateBadge').textContent=duplicateCount>1?duplicateCount+' matching records':'';$('#phoneSelect').hidden=c.phones.length<2;$('#phonePickerLabel').hidden=c.phones.length<2;$('#phoneSelect').innerHTML='';c.phones.forEach((p,i)=>$('#phoneSelect').add(new Option(`${p.label}: ${p.value}`,i)));$('#phoneSelect').value=c.selected;fillPhone();showWhatsAppUsername(c,true);$('#phoneEditor').classList.add('hidden');$('#remark').value=c.remark;$('#remarkState').textContent='';applyStatusStyle(c);syncCallOutcomeButtons(c);syncLeadStatusButtons(c);syncMessageFollowUp(c);compactCard(c);$('#latestTime').textContent=fmt(c.last);$('#followUpTime').textContent=c.followUp&&new Date(c.followUp).getTime()>Date.now()?'Follow up: '+fmt(c.followUp):'';$('#attemptBadge').textContent=c.attempts+' attempt'+(c.attempts===1?'':'s');scheduleLocalSnapshot();if(historyId!==c.id){historyRequestId++;historyId=c.id;history=[];if(historyOpen){$('#toggleHistory').textContent='▾ Hide activity log';loadHistory(c).catch(error=>{state('History load failed');toast(error.message)})}else{$('#contactHistory').classList.add('hidden');$('#toggleHistory').textContent='▸ Show activity log'}}}function cleanPhoneInput(value){return String(value||'').trim().replace(/[\s().-]/g,'')}
function validatePhone(value){const raw=String(value||'').trim(),clean=cleanPhoneInput(raw);if(!raw)return{valid:false,possible:false,code:'empty',message:'Enter a phone number',normalised:''};if(/[A-Za-z]/.test(raw))return{valid:false,possible:false,code:'letters',message:'Invalid format: letters are not supported',normalised:''};if(/[*#]/.test(raw))return{valid:false,possible:false,code:'service',message:'Service and short-code numbers are not supported',normalised:''};if((clean.match(/\+/g)||[]).length>1||clean.includes('+',1))return{valid:false,possible:false,code:'plus',message:'Invalid international prefix',normalised:''};if(!/^\+?\d+$/.test(clean))return{valid:false,possible:false,code:'format',message:'Invalid number format',normalised:''};let e164=clean;if(e164.startsWith('00'))e164='+'+e164.slice(2);else if(e164.startsWith('0'))e164='+'+(pref().country||'60')+e164.slice(1);else if(!e164.startsWith('+')){if(e164.startsWith(pref().country||'60'))e164='+'+e164;else return{valid:false,possible:e164.length>=8&&e164.length<=15,code:'country',message:'Add a country code or use a local number beginning with 0',normalised:''}}const digits=e164.slice(1);if(digits.length<8)return{valid:false,possible:false,code:'short',message:'Invalid number: too short',normalised:e164};if(digits.length>15)return{valid:false,possible:false,code:'long',message:'Invalid number: too long',normalised:e164};if(digits.startsWith('60')){const national=digits.slice(2);if(/^1(?:1\d{8}|[02-9]\d{7})$/.test(national))return{valid:true,possible:true,code:'my-mobile',message:'Valid Malaysian mobile number',normalised:e164,type:'mobile'};if(/^3\d{8}$/.test(national)||/^[4-7,9]\d{7}$/.test(national)||/^8[2-9]\d{6}$/.test(national))return{valid:true,possible:true,code:'my-fixed',message:'Valid Malaysian fixed-line number',normalised:e164,type:'fixed-line'};if(/^1\d+$/.test(national))return{valid:false,possible:national.length>=9&&national.length<=10,code:'prefix',message:'Possible length, but Malaysian mobile prefix or length is invalid',normalised:e164};return{valid:false,possible:national.length>=8&&national.length<=10,code:'prefix',message:'Possible length, but Malaysian area code or prefix is invalid',normalised:e164}}return{valid:true,possible:true,code:'international',message:'Plausible international number; country-specific prefix not verified',normalised:e164,type:'international'} }
function phoneAutoCorrection(value){const original=String(value||'').trim(),country=String(pref().country||'60').replace(/\D/g,''),digits=original.replace(/\D/g,'');if(!digits)return null;const candidates=[];if(original.startsWith('+'))candidates.push('+'+digits);if(digits.startsWith('00'))candidates.push('+'+digits.slice(2));if(digits.startsWith('0'))candidates.push('+'+country+digits.slice(1));if(digits.startsWith(country))candidates.push('+'+digits);if(country==='60'&&/^1(?:1\d{8}|[02-9]\d{7})$/.test(digits))candidates.push('+60'+digits);if(country==='60'&&(/^3\d{8}$/.test(digits)||/^[4-7,9]\d{7}$/.test(digits)||/^8[2-9]\d{6}$/.test(digits)))candidates.push('+60'+digits);for(const candidate of [...new Set(candidates)]){const result=validatePhone(candidate);if(result.valid&&result.normalised!==original)return{value:result.normalised,result}}return null}function updatePhoneCorrection(value,result){const suggestion=result.valid?null:phoneAutoCorrection(value),button=$('#autoCorrectPhone');button.classList.toggle('hidden',!suggestion);button.dataset.corrected=suggestion?.value||'';button.title=suggestion?'Use '+suggestion.value:'';return suggestion}function batchCells(c){const visible=new Map(c.phones.map(p=>[p.col,p]));return [...(c.allPhoneCells||[]).filter(p=>!visible.has(p.col)),...visible.values()]}
function scanBatchPhoneCorrections(){const safe=[],manual=[],missing=contacts.filter(c=>!c.phones.length);for(const c of contacts)for(const phone of batchCells(c)){const original=String(phone.value||'').trim();if(!original)continue;const current=validatePhone(original);if(current.valid)continue;const correction=phoneAutoCorrection(original);if(correction&&correction.result.valid&&correction.value!==original)safe.push({contact:c,phone,original,corrected:correction.value});else manual.push({contact:c,phone,original,reason:current.message})}return{safe,manual,missing}}function drawBatchPhoneScan(){const scan=scanBatchPhoneCorrections();batchPhoneCandidates=scan.safe;const list=$('#batchPhoneList'),manual=$('#batchManualList');list.innerHTML='';manual.innerHTML='';$('#batchPhoneSummary').textContent=(scan.safe.length?scan.safe.length+' identifiable correction'+(scan.safe.length===1?'':'s')+' ready for review.':'No safely identifiable corrections found.')+' Missing numbers: '+scan.missing.length+'.';scan.safe.forEach((item,i)=>{const label=document.createElement('label');label.className='batchPhoneRow';const check=document.createElement('input');check.type='checkbox';check.checked=true;check.dataset.index=String(i);const text=document.createElement('span'),name=document.createElement('strong'),change=document.createElement('small');name.textContent=item.contact.name+' · row '+item.contact.row+' · '+item.phone.label;change.textContent=item.original+' → '+item.corrected;text.append(name,change);label.append(check,text);list.append(label)});scan.manual.forEach(item=>{const row=document.createElement('div');row.className='batchPhoneRow manual';const text=document.createElement('span'),name=document.createElement('strong'),change=document.createElement('small');name.textContent=item.contact.name+' · row '+item.contact.row+' · '+item.phone.label;change.textContent=item.original+' · '+item.reason;text.append(name,change);row.append(text);manual.append(row)});$('#batchManualSummary').textContent='Needs manual review · '+scan.manual.length;$('#applyBatchPhone').disabled=!scan.safe.length;$('#applyBatchPhone').textContent=scan.safe.length?'Apply '+scan.safe.length+' identifiable correction'+(scan.safe.length===1?'':'s'):'Nothing to apply'}async function applyBatchPhoneCorrections(){const selected=[...document.querySelectorAll('#batchPhoneList input:checked')].map(x=>batchPhoneCandidates[Number(x.dataset.index)]).filter(Boolean);if(!selected.length)return toast('Select at least one identifiable correction');if(!confirm('Update '+selected.length+' phone number'+(selected.length===1?'':'s')+' in the worksheet?'))return;$('#applyBatchPhone').disabled=true;state('Correcting phone numbers');try{await batch(selected.map(item=>({range:`${sheet(tab.title)}!${a1(item.phone.col)}${item.contact.row}`,values:[[item.corrected]]})),'RAW');for(const item of selected){item.phone.value=item.corrected;const original=item.contact.allPhoneCells?.find(p=>p.col===item.phone.col);if(original)original.value=item.corrected;}buildDuplicateGroups();filter(false);$('#batchPhoneDialog').close();toast(selected.length+' phone number'+(selected.length===1?'':'s')+' corrected in the worksheet')}catch(e){state('Batch correction failed');toast(e.message);drawBatchPhoneScan()}}function showPhoneValidation(result){const box=$('#validation');box.className='phoneValidation '+(result.valid?'valid':result.possible?'warning':result.code==='empty'?'empty':'invalid');box.textContent=(result.valid?'✓ ':result.possible?'⚠ ':'✕ ')+result.message;return result}
function setCommunicationEnabled(result){const allowed=result.valid;for(const el of [$('#callBtn'),$('#smsBtn')]){el.classList.toggle('disabledAction',!allowed);el.setAttribute('aria-disabled',String(!allowed));if(!allowed)el.removeAttribute('href')}$('#waBtn').disabled=!allowed}
function firstPhoneColumn(){return cols.phoneColumns?.[0]??headers.findIndex(h=>A.phone.includes(norm(h)))}function fillPhone(){const c=current(),selected=+$('#phoneSelect').value||0,p=c?.phones?.[selected];$('#callBtn').removeAttribute('href');$('#smsBtn').removeAttribute('href');$('#waBtn').disabled=true;if(!p){if(c)c.selected=0;$('#phoneLabel').textContent='Phone';$('#phoneFallbackBadge').hidden=true;$('#phoneDisplay').textContent='No phone number';$('#phoneEdit').value='';$('#phoneSelect').innerHTML='';const result=showPhoneValidation(validatePhone(''));updatePhoneCorrection('',result);setCommunicationEnabled(result);$('#mapBtn').classList.toggle('hidden',!c?.address);$('#mapBtn').href=c?.address?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.address):'#';return}c.selected=selected;const phoneKind=p.col===cols.primaryPhoneColumn?'Primary':selected===0&&!c.phones.some(x=>x.col===cols.primaryPhoneColumn)?'Fallback':'Alternate';$('#phoneLabel').textContent=phoneKind==='Fallback'?p.label:p.label+' \u00b7 '+phoneKind;$('#phoneFallbackBadge').hidden=phoneKind!=='Fallback';$('#phoneDisplay').textContent=p.value;$('#phoneEdit').value=p.value;const result=showPhoneValidation(validatePhone(p.value));updatePhoneCorrection(p.value,result);setCommunicationEnabled(result);if(result.valid){$('#callBtn').href='tel:'+result.normalised;$('#smsBtn').href='sms:'+result.normalised}$('#mapBtn').classList.toggle('hidden',!c.address);$('#mapBtn').href=c.address?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(c.address):'#'}
const MSG_KEY='contactCallerSharedTemplatesV1';
const msgSlots=['en1','en2','en3','zh1','zh2','zh3'];
let msgSession=null;
const MSG_DEFAULTS=Object.freeze({
  "en1": "Hi {{name}}, I’m Jacey Goh, Debbie’s assistant. We help property owners in Penang rent out or sell their properties. Do you have a property you’re looking to rent out or sell? I’d be happy to help.",
  "en2": "Hi {{name}}, Jacey Goh here, Debbie’s assistant. I wanted to introduce myself. Debbie and I help owners with rentals and sales in Penang. If you have a property you’d like to rent out or sell, feel free to reply with the area it’s in and we can go from there.",
  "en3": "Hi {{name}}, I’m Jacey Goh, Debbie’s assistant. Are you thinking about renting out or selling a property in Penang? If so, Debbie and I would be happy to talk through your options, even if you’re still deciding.",
  "zh1": "您好，{{name}}，我是 Jacey Goh，Debbie 的助理。我们协助槟城业主出租或出售房产。请问您目前有想出租或出售的房产吗？我很乐意帮忙。",
  "zh2": "您好，{{name}}，我是 Jacey Goh，Debbie 的助理，想先跟您打个招呼。我和 Debbie 都有协助槟城业主处理房产出租和出售。如果您有房产想出租或出售，可以先告诉我房产在哪一区，我们再聊聊。",
  "zh3": "您好，{{name}}，我是 Jacey Goh，Debbie 的助理。请问您近期有考虑出租或出售槟城的房产吗？如果您还在考虑，也欢迎跟我们聊聊，看看有哪些选择。"
});
function readSharedTemplates(){
 let saved={};try{saved=JSON.parse(localStorage.getItem(MSG_KEY)||'{}')||{}}catch{}
 return Object.fromEntries(msgSlots.map(k=>{
  const text=typeof saved[k]==='string'?saved[k]:'';
  return [k,saved.starterDefaultsHandled===true||text.trim()?text:MSG_DEFAULTS[k]];
 }));
}
function legacyMessageTemplates(){
 const seen=new Set();return [['WhatsApp',localStorage.getItem('template')],['SMS',localStorage.getItem('smsTemplate')]].filter(([,text])=>{const key=text?.trim();if(!key||seen.has(key))return false;seen.add(key);return true});
}
function initSharedTemplates(){
 const saved=readSharedTemplates();for(const k of msgSlots)$('#msgTpl'+k).value=saved[k];
 const legacy=legacyMessageTemplates();$('#msgLegacy').hidden=!legacy.length;
 const list=$('#msgLegacyList');list.replaceChildren();
 for(const [channel,text] of legacy){
  const label=document.createElement('label'), field=document.createElement('textarea'), button=document.createElement('button');
  label.textContent='Previous '+channel+' template';field.readOnly=true;field.rows=3;field.value=text;label.append(field);
  button.type='button';button.className='secondary';button.textContent='Copy '+channel+' wording to selected slot';
  button.onclick=()=>{const slot=$('#msgImportSlot').value, field=$('#msgTpl'+slot);if(field.value.trim()&&field.value!==MSG_DEFAULTS[slot]){toast('Choose an empty or unchanged starter slot first');return}field.value=text;field.focus();toast('Copied to the editor. Save preferences to keep it.')};list.append(label,button);
 }
}
function saveSharedTemplates(){localStorage.setItem(MSG_KEY,JSON.stringify({starterDefaultsHandled:true,...Object.fromEntries(msgSlots.map(k=>[k,$('#msgTpl'+k).value]))}))}
function sharedDrafts(templates,language,contact){
 const unique=new Set();const result=[];
 for(let i=1;i<=3;i++){const text=applyMessageTemplate(templates[language+i],contact),key=text.trim();if(key&&!unique.has(key)){unique.add(key);result.push(text)}}return result;
}
function shuffleDrafts(items,random=Math.random){
 const bag=items.slice();for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}return bag;
}
function nextSharedDraft(state,random=Math.random){
 if(state.items.length<2)return state.active;
 if(!state.bag.length){state.bag=shuffleDrafts(state.items,random);if(state.bag[0]===state.active)[state.bag[0],state.bag[1]]=[state.bag[1],state.bag[0]]}
 state.active=state.bag.shift();return state.active;
}
function startDraftCycle(items){const active=items[0]||'';return {items,active,bag:shuffleDrafts(items.slice(1))}}
function messageLanguage(value){return value==='zh'?'zh':'en'}
function snapshotMessage(){const m=msgSession;m.undo.push({language:m.language,cycle:{...m.cycle,bag:m.cycle.bag.slice()},text:$('#sharedMessage').value});if(m.undo.length>30)m.undo.shift()}
function updateMessageUI(){
 const m=msgSession;if(!m)return;for(const [id,value] of [['#msgLanguage',m.language],['#msgChannel',m.channel]])for(const input of $(id).querySelectorAll('input'))input.checked=input.value===value;
 $('#msgAnother').hidden=m.cycle.items.length<2;$('#msgUndo').disabled=!m.undo.length;
 const contact=current(), matched=contact===m.contact&&contact?.phones?.[contact.selected]?.value===m.raw&&contact.leadStatus!==LEGACY_CONTACT_BLOCK;
 $('#msgOpen').disabled=!matched||!m.channel||!$('#sharedMessage').value.trim();
 $('#msgHint').textContent=m.channel===null&&matched?'Direct WhatsApp app selection is available on Android. Use Copy draft, or select SMS.':!matched?'Contact changed or messaging is blocked. Reopen the composer.':!m.cycle.items.length?'No saved template in this language. Type a draft or add one in Settings.':'';
}
function openSharedComposer(channel){
 const c=current(),p=c?.phones?.[c.selected],r=validatePhone(p?.value);
 if(!c||!p||!r.valid){showPhoneValidation(r);toast('Correct the phone number before messaging');return}
 if(c.leadStatus===LEGACY_CONTACT_BLOCK){toast('Messaging is blocked for this contact');return}
 const language=messageLanguage(localStorage.getItem('contactCallerMessageLanguage'));
 msgSession={contact:c,raw:p.value,language,channel,templates:readSharedTemplates(),undo:[]};
 msgSession.cycle=startDraftCycle(sharedDrafts(msgSession.templates,language,c));
 $('#msgRecipient').textContent=c.name+' · '+p.value;$('#sharedMessage').value=msgSession.cycle.active;
 
 updateMessageUI();openAppDialog($('#sharedComposer'));
}
function savedWhatsAppApp(){try{const v=localStorage.getItem('contactCallerLastWhatsAppApp');if(v==='wa-personal'||v==='wa-business')return v}catch{}return 'wa-business'}
function rememberWhatsAppApp(v){if(v==='wa-personal'||v==='wa-business')try{localStorage.setItem('contactCallerLastWhatsAppApp',v)}catch{}}
function sharedMessageUri(channel,number,text,ua){
 const encoded=encodeURIComponent(text);
 if(channel==='sms')return 'sms:'+number+(/iPhone|iPad|iPod/i.test(ua)?'&':'?')+'body='+encoded;
 const digits=number.replace(/\D/g,'');
 if(channel!=='wa-personal'&&channel!=='wa-business')throw Error('Select a message channel');
 if(!/Android/i.test(ua))throw Error('Direct WhatsApp app selection is available on Android only');
 const pkg=channel==='wa-business'?'com.whatsapp.w4b':'com.whatsapp';
 return 'intent://send?phone='+digits+'&text='+encoded+'#Intent;scheme=whatsapp;package='+pkg+';end';
}
function openSharedMessage(){
 const m=msgSession,c=current(),p=c?.phones?.[c.selected];
 if(!m||c!==m.contact||p?.value!==m.raw||c.leadStatus===LEGACY_CONTACT_BLOCK){updateMessageUI();return}
 const text=$('#sharedMessage').value,r=validatePhone(p.value);if(!r.valid||!text.trim())return;
 if(!m.channel||(m.channel!=='sms'&&!/Android/i.test(navigator.userAgent)))return;
 let uri;try{uri=sharedMessageUri(m.channel,r.normalised,text,navigator.userAgent)}catch{toast('The draft contains an unsupported character');return}
 const channel=m.channel==='sms'?'SMS':'WhatsApp';
 // Record the same channel event as before. The PWA cannot confirm sending or delivery.
 log(channel,'Opened',p.value,'',c).catch(error=>console.warn(channel+' log failed',error));
 rememberWhatsAppApp(m.channel);window.location.assign(uri);
}
function bindSharedMessaging(){
 if(!/Android/i.test(navigator.userAgent)){for(const option of $('#msgChannel').querySelectorAll('input'))if(option.value==='wa-personal'||option.value==='wa-business'){option.disabled=true;option.closest('label').hidden=true}}
 const bind=(id,fn)=>{$(id).onclick=fn};
 bind('#smsBtn',e=>{e.preventDefault();e.stopPropagation();openSharedComposer('sms')});
 bind('#waBtn',e=>{e.preventDefault();e.stopPropagation();openSharedComposer(/Android/i.test(navigator.userAgent)?savedWhatsAppApp():null)});
 bind('#msgAnother',()=>{if(msgSession.cycle.items.length<2)return;snapshotMessage();$('#sharedMessage').value=nextSharedDraft(msgSession.cycle);updateMessageUI()});
 bind('#msgUndo',()=>{const prev=msgSession.undo.pop();if(!prev)return;msgSession.language=prev.language;msgSession.cycle=prev.cycle;$('#sharedMessage').value=prev.text;localStorage.setItem('contactCallerMessageLanguage',prev.language);updateMessageUI()});
 $('#msgLanguage').onchange=e=>{const language=messageLanguage(e.target.value);if(language===msgSession.language)return;snapshotMessage();msgSession.language=language;localStorage.setItem('contactCallerMessageLanguage',language);msgSession.cycle=startDraftCycle(sharedDrafts(msgSession.templates,language,msgSession.contact));$('#sharedMessage').value=msgSession.cycle.active;updateMessageUI()};
 $('#msgChannel').onchange=e=>{msgSession.channel=e.target.value;updateMessageUI()};
 $('#sharedMessage').oninput=updateMessageUI;
 bind('#msgOpen',openSharedMessage);
 bind('#msgCopy',async()=>{try{await navigator.clipboard.writeText($('#sharedMessage').value);toast('Draft copied')}catch{$('#sharedMessage').focus();$('#sharedMessage').select();toast('Draft selected. Use Copy on your device.')}});
 $('#sharedComposer').addEventListener('close',()=>{msgSession=null});
}

function applyMessageTemplate(template,c){const p=pref();return String(template||'').replaceAll('{{name}}',c?.name||'').replaceAll('{{phone}}',c?.phones?.[c.selected]?.value||'').replaceAll('{{agent_name}}',p.agentName).replaceAll('{{business_name}}',p.businessName).replaceAll('{{area}}',p.area).replaceAll('{{agent_phone}}',p.agentPhone)}function validateMessageSettings(){const p=pref(),phone=validatePhone(p.agentPhone);if(!p.agentName)return{valid:false,message:'Add your agent name in Settings.'};if(!p.agentPhone)return{valid:false,message:'Add a callback phone number in Settings.'};if(!phone.valid)return{valid:false,message:'The callback phone number in Settings is invalid.'};return{valid:true,message:'Ready'}}function normalise(v){const result=validatePhone(v);return result.valid?result.normalised:''}
async function saveRemark(silent=false){const c=current();if(!c)return true;const value=$('#remark').value.trim();c.remark=value;if(value===c.savedRemark){if(!silent)$('#remarkState').textContent='No changes';return true}state('Saving remark');$('#remarkState').textContent='Saving…';try{await batch([{range:`${sheet(tab.title)}!${a1(cols.remark)}${c.row}`,values:[[value]]},{range:`${sheet(tab.title)}!${a1(cols.updated)}${c.row}`,values:[[new Date().toISOString()]]}]);c.savedRemark=value;state('Local · pending sync');$('#remarkState').textContent='Saved locally';$('#remarkState').className='remarkSaved';setTimeout(()=>{if($('#remarkState').textContent==='Saved locally')$('#remarkState').textContent=''},1800);return true}catch(e){state('Save failed');$('#remarkState').textContent='Remark not saved';$('#remarkState').className='remarkError';if(!silent)toast(e.message);return false}}function localDateTimeValue(d){const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,16)}function pct(n,d){return d?Math.round(n/d*1000)/10+'%':'0%'}function renderPerformance(){const counts={'New':0,'Interested':0,'Not interested':0,'Appointed agent':0,'Viewing arranged':0,'Negotiating':0,'Deal completed':0},outcomes={'Not contacted':0,'Answered':0,'No answer':0,'Failed':0,'Call later':0};let attempted=0,attempts=0,pending=0,needsMessage=0,messagedNoAnswer=0;for(const c of contacts){counts[c.leadStatus]=(counts[c.leadStatus]||0)+1;const result=callOutcome(c.outcome,c.followUp);outcomes[result]=(outcomes[result]||0)+1;if(c.attempts>0)attempted++;attempts+=Number(c.attempts)||0;if(isPendingNow(c))pending++;if(needsMessageFollowUp(c))needsMessage++;if(isMessagedNoAnswer(c))messagedNoAnswer++}const map={perfTotal:contacts.length,perfPending:pending,perfNew:counts.New,perfInterested:counts.Interested,perfNotInterested:counts['Not interested'],perfAttempted:attempted,perfAttempts:attempts,perfOutcomeTotal:contacts.length,perfNotContacted:outcomes['Not contacted'],perfAnswered:outcomes.Answered,perfNoAnswer:outcomes['No answer'],perfNeedsMessage:needsMessage,perfMessagedNoAnswer:messagedNoAnswer,perfFailed:outcomes.Failed,perfCallLater:outcomes['Call later']};for(const [id,value] of Object.entries(map)){const el=$('#'+id);if(el)el.textContent=String(value)}$('#perfContactRate').textContent=pct(attempted,contacts.length);$('#perfInterestRate').textContent=pct(counts.Interested,attempted)}
function progress(){let done=contacts.filter(c=>c.leadStatus==='Deal completed').length,attempted=contacts.filter(c=>c.attempts).length,p=contacts.length?Math.round(done/contacts.length*100):0;$('#progressText').textContent=`${done} / ${contacts.length} completed`;$('#progressPct').textContent=p+'%';$('#progressBar').style.width=p+'%';$('#attemptedStat').textContent=attempted+' attempted';$('#remainingStat').textContent=(contacts.length-done)+' active or closed';renderPerformance()}async function ensureHiddenLogSheet(title, header) {
  const meta = await api('?fields=sheets(properties(sheetId,title,hidden))');
  const tabs = (meta.sheets ?? []).map(s => s.properties);
  const current = tabs.find(p => p.title === title);
  if (!current) {
    await api(':batchUpdate', {method:'POST', body:JSON.stringify({requests:[{addSheet:{properties:{title,hidden:true}}}]})});
    await api('/values/'+encodeURIComponent(sheet(title)+'!A1:H1')+'?valueInputOption=RAW', {method:'PUT',body:JSON.stringify({values:[header]})});
  } else if (!current.hidden && tabs.some(p => !p.hidden && !INTERNAL_LOG_TABS.has(p.title))) {
    await api(':batchUpdate', {method:'POST', body:JSON.stringify({requests:[{updateSheetProperties:{properties:{sheetId:current.sheetId,hidden:true},fields:'hidden'}}]})});
  }
}
async function ensureLog(){return ensureHiddenLogSheet('PWA_Call_Log',['Log ID','Contact ID','Customer Name','Phone Number','Channel','Attempted At','Outcome','Remark'])}
async function log(channel,outcome,phone,remark='',contactOverride=null){const c=contactOverride||current(),item={id:crypto.randomUUID(),contactId:c.id,name:c.name,phone,channel,time:new Date().toISOString(),outcome,remark};const chosen=c.phones?.[c.selected];if(phone&&chosen?.value===phone&&chosen.label)item.remark=[remark,'Number: '+chosen.label].filter(Boolean).join('\n');await api('/values/'+encodeURIComponent("'PWA_Call_Log'!A:H")+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',body:JSON.stringify({values:[[item.id,item.contactId,item.name,item.phone,item.channel,item.time,item.outcome,item.remark]]})});localCallRows.push([item.id,item.contactId,item.name,item.phone,item.channel,item.time,item.outcome,item.remark]);activity.push(item);drawActivity();await saveLocalSnapshot();if(historyId===c.id){history.unshift({...item,kind:'call'});if(historyOpen)drawHistory()}}function setCallOutcomeButtonsEnabled(enabled){document.querySelectorAll('[data-outcome]').forEach(b=>b.disabled=!enabled)}function syncCallOutcomeButtons(c){const latest=callOutcome(c.outcome,c.followUp);document.querySelectorAll('[data-outcome]').forEach(b=>{const selected=callOutcome(b.dataset.outcome,c.followUp)===latest;b.classList.toggle('latestValue',selected);b.setAttribute('aria-pressed',String(selected))});const later=$('#laterBtn'),laterSelected=latest==='Call later'&&Boolean(c.followUp);later.classList.toggle('latestValue',laterSelected);later.setAttribute('aria-pressed',String(laterSelected))}async function outcome(value){if(callSaveBusy||leadSaveBusy||messageFollowUpBusy)return;const c=current();if(!c)return;if(value==='Call later'){const followTime=new Date(c.followUp||'').getTime();if(!c.followUp||Number.isNaN(followTime)||followTime<=Date.now()){toast('Choose a future follow-up date and time');return}}callSaveBusy=true;setCallOutcomeButtonsEnabled(false);const previous={remark:c.remark,outcome:c.outcome,last:c.last,followUp:c.followUp,callOutcome:c.callOutcome,leadStatus:c.leadStatus,attempts:c.attempts},now=new Date().toISOString();c.remark=$('#remark').value.trim();c.outcome=value;c.last=now;if(value!=='Call later')c.followUp='';c.callOutcome=callOutcome(value,c.followUp);const resetLead=callOutcome(previous.outcome,previous.followUp)==='Answered'&&c.callOutcome!=='Answered'&&previous.leadStatus!==LEGACY_CONTACT_BLOCK&&previous.leadStatus!=='New';if(resetLead)c.leadStatus='New';c.attempts++;state('Saving');try{await batch([{range:`${sheet(tab.title)}!${a1(cols.remark)}${c.row}`,values:[[c.remark]]},{range:`${sheet(tab.title)}!${a1(cols.last)}${c.row}`,values:[[now]]},{range:`${sheet(tab.title)}!${a1(cols.outcome)}${c.row}`,values:[[value]]},{range:`${sheet(tab.title)}!${a1(cols.attempt)}${c.row}`,values:[[c.attempts]]},{range:`${sheet(tab.title)}!${a1(cols.updated)}${c.row}`,values:[[now]]},{range:`${sheet(tab.title)}!${a1(cols.follow)}${c.row}`,values:[[c.followUp||'']]},{range:`${sheet(tab.title)}!${a1(cols.callOutcome)}${c.row}`,values:[[c.callOutcome]]},...(resetLead?[leadCellWrite(c)]:[])]);state('Logging');let leadLogError=null;if(resetLead){try{await appendLeadStatusLog(c,previous.leadStatus||'',c.leadStatus,'Call outcome changed from Answered to '+c.callOutcome)}catch(error){leadLogError=error}}try{await log('Call',value,c.phones[c.selected]?.value||'',c.remark,c);if(leadLogError)throw leadLogError;state('Local · pending sync')}catch(logError){state('Saved · log failed');toast('Call outcome saved, but the activity log could not be updated: '+logError.message)}refreshFilteredViewWithoutNavigation(c)}catch(e){Object.assign(c,previous);state('Save failed');toast(e.message);render()}finally{callSaveBusy=false;setCallOutcomeButtonsEnabled(true)}}async function ensureLeadStatusLog(){return ensureHiddenLogSheet('PWA_Lead_Status_Log',['Log ID','Contact ID','Customer Name','Changed At','Previous Lead Status','New Lead Status','Note','Changed By'])}
async function appendLeadStatusLog(c,previous,next,note=''){const row=[crypto.randomUUID(),c.id,c.name,new Date().toISOString(),previous,next,note,pref().agentName||''];await api('/values/'+encodeURIComponent("'PWA_Lead_Status_Log'!A:H")+':append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS',{method:'POST',body:JSON.stringify({values:[row]})});localLeadRows.push(row);await saveLocalSnapshot()}async function saveLeadStatus(value){if(leadSaveBusy||callSaveBusy||messageFollowUpBusy)return;const c=current(),previous=c?.leadStatus,now=new Date().toISOString();if(!c||!value||value===previous||previous===LEGACY_CONTACT_BLOCK||!['Interested','Not interested'].includes(value))return;if(callOutcome(c.outcome,c.followUp)!=='Answered'){toast('Record Answered before setting lead status');return}leadSaveBusy=true;state('Saving lead status');setLeadStatusButtonsEnabled(false);try{await batch([leadCellWrite(c,value),{range:`${sheet(tab.title)}!${a1(cols.updated)}${c.row}`,values:[[now]]}]);c.leadStatus=value;state('Logging lead status');try{await appendLeadStatusLog(c,previous,value,'');state('Local · pending sync')}catch(logError){state('Saved · log failed');toast('Lead status saved, but the activity log could not be updated: '+logError.message)}render();refreshFilteredViewWithoutNavigation(c);if(historyOpen)await loadHistory(c)}catch(e){c.leadStatus=previous;state('Save failed');toast(e.message);render()}finally{leadSaveBusy=false;setLeadStatusButtonsEnabled(callOutcome(c.outcome,c.followUp)==='Answered')}}function setLeadStatusButtonsEnabled(enabled){document.querySelectorAll('[data-lead-status]').forEach(b=>{b.disabled=!enabled;b.setAttribute('aria-disabled',String(!enabled))});const help=$('#leadStatusButtonHelp');if(help)help.textContent=enabled?'Select a lead status. Each press is logged.':'Record Answered to enable lead-status buttons.'}function syncLeadStatusButtons(c){const enabled=callOutcome(c.outcome,c.followUp)==='Answered'&&c.leadStatus!==LEGACY_CONTACT_BLOCK;setLeadStatusButtonsEnabled(enabled);document.querySelectorAll('[data-lead-status]').forEach(b=>{const selected=b.dataset.leadStatus===c.leadStatus;b.classList.toggle('latestValue',selected);b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))})}function clearNode(node){while(node.firstChild)node.removeChild(node.firstChild)}function addTextElement(parent,tag,text,className=''){const el=document.createElement(tag);if(className)el.className=className;el.textContent=String(text??'');parent.appendChild(el);return el}function drawActivity(){const box=$('#activity');clearNode(box);const items=activity.slice(-5).reverse();if(!items.length){addTextElement(box,'small','No activity this session.');return}for(const x of items){const row=document.createElement('div');row.className='activityItem';addTextElement(row,'b',`${x.channel} · ${x.outcome}`);row.appendChild(document.createElement('br'));addTextElement(row,'small',`${fmt(x.time)} · ${x.name}`);box.appendChild(row)}}async function loadHistory(contactOverride=null){const c=contactOverride||current(),box=$('#contactHistory');if(!c)return;const requestId=++historyRequestId;box.classList.remove('hidden');clearNode(box);addTextElement(box,'p','Loading…');if(!localHistoryReady){try{await primeHistoryCache()}catch(e){const snap=await idbGet('snapshots',workbookKey());if(snap){localCallRows=snap.callRows||[];localLeadRows=snap.leadRows||[];localHistoryReady=true}else throw e}}if(requestId!==historyRequestId||current()?.id!==c.id)return;history=[...localCallRows.filter(r=>r[1]===c.id).map(r=>({kind:'call',time:r[5],channel:r[4],outcome:r[6],phone:r[3],remark:r[7]})),...localLeadRows.filter(r=>r[1]===c.id).map(r=>({kind:'lead',time:r[3],previous:r[4],next:r[5],note:r[6],by:r[7]}))].sort((a,b)=>new Date(b.time)-new Date(a.time));historyId=c.id;drawHistory()}let contactHistoryClearBusy=false;
function contactLogDeletionRequests(sheets, rowsByTitle, contactId, mainSheetId){
 const requests=[];
 for(const title of INTERNAL_LOG_TABS){
  const matches=(sheets||[]).filter(s=>s.properties?.title===title);
  if(!matches.length)continue;
  const sheetId=matches[0].properties.sheetId;
  if(matches.length!==1||!Number.isInteger(sheetId)||sheetId===mainSheetId)throw Error('Could not verify the log worksheet');
  const rows=rowsByTitle.get(title);
  if(!Array.isArray(rows))throw Error('Could not read the log worksheet');
  for(let i=rows.length-1;i>=0;){
   if(rows[i]?.[1]!==contactId){i--;continue}
   const endIndex=i+2;
   while(i>=0&&rows[i]?.[1]===contactId)i--;
   requests.push({deleteDimension:{range:{sheetId,dimension:'ROWS',startIndex:i+2,endIndex}}});
  }
 }
 return requests;
}
async function clearCurrentContactHistory(button){
 const c=current(), source=book?.id, sheetId=tab?.id, authToken=token;
 if(contactHistoryClearBusy||!c?.id||historyId!==c.id)return;
 if(!navigator.onLine||!source||!authToken){toast('Connect to Google online before clearing this log.');return}
 if(syncingLocal||autosyncRunning||remoteSyncActive||callSaveBusy||leadSaveBusy){toast('Finish the current save or sync before clearing this log.');return}
 if(contacts.filter(x=>x.id===c.id).length!==1){toast('This Contact ID is not unique. No history was cleared.');return}
 if(!confirm('Permanently clear the call and lead-status history for '+c.name+'? Current statuses, remarks and other contact data will stay unchanged.'))return;
 contactHistoryClearBusy=true;button.disabled=true;
 const check=async()=>{
  if((await idbAll('queue')).some(x=>x.bookId===source))throw Error('Sync pending changes before clearing this log.');
  if(book?.id!==source||tab?.id!==sheetId||current()?.id!==c.id||token!==authToken||!navigator.onLine||syncingLocal||autosyncRunning||remoteSyncActive||callSaveBusy||leadSaveBusy)throw Error('Contact, workbook or connection changed. Reopen the contact and try again.');
 };
 const request=async(path,options={})=>{
  const response=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(source)+path,{...options,headers:{Authorization:'Bearer '+authToken,'Content-Type':'application/json'}});
  const data=await response.json();if(!response.ok)throw Error(data.error?.message||'Google API '+response.status);return data;
 };
 let sent=false,deleted=false;
 try{
  await check();
  const meta=await request('?fields=sheets(properties(sheetId,title))'), rows=new Map();
  if(!Array.isArray(meta.sheets))throw Error('Could not verify the log worksheets.');
  for(const title of INTERNAL_LOG_TABS){
   if(!meta.sheets.some(s=>s.properties?.title===title))continue;
   const result=await request('/values/'+encodeURIComponent(sheet(title)+'!A2:B')+'?valueRenderOption=UNFORMATTED_VALUE');
   rows.set(title,result.values||[]);
  }
  const requests=contactLogDeletionRequests(meta.sheets,rows,c.id,sheetId);
  await check();
  if(requests.length){sent=true;await request(':batchUpdate',{method:'POST',body:JSON.stringify({requests})});deleted=true}
  if(book?.id===source){
   localCallRows=localCallRows.filter(r=>r[1]!==c.id);localLeadRows=localLeadRows.filter(r=>r[1]!==c.id);
   activity=activity.filter(x=>x.contactId!==c.id);drawActivity();
   if(current()?.id===c.id&&historyOpen){historyRequestId++;history=[];drawHistory()}
   await saveLocalSnapshot();
  }
  toast(deleted?'Contact activity cleared.':'No saved activity to clear.');
 }catch(error){toast(deleted?'History cleared in Google Sheets; local refresh failed.':sent?'Could not confirm the clear in Google Sheets: '+error.message:error.message)}
 finally{contactHistoryClearBusy=false;button.disabled=false}
}

function showActivityEntry(x){return !(x.kind==='lead'&&((x.previous==='New'&&x.next==='Not interested'&&x.note==='Default for Answered')||(x.next==='New'&&String(x.note??'').startsWith('Call outcome changed from Answered to '))))}
function drawHistory(){const box=$('#contactHistory');clearNode(box);const visible=history.filter(showActivityEntry);if(!visible.length){addTextElement(box,'p','No activity logged.');if(!history.length)return}for(const x of visible){const row=document.createElement('div');row.className='historyEntry '+(x.kind==='lead'?'leadHistoryEntry':'callHistoryEntry');if(x.kind==='lead'){addTextElement(row,'b',`Lead status · ${x.previous} → ${x.next}`);row.appendChild(document.createElement('br'));addTextElement(row,'small',`${fmt(x.time)}${x.by?' · '+x.by:''}`);if(x.note)addTextElement(row,'div',x.note)}else{addTextElement(row,'b',`${x.channel} · ${x.outcome}`);row.appendChild(document.createElement('br'));addTextElement(row,'small',`${fmt(x.time)} · ${x.phone}`);if(x.remark)addTextElement(row,'div',x.remark)}box.appendChild(row)}const clear=document.createElement('button');clear.type='button';clear.className='secondary clearContactHistory';clear.textContent='Clear this contact’s activity log';clear.disabled=contactHistoryClearBusy;clear.onclick=()=>clearCurrentContactHistory(clear);box.appendChild(clear)}function resetCard(){const c=$('#card');c.style.transition='none';c.style.transform='none';c.style.opacity='1'}let navigationBusy=false;function targetAfterFilterRefresh(shown,d,eligible){
 const id=String(shown.id), rank=new Map(view.map((c,i)=>[String(c.id),i]));
 const old=filteredNavAnchor||[], at=old.indexOf(id);
 if(at>=0)for(let i=at+d;i>=0&&i<old.length;i+=d){const index=rank.get(old[i]);if(index!==undefined&&eligible(view[index]))return index;}
 if(d===1)return view.findIndex(eligible);
 for(let i=view.length-1;i>=0;i--)if(eligible(view[i]))return i;
 return -1;
}
function showQueuePosition(index){pinnedContact=null;filteredNavAnchor=null;idx=Math.max(0,index);historyRequestId++;resetCard();render();$('#card').scrollTop=0;return true;}
function move(d){const shown=current();if(!shown)return false;
 if(!view.length)return pinnedContact?showQueuePosition(0):false;
 const sourceIndex=view.findIndex(c=>String(c.id)===String(shown.id));
 if(sourceIndex<0)return showQueuePosition(targetAfterFilterRefresh(shown,d,()=>true));
 const targetIndex=(sourceIndex+d+view.length)%view.length;
 return targetIndex===sourceIndex?false:showQueuePosition(targetIndex);
}
async function clearHistoryForContacts(contactIds){const meta=await api('?fields=sheets.properties');for(const logSheet of ['PWA_Call_Log','PWA_Lead_Status_Log']){const prop=meta.sheets?.find(x=>x.properties?.title===logSheet)?.properties;if(!prop)continue;let rows=[];try{rows=await vals(`'${logSheet}'!A2:B`)}catch(e){continue}const indexes=[];rows.forEach((r,i)=>{if(contactIds.has(r[1]))indexes.push(i+1)});if(!indexes.length)continue;const requests=indexes.sort((a,b)=>b-a).map(rowIndex=>({deleteDimension:{range:{sheetId:prop.sheetId,dimension:'ROWS',startIndex:rowIndex,endIndex:rowIndex+1}}}));for(let i=0;i<requests.length;i+=400)await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests:requests.slice(i,i+400)})})}}async function resetAllStatuses(){if($('#resetConfirmInput').value.trim()!=='RESET')return;$('#confirmResetBtn').disabled=true;state('Resetting worksheet');try{const now=new Date().toISOString(),data=[];for(const c of contacts){data.push({range:`${sheet(tab.title)}!${a1(cols.remark)}${c.row}`,values:[['']]},{range:`${sheet(tab.title)}!${a1(cols.last)}${c.row}`,values:[['']]},{range:`${sheet(tab.title)}!${a1(cols.outcome)}${c.row}`,values:[['']]},{range:`${sheet(tab.title)}!${a1(cols.attempt)}${c.row}`,values:[[0]]},{range:`${sheet(tab.title)}!${a1(cols.updated)}${c.row}`,values:[[now]]},{range:`${sheet(tab.title)}!${a1(cols.follow)}${c.row}`,values:[['']]},{range:`${sheet(tab.title)}!${a1(cols.callOutcome)}${c.row}`,values:[['Not contacted']]},leadCellWrite(c,'New',false));c.remark='';c.savedRemark='';c.last='';c.outcome='Not contacted';c.attempts=0;c.followUp='';c.callOutcome='Not contacted';c.leadStatus='New';c.messageFollowUp=false;c.legacyMessageFollowUp=false;if(Number.isInteger(cols.messageFollowUp)&&cols.messageFollowUp>=0)data.push({range:`${sheet(tab.title)}!${a1(cols.messageFollowUp)}${c.row}`,values:[['']]})}await batch(data);await clearHistoryForContacts(new Set(contacts.map(c=>c.id)));activity=[];history=[];localCallRows=[];localLeadRows=[];localHistoryReady=true;historyId=null;historyOpen=false;pinnedContact=null;historyRequestId++;$('#contactHistory').classList.add('hidden');$('#contactHistory').innerHTML='';$('#toggleHistory').textContent='▸ Show activity log';drawActivity();$('#resetStatusesDialog').close();$('#menuDialog').close();statusFilter='Pending';filter(true);state('Synced');toast(`${contacts.length} contacts and their history reset`)}catch(e){state('Reset failed');toast(e.message)}finally{$('#confirmResetBtn').disabled=$('#resetConfirmInput').value.trim()!=='RESET'}}function disconnect(){if(token)google.accounts.oauth2.revoke(token,()=>{});token='';contacts=[];pinnedContact=null;historyRequestId++;localStorage.removeItem('selection');$('#appPanel').classList.add('hidden');$('#connectPanel').classList.remove('hidden');$('#menuDialog').close();state('Not connected')}
bindCriticalAuthHandlers();$('#chooseSheetBtn').onclick=picker;$('#loadTabBtn').onclick=load;$('#clearAllStatusesBtn').onclick=()=>{$('#menuDialog').close();$('#resetConfirmInput').value='';$('#confirmResetBtn').disabled=true;openAppDialog($('#resetStatusesDialog'))};$('#resetConfirmInput').oninput=()=>$('#confirmResetBtn').disabled=$('#resetConfirmInput').value.trim()!=='RESET';$('#confirmResetBtn').onclick=resetAllStatuses;$('#autosyncInterval').value=String(autosyncMinutes());$('#autosyncInterval').onchange=()=>{const minutes=Number($('#autosyncInterval').value);localStorage.autosyncInterval=String(minutes);scheduleAutosync();updateLocalSyncStatus(`Autosave every ${minutes} minute${minutes===1?'':'s'}`);toast(`Autosave interval set to ${minutes} minute${minutes===1?'':'s'}`)};function updateBannerSync(){const b=$('#bannerSyncBtn');if(!b)return;const reconnect=!token&&Boolean(workbookKey());b.textContent=reconnect?'Reconnect & sync':'\u21bb Sync';b.setAttribute('aria-label',reconnect?'Reconnect and sync':'Sync now');b.disabled=authInFlight||manualSyncBusy||!book?.id||!tab}
function reconnectAndSync(){const source=workbookKey();if(!source||authInFlight)return;if(!navigator.onLine){toast('Offline. Changes remain on this device.');return}auth(()=>{if(workbookKey()===source)void syncNow()})}
function syncFromButton(){if(!token&&workbookKey())return reconnectAndSync();return syncNow()}

function setManualSyncControls(){updateBannerSync();$('#syncNowBtn').disabled=manualSyncBusy}
async function syncNow(){if(manualSyncBusy||syncingLocal||autosyncRunning||remoteSyncActive)return;if(!book?.id||!tab||!token){toast('Connect to Google and load a worksheet before syncing.');return}manualSyncBusy=true;setManualSyncControls();remoteSyncActive=true;state('Syncing local changes');try{const problem=await syncPendingChanges();if(reconnectRequired)throw Error('Reconnect Google to sync pending changes.');const remaining=await pendingForWorkbook();if(remaining.length)throw Error(`${remaining.length} changes still pending. ${problem||remaining.find(x=>x.lastError)?.lastError||'Check your connection and Google access.'}`);if(!token)throw Error('Reconnect Google before syncing.');localHistoryReady=false;await primeHistoryCache(true);await saveLocalSnapshot();state('Synced');toast('Local workbook synchronised')}catch(e){state('Sync failed · changes remain local');toast(e.message)}finally{remoteSyncActive=false;manualSyncBusy=false;setManualSyncControls()}}
$('#syncNowBtn').onclick=syncFromButton;$('#bannerSyncBtn').onclick=syncFromButton;$('#discardLocalBtn').onclick=async()=>{localHistoryReady=false;await syncPendingChanges();$('#menuDialog').close();await load()};$('#menuBtn').onclick=()=>openAppDialog($('#menuDialog'));$('#batchPhoneToolsBtn').onclick=()=>{if($('#menuDialog').open)$('#menuDialog').close();drawBatchPhoneScan();openAppDialog($('#batchPhoneDialog'))};$('#applyBatchPhone').onclick=applyBatchPhoneCorrections;$('#batchPhoneList').addEventListener('change',()=>{const count=document.querySelectorAll('#batchPhoneList input:checked').length;$('#applyBatchPhone').disabled=!count;$('#applyBatchPhone').textContent=count?'Apply '+count+' identifiable correction'+(count===1?'':'s'):'Nothing selected'});$('#duplicateBadge').onclick=()=>showDuplicateGroup(current());$('#keepDuplicatesSeparate').onclick=()=>{if(!activeDuplicateSignature)return;const set=duplicateSeparateSet();set.add(activeDuplicateSignature);localStorage.setItem(duplicateDecisionKey(),JSON.stringify([...set]));buildDuplicateGroups();$('#duplicateDialog').close();filter(false);toast('Duplicate records will be kept separate')};$('#changeWorksheetBtn').onclick=async()=>{await saveRemark(true);$('#menuDialog').close();if(!book){toast('Choose a Google Sheet first');return}try{await listTabs();if(tab){for(const option of $('#sheetTab').options){if(option.dataset.title===tab.title){option.selected=true;break}}}$('#tabPanel').classList.remove('hidden');$('#appPanel').classList.add('hidden')}catch(e){toast(e.message)}};$('#changeSheetBtn').onclick=()=>{ $('#menuDialog').close();picker()};$('#reconnectBtn').onclick=()=>workbookKey()?reconnectAndSync():auth(()=>book&&listTabs());$('#refreshAppBtn').onclick=()=>location.reload();$('#clearCacheBtn').onclick=async()=>{state('Clearing cache');try{if('serviceWorker'in navigator){const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(r=>r.unregister()))}if('caches'in window){const names=await caches.keys();await Promise.all(names.filter(n=>n.startsWith('contact-caller-v')).map(n=>caches.delete(n)))}sessionStorage.clear();location.replace(location.pathname+'?fresh='+Date.now())}catch(e){toast('Could not clear cache: '+e.message)}};$('#disconnectBtn').onclick=disconnect;$('#savePrefs').onclick=()=>{localStorage.country=$('#country').value.replace(/\D/g,'')||'60';saveSharedTemplates();localStorage.agentName=$('#agentName').value.trim();localStorage.businessName=$('#businessName').value.trim();localStorage.serviceArea=$('#serviceArea').value.trim();localStorage.agentPhone=$('#agentPhone').value.trim();const settings=validateMessageSettings();toast(settings.valid?'Preferences saved':'Saved · '+settings.message)};$('#positionBtn').onclick=openGoTo;$('#goToInput').oninput=previewGoTo;$('#goFirstBtn').onclick=()=>{$('#goToInput').value='1';previewGoTo()};$('#goLastBtn').onclick=()=>{$('#goToInput').value=String(view.length);previewGoTo()};$('#goToBtn').onclick=goToPosition;$('#goToForm').addEventListener('submit',e=>{e.preventDefault();goToPosition()});$('#statusMainBtn').onclick=()=>{openAppDialog($('#statusDialog'));syncStatusControls()};$('#statusFilter').onchange=()=>setStatusFilter($('#statusFilter').value);$('#clearStatusFilter').onclick=()=>setStatusFilter('All leads');$('#searchMainBtn').onclick=()=>{openAppDialog($('#searchDialog'));setTimeout(()=>$('#search').focus(),0)};$('#emptyClearFilters').onclick=()=>{activityDateFilter=null;$('#search').value='';clearAllFilters()};$('#emptySearch').onclick=()=>{openAppDialog($('#searchDialog'));setTimeout(()=>$('#search').focus(),0)};$('#emptyLeadFilter').onclick=()=>{openAppDialog($('#statusDialog'));syncStatusControls()};$('#emptyOutcomeFilter').onclick=()=>{openAppDialog($('#outcomeDialog'));syncStatusControls()};$('#outcomeMainBtn').onclick=()=>openAppDialog($('#outcomeDialog'));syncStatusControls();document.querySelectorAll('[data-outcome-filter]').forEach(b=>b.onclick=()=>{setOutcomeFilter(b.dataset.outcomeFilter)});document.querySelectorAll('[data-status-filter]').forEach(b=>b.onclick=()=>{setStatusFilter(b.dataset.statusFilter)});$('#search').oninput=()=>filter(true);$('#clearSearchBtn').onclick=()=>{$('#search').value='';filter(true)};$('#prev').onclick=async e=>{e.preventDefault();e.stopPropagation();if(navigationBusy)return;navigationBusy=true;$('#prev').disabled=true;$('#next').disabled=true;try{const source=current();if(await saveRemark(true)){const moved=move(-1);if(moved&&current()===source)throw Error('Navigation did not change contact')}}finally{navigationBusy=false;$('#prev').disabled=false;$('#next').disabled=false}};$('#next').onclick=async e=>{e.preventDefault();e.stopPropagation();if(navigationBusy)return;navigationBusy=true;$('#prev').disabled=true;$('#next').disabled=true;try{const source=current();if(await saveRemark(true)){const moved=move(1);if(moved&&current()===source)throw Error('Navigation did not change contact')}}finally{navigationBusy=false;$('#prev').disabled=false;$('#next').disabled=false}};$('#nextPending').onclick=async()=>{if(navigationBusy)return;navigationBusy=true;try{
 if(!await saveRemark(true))return;
 if(pinnedContact&&!view.length){showQueuePosition(0);return;}
 const eligible=c=>isPendingNow(c)&&matchesOutcome(c);
 let n=pinnedContact?targetAfterFilterRefresh(pinnedContact,1,eligible):view.findIndex((c,i)=>i>idx&&eligible(c));
 if(n<0&&!pinnedContact)n=view.findIndex(eligible);
 if(n>=0)showQueuePosition(n);else toast('No contacts are pending now');
 }finally{navigationBusy=false}};$('#editNumberBtn').onclick=()=>$('#phoneEditor').classList.remove('hidden');$('#cancelPhone').onclick=()=>$('#phoneEditor').classList.add('hidden');$('#phoneSelect').onchange=()=>{fillPhone();showWhatsAppUsername(current())};$('#phoneEdit').addEventListener('input',()=>{const result=showPhoneValidation(validatePhone($('#phoneEdit').value));setCommunicationEnabled(result)});$('#phoneEdit').addEventListener('input',()=>{const value=$('#phoneEdit').value,result=showPhoneValidation(validatePhone(value));updatePhoneCorrection(value,result)});$('#autoCorrectPhone').onclick=()=>{const corrected=$('#autoCorrectPhone').dataset.corrected;if(!corrected)return;$('#phoneEdit').value=corrected;const result=showPhoneValidation(validatePhone(corrected));updatePhoneCorrection(corrected,result);toast('Phone number corrected. Press Save number to confirm.')};$('#savePhone').onclick=async()=>{const c=current(),v=$('#phoneEdit').value.trim(),result=showPhoneValidation(validatePhone(v));if(!c)return;if(!v)return toast('Enter a phone number');if(!result.valid&&!confirm(result.message+'\n\nSave this number anyway?'))return;let p=c.phones[c.selected];if(!p){const col=firstPhoneColumn();if(col<0)return toast('No phone column is available in this worksheet');p={label:headers[col]||'Phone',col,value:''};c.phones.push(p);c.selected=0}await batch([{range:`${sheet(tab.title)}!${a1(p.col)}${c.row}`,values:[[v]]}],'RAW');p.value=v;buildDuplicateGroups();filter(false);toast(result.valid?'Valid number saved':'Number saved with validity warning')};$('#saveRemarkBtn').onclick=()=>saveRemark();$('#remark').addEventListener('blur',()=>saveRemark(true));$('#laterBtn').onclick=()=>{const c=current();const initial=c.followUp&&new Date(c.followUp).getTime()>Date.now()?new Date(c.followUp):new Date(Date.now()+3600000);$('#followUpInput').value=localDateTimeValue(initial);openAppDialog($('#laterDialog'))};document.querySelectorAll('[data-minutes]').forEach(b=>b.onclick=()=>{$('#followUpInput').value=localDateTimeValue(new Date(Date.now()+Number(b.dataset.minutes)*60000))});$('#saveLaterBtn').onclick=async()=>{const c=current(),raw=$('#followUpInput').value;if(!raw)return toast('Choose a follow-up date and time');const d=new Date(raw);if(Number.isNaN(d.getTime())||d.getTime()<=Date.now())return toast('Choose a future follow-up time');c.followUp=d.toISOString();$('#laterDialog').close();await outcome('Call later')};document.querySelectorAll('[data-lead-status]').forEach(b=>b.onclick=()=>saveLeadStatus(b.dataset.leadStatus));document.querySelectorAll('[data-outcome]').forEach(b=>b.onclick=()=>outcome(b.dataset.outcome));$('#callBtn').onclick=e=>{let c=current(),p=c?.phones?.[c?.selected||0],r=validatePhone(p?.value||'');if(!r.valid){e.preventDefault();showPhoneValidation(r);toast('Correct the phone number before calling');return}log('Call','Opened',c.phones[c.selected].value)};bindSharedMessaging();$('#toggleHistory').onclick=async()=>{historyOpen=!historyOpen;$('#toggleHistory').textContent=historyOpen?'▾ Hide activity log':'▸ Show activity log';if(historyOpen)await loadHistory();else $('#contactHistory').classList.add('hidden')};window.addEventListener('orientationchange',resetCard);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resetCard();else saveRemark(true)});const browserHistory=window.history;
const backSession=crypto.randomUUID();
let backLayerSeq=0,backState=null,backFrames=[],backCleanup=false,backDeferred=[],allowSystemExit=false,exitBusy=false,exitForceMode=null,exitHasPriorPage=false;
function writeBackState(depth,layers,replace=false){
 const next={session:backSession,depth,layers};
 try{browserHistory[replace?'replaceState':'pushState']({...browserHistory.state,contactCallerBack:next},'');backState=next;return true}catch(error){console.warn('Back history unavailable',error);return false}
}
function armBackGuard(){
 if(allowSystemExit)return false;
 if(backState?.depth>=1)return true;
 if(!backState){exitHasPriorPage=browserHistory.length>1;if(!writeBackState(0,[],true))return false}
 return writeBackState(1,[]);
}
function armOnTap(event){
 if(!event.isTrusted||allowSystemExit)return;
 if(armBackGuard())document.removeEventListener('click',armOnTap,true);
}
function openAppDialog(dialog){
 if(!dialog||dialog.open)return;
 if(backCleanup){if(!backDeferred.includes(dialog))backDeferred.push(dialog);return}
 dialog.showModal();
 const frame={dialog,key:++backLayerSeq};
 const active=backFrames.filter(x=>x.dialog.open&&x.dialog!==dialog);
 backFrames=[...active,frame];
 if(!armBackGuard())return;
 const swap=backState.layers.length>active.length;
 const layers=[...backState.layers.slice(0,swap?-1:backState.layers.length),frame.key];
 writeBackState(swap?backState.depth:backState.depth+1,layers,swap);
}
function cleanClosedDialogHistory(){
 backFrames=backFrames.filter(x=>x.dialog.open);
 if(allowSystemExit||backCleanup||!backState?.layers.length)return;
 const live=new Set(backFrames.map(x=>x.key));
 let last=backState.layers.length;
 while(last&&!live.has(backState.layers[last-1]))last--;
 if(last===backState.layers.length)return;
 backCleanup=true;
 browserHistory.go(last-backState.layers.length);
}
function closeInlineBackLayer(){
 if(historyOpen){historyOpen=false;$('#contactHistory').classList.add('hidden');$('#toggleHistory').textContent='Show activity log';return true}
 if(!$('#phoneEditor').classList.contains('hidden')){$('#phoneEditor').classList.add('hidden');return true}
 return false;
}
function onAppBack(event){
 if(allowSystemExit)return;
 const next=event.state?.contactCallerBack;
 if(next?.session!==backSession)return;
 const previous=backState;backState=next;
 const wasCleanup=backCleanup;backCleanup=false;
 if(wasCleanup){
  const deferred=backDeferred;backDeferred=[];for(const dialog of deferred)openAppDialog(dialog);
  cleanClosedDialogHistory();return;
 }
 if(!previous||next.depth>=previous.depth)return;
 const keep=new Set(next.layers);
 const removed=backFrames.filter(x=>!keep.has(x.key));
 backFrames=backFrames.filter(x=>keep.has(x.key));
 const exitFrame=removed.find(x=>x.dialog.open&&((exitBusy&&x.dialog.id==='exitDialog')||(worksheetSwitchBusy&&x.dialog.id==='worksheetConfirm')));
 if(exitFrame){
  const layers=[...next.layers,exitFrame.key];backFrames.push(exitFrame);writeBackState(next.depth+1,layers);return;
 }
 for(const frame of removed.reverse())if(frame.dialog.open)frame.dialog.close('cancel');
 if(previous.layers.length){if(next.depth===0)armBackGuard();else cleanClosedDialogHistory();return}
 if(next.depth===0){armBackGuard();if(!closeInlineBackLayer())showExitDialog()}
}
function setExitBusy(busy){
 exitBusy=busy;for(const id of ['#exitBtn','#exitSyncBtn','#stayBtn','#exitAnywayBtn'])$(id).disabled=busy;
 $('#exitCloseBtn').disabled=busy;
}
let exitPromptSequence=0,exitPromptChecking=false;
function exitWorksheetLoaded(){return Boolean(workbookKey()&&!$('#appPanel').classList.contains('hidden'))}
function setExitPromptOptions(hasChanges,message){
 $('#exitSyncBtn').classList.toggle('hidden',!hasChanges);
 $('#exitBtn').textContent=hasChanges?'Exit without syncing':'Exit';
 $('#exitMessage').textContent=message;
}
async function showExitDialog(){
 const d=$('#exitDialog');if(d.open)return;
 const sequence=++exitPromptSequence,loaded=exitWorksheetLoaded(),source=workbookKey();
 exitPromptChecking=loaded;
 exitForceMode=null;setExitBusy(false);$('#exitAnywayBtn').classList.add('hidden');
 setExitPromptOptions(false,loaded?'Checking for pending changes...':'');
 $('#exitBtn').disabled=loaded;
 openAppDialog(d);
 if(!loaded)return;
 const isCurrent=()=>sequence===exitPromptSequence&&(d.open||backDeferred.includes(d));
 try{
  const c=current(),draft=Boolean(c&&$('#remark').value.trim()!==String(c.savedRemark??''));
  const pending=draft?[]:await pendingForWorkbook();
  if(!isCurrent())return;
  if(workbookKey()!==source||!exitWorksheetLoaded()){setExitPromptOptions(false,'');return}
  const hasChanges=draft||pending.length>0;
  setExitPromptOptions(hasChanges,hasChanges?'Sync pending changes to Google Sheets, or keep them on this device and exit.':'');
 }catch(error){
  if(isCurrent())setExitPromptOptions(false,'Could not check for pending changes. Exiting will not clear local data.');
 }finally{
  if(sequence===exitPromptSequence){exitPromptChecking=false;$('#exitBtn').disabled=false}
 }
}
function stayInApp(){if(exitBusy)return;const d=$('#exitDialog');if(d.open)d.close('cancel')}
async function saveRemarkForExit(){
 const c=current();if(!c)return true;
 const value=$('#remark').value.trim();if(value===c.savedRemark)return true;
 if(!book?.id||!tab?.title||![cols.remark,cols.updated].every(i=>Number.isInteger(i)&&i>=0)||!Number.isInteger(c.row))return false;
 // Keep the exit save local, even without a Google token. Use the existing queue schema.
 const oldRemark=c.remark,oldSaved=c.savedRemark;
 const data=[{range:`${sheet(tab.title)}!${a1(cols.remark)}${c.row}`,values:[[value]]},{range:`${sheet(tab.title)}!${a1(cols.updated)}${c.row}`,values:[[new Date().toISOString()]]}];
 try{c.remark=value;c.savedRemark=value;await queueWrite('/values:batchUpdate',{method:'POST',body:JSON.stringify({valueInputOption:'USER_ENTERED',data})});return true}
 catch(error){c.remark=oldRemark;c.savedRemark=oldSaved;console.warn('Exit remark save failed',error);return false}
}
function finishAppExit(){
 allowSystemExit=true;
 const depth=backState?.depth||0;
 if($('#exitDialog').open)$('#exitDialog').close('cancel');
 if(exitHasPriorPage)browserHistory.go(-(depth+1));
 else{if(depth)browserHistory.go(-depth);toast('Ready to exit. Use Android Back again or Home to leave.')}
}
async function confirmAppExit(mode){
 if(exitBusy||exitPromptChecking||(mode==='sync'&&(!exitWorksheetLoaded()||$('#exitSyncBtn').classList.contains('hidden'))))return;
 setExitBusy(true);exitForceMode=null;$('#exitAnywayBtn').classList.add('hidden');
 const msg=$('#exitMessage'),source=book?.id;
 try{
  if(mode==='force'||(mode==='local'&&!exitWorksheetLoaded())){finishAppExit();return}
  if(syncingLocal||autosyncRunning||remoteSyncActive||callSaveBusy||leadSaveBusy||contactHistoryClearBusy||messageFollowUpBusy)throw Error('A save or sync is running. Stay in the app and try again when it finishes.');
  msg.textContent='Saving the current remark locally...';
  if(!await saveRemarkForExit()){
   if(mode==='local'){exitForceMode='force';$('#exitAnywayBtn').classList.remove('hidden')}
   throw Error('The current remark could not be saved. Stay and retry, or choose Exit anyway if you do not need this remark.');
  }
  if(mode==='sync'){
   if(!navigator.onLine)throw Error('You are offline. Changes remain queued on this device.');
   if(source&&!token)throw Error('Reconnect to Google before syncing. Changes remain queued on this device.');
   if(book?.id!==source||syncingLocal||autosyncRunning||remoteSyncActive)throw Error('The workbook changed or another sync started. Try again.');
   msg.textContent='Syncing pending changes to Google Sheets...';
   await syncPendingChanges();
   if(book?.id!==source)throw Error('The workbook changed during sync. The app will stay open.');
   const left=await pendingForWorkbook();
   if(left.length||syncingLocal||autosyncRunning||remoteSyncActive)throw Error(left.length?`${left.length} change${left.length===1?' is':'s are'} still pending. The app will stay open.`:'Sync is still active. The app will stay open.');
  }
  finishAppExit();
 }catch(error){msg.textContent=error.message||'Could not complete exit. The app will stay open.'}
 finally{setExitBusy(false)}
}
const worksheetActivityBlocked=()=>usernameSaving||manualSyncBusy||syncingLocal||autosyncRunning||remoteSyncActive||messageFollowUpBusy||callSaveBusy||leadSaveBusy||contactHistoryClearBusy||navigationBusy||exitBusy;
function worksheetSwitchControls(busy){
 for(const id of ['#worksheetConfirmBtn','#worksheetConfirmCancel','#worksheetConfirmClose'])$(id).disabled=busy;
 $('#worksheetConfirmBtn').textContent=busy?'Syncing...':'Sync & switch';
}
async function openWorksheetPicker(){
 if(!book?.id||!tab||worksheetSwitchBusy||$('#worksheetPicker').open)return;
 const dialog=$('#worksheetPicker'), list=$('#worksheetChoices'), msg=$('#worksheetPickerMessage'), source=workbookKey();
 list.replaceChildren();msg.textContent='Loading worksheets...';openAppDialog(dialog);
 try{
  if(!token)throw Error('Reconnect to Google from Menu to switch worksheets.');
  const result=await api('?fields=sheets(properties(sheetId,title,hidden))');
  if(workbookKey()!==source||(!dialog.open&&!backDeferred.includes(dialog)))return;
  const choices=(result.sheets||[]).map(x=>x.properties).filter(p=>p&&!p.hidden&&!INTERNAL_LOG_TABS.has(p.title)&&p.title!==CHANGE_LOG&&p.title!==SETTINGS_TAB&&Number(p.sheetId)!==Number(tab.id));
  msg.textContent=choices.length?'Current worksheet: '+tab.title:'No other visible worksheets in this spreadsheet.';
  for(const p of choices){
   const choice=document.createElement('button');choice.type='button';choice.className='secondary worksheetChoice';choice.textContent=p.title;
   choice.addEventListener('click',()=>{if(worksheetSwitchBusy||workbookKey()!==source)return;const dest={id:Number(p.sheetId),title:p.title};
    $('#worksheetConfirmMessage').textContent=`Save and sync pending changes before switching from ${tab.title} to ${dest.title}?`;
    $('#worksheetConfirmBtn').onclick=()=>syncAndSwitchWorksheet(dest,source);openAppDialog($('#worksheetConfirm'));
   });list.appendChild(choice);
  }
 }catch(error){if((dialog.open||backDeferred.includes(dialog))&&workbookKey()===source)msg.textContent=error.message||'Could not load worksheets.'}
}
function captureWorksheetState(){return {tab,headers,hr,cols,contacts,view,idx,pinnedContact,filteredNavAnchor,sessionQueueFrozen,historyOpen,history,historyId,localHistoryReady,localCallRows,localLeadRows,duplicateGroups,activeDuplicateSignature}}
function restoreWorksheetState(previous){
 ({tab,headers,hr,cols,contacts,view,idx,pinnedContact,filteredNavAnchor,sessionQueueFrozen,historyOpen,history,historyId,localHistoryReady,localCallRows,localLeadRows,duplicateGroups,activeDuplicateSignature}=previous);
 historyRequestId++;saveSelection();syncStatusControls();renderSearchResults($('#search').value.trim().toLowerCase());renderPerformance();render();if(historyOpen&&current())loadHistory(current()).catch(()=>{});
}
async function syncAndSwitchWorksheet(dest,source){
 if(worksheetSwitchBusy)return;
 const msg=$('#worksheetConfirmMessage');
 if(worksheetActivityBlocked()){msg.textContent='Another save or sync is running. Try again when it finishes.';return}
 if(workbookKey()!==source||dest.id===Number(tab?.id))return;
 worksheetSwitchBusy=true;worksheetSwitchControls(true);let previous=null;
 try{
  if(!navigator.onLine||!token)throw Error('Connect to Google before switching worksheets.');
  msg.textContent='Saving the current remark...';
  if(!await saveRemarkForExit())throw Error('The current remark could not be saved.');
  if(workbookKey()!==source||worksheetActivityBlocked())throw Error('The worksheet or sync state changed. Try again.');
  previous=captureWorksheetState();
  clearTimeout(snapshotTimer);historyRequestId++;
  remoteSyncActive=true;msg.textContent='Syncing pending changes...';
  await syncPendingChanges();
  const left=await pendingForWorkbook();
  if(left.length)throw Error(left.find(x=>x.lastError)?.lastError||`${left.length} change${left.length===1?' is':'s are'} still pending.`);
  if(!token||workbookKey()!==source)throw Error('Google access or the active worksheet changed.');
  msg.textContent='Loading '+dest.title+'...';
  historyOpen=false;historyId='';history=[];localHistoryReady=false;localCallRows=[];localLeadRows=[];
  await load(null,dest);
  const select=$('#sheetTab');
  if(!Array.from(select.options).some(o=>Number(o.value)===dest.id)){const opt=new Option(dest.title,String(dest.id));opt.dataset.title=dest.title;select.add(opt)}
  select.value=String(dest.id);
  $('#worksheetConfirm').close();$('#worksheetPicker').close();
 }catch(error){
  if(previous&&workbookKey()!==source)restoreWorksheetState(previous);
  state('Worksheet not switched');msg.textContent=(error.message||'Could not switch worksheets.')+' You are still on '+(tab?.title||'the current worksheet')+'.';
 }finally{remoteSyncActive=false;worksheetSwitchBusy=false;worksheetSwitchControls(false);updateBannerSync()}
}

function bindBackNavigation(){
 for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',cleanClosedDialogHistory);
 for(const button of document.querySelectorAll('[data-dialog-close]'))button.addEventListener('click',()=>{
  const d=button.closest('dialog');if(d?.id==='exitDialog')stayInApp();else if(d?.open)d.close('cancel');
 });
 $('#stayBtn').onclick=stayInApp;
 $('#exitBtn').onclick=()=>confirmAppExit('local');
 $('#exitSyncBtn').onclick=()=>confirmAppExit('sync');
 $('#exitAnywayBtn').onclick=()=>{if(exitForceMode)confirmAppExit(exitForceMode)};
 $('#exitDialog').addEventListener('cancel',e=>{e.preventDefault();stayInApp()});
 window.addEventListener('popstate',onAppBack);
 document.addEventListener('click',armOnTap,true);
 document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&allowSystemExit){allowSystemExit=false;backState=browserHistory.state?.contactCallerBack||backState;document.addEventListener('click',armOnTap,true)}
 });
}
bindBackNavigation();$('#conflictsBtn').onclick=()=>showConflicts().catch(e=>toast(e.message));$('#bannerConflicts').onclick=$('#conflictsBtn').onclick;$('#waCompact').onclick=()=>{const c=current();if(c){showWhatsAppUsername(c,true);openAppDialog($('#waCompactDialog'))}};$('#remark').addEventListener('input',resizeCompactRemark);window.addEventListener('resize',()=>{if(current())resizeCompactRemark()});
$('#mapColumnsBtn').onclick=remapCurrentWorksheet;$('#saveWaUsername').onclick=saveWhatsAppUsername;
$('#worksheetSwitchBtn').onclick=openWorksheetPicker;
$('#worksheetConfirm').addEventListener('cancel',e=>{if(worksheetSwitchBusy)e.preventDefault()});

$('#notMessagedBtn').onclick=()=>setMessageFollowUp(false);$('#messagedBtn').onclick=()=>setMessageFollowUp(true);
let refreshing=false;if('serviceWorker'in navigator){navigator.serviceWorker.register('./sw.js').then(r=>{if(r.waiting)showUpdate(r);r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',()=>{if(r.installing?.state==='installed'&&navigator.serviceWorker.controller)showUpdate(r)}))});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!refreshing){refreshing=true;location.reload()}})}function showUpdate(r){waitingWorker=r.waiting;$('#updateBanner').classList.remove('hidden')}$('#updateNow').onclick=()=>waitingWorker?.postMessage({type:'SKIP_WAITING'});window.addEventListener('error',e=>diagnostic('Application error.',e.message||'Unknown script error'));window.addEventListener('unhandledrejection',e=>diagnostic('Application promise error.',e.reason?.message||String(e.reason||'Unknown promise error')));bindActivityDateFilter();bindCriticalAuthHandlers();init().catch(e=>{diagnostic('Application start-up failed.',e.message);toast(e.message)});
function installAppLikeZoomGuard(){let lastTouchEnd=0;document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});document.addEventListener('gestureend',e=>e.preventDefault(),{passive:false});document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});document.addEventListener('touchend',e=>{const now=Date.now();if(now-lastTouchEnd<=300)e.preventDefault();lastTouchEnd=now},{passive:false})}installAppLikeZoomGuard();
