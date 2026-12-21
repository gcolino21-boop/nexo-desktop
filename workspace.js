const {app,net,powerMonitor,nativeTheme,dialog}=require('electron');const fs=require('fs');
const {isAuthenticationURL,canAutoReconnect,diagnosticReport}=require('./workspace-state');
function setup(api){const events=[],failed=new Set(),dirty=new Set(),retries=new Map(),retryTimers=new Map();let online=net.isOnline(),lastResume=0;
 function record(type,id,code){events.push({time:new Date().toISOString(),type,...(id?{account:api.config.accounts.findIndex(a=>a.id===id)+1}:{}),...(Number.isFinite(code)?{code}:{})});if(events.length>300)events.shift()}
 const downloads=require('./download-manager').setup({update:api.update,record});
 function applyAppearance(){nativeTheme.themeSource=['light','dark','system'].includes(api.config.settings.theme)?api.config.settings.theme:'system';api.window().webContents.setZoomFactor(api.config.settings.uiScale||1);api.layout()}
 const set=(id,data)=>{api.status.set(id,{...api.status.get(id),...data});api.update()};
 function clear(id){failed.delete(id);dirty.delete(id);retries.delete(id);clearTimeout(retryTimers.get(id));retryTimers.delete(id)}
 function attach(id,v){const wc=v.webContents;
 wc.on('focus',()=>api.focus(id));
 wc.on('did-start-navigation',(_,url,inPlace,main)=>{if(main&&!inPlace){set(id,{connection:online?'loading':'offline',errorCode:null});record('load-start',id)}});
 wc.on('dom-ready',()=>{if(!failed.has(id))set(id,{connection:isAuthenticationURL(wc.getURL())?'authentication':'ready'})});
 wc.on('did-stop-loading',()=>{if(!failed.has(id))set(id,{connection:isAuthenticationURL(wc.getURL())?'authentication':'ready'})});
 wc.on('did-finish-load',()=>{failed.delete(id);dirty.delete(id);retries.delete(id);set(id,{connection:isAuthenticationURL(wc.getURL())?'authentication':'ready',error:null});record('load-ready',id)});
 wc.on('did-navigate',(_,url)=>{if(isAuthenticationURL(url))set(id,{connection:'authentication'})});
 wc.on('did-fail-load',(_,code,description,url,isMainFrame)=>{if(!isMainFrame||code===-3)return;failed.add(id);set(id,{connection:online?'error':'offline',errorCode:code});record('load-error',id,code)});
 wc.on('render-process-gone',(_,details)=>{failed.add(id);set(id,{connection:'crashed'});record('renderer-exit',id,details.exitCode)});
 wc.on('found-in-page',(_,result)=>api.findResult(id,result));
 wc.once('destroyed',()=>{clear(id);record('suspended',id)});
 }
 async function retry(id){const v=api.views.get(id);if(!v||v.webContents.isDestroyed()||!online)return;const wc=v.webContents;let editing=dirty.has(id);
 if(!editing){try{editing=await wc.executeJavaScript(`Array.from(document.querySelectorAll('textarea,input,[contenteditable="true"]')).some(e=>e.isContentEditable?e.innerText.trim().length>0:!['hidden','button','submit','checkbox','radio'].includes(e.type)&&String(e.value||'').trim().length>0)`)}catch{}}
 if(!canAutoReconnect({failed:failed.has(id),dirty:editing,audible:wc.isCurrentlyAudible(),locked:api.locked(),authentication:isAuthenticationURL(wc.getURL()),retries:retries.get(id)||0})){if(failed.has(id))record('retry-skipped',id);return;}
 retries.set(id,(retries.get(id)||0)+1);record('retry',id);set(id,{connection:'reconnecting'});wc.reload();
 }
 function recover(){if(api.config.settings.autoReconnect===false||api.locked())return;for(const id of failed){clearTimeout(retryTimers.get(id));retryTimers.set(id,setTimeout(()=>retry(id).catch(()=>{}),1500+(retries.get(id)||0)*2500));}}
 function checkNetwork(){const next=net.isOnline();if(next===online)return;online=next;record(next?'network-online':'network-offline');api.update();if(next)recover()}
 const interval=setInterval(checkNetwork,5000);interval.unref();powerMonitor.on('resume',()=>{const now=Date.now();if(now-lastResume<2000)return;lastResume=now;record('resume');setTimeout(()=>{checkNetwork();if(online)recover()},3000).unref()});nativeTheme.on('updated',()=>api.update());
 const {ipcMain}=require('electron');ipcMain.on('nexo-page-edited',event=>{const pair=[...api.views].find(([,v])=>v.webContents===event.sender);if(pair)dirty.add(pair[0])});
 applyAppearance();
 return {attach,record,downloads,clear,applyAppearance,snapshot:()=>({online,appearance:{theme:api.config.settings.theme||'system',dark:nativeTheme.shouldUseDarkColors,scale:api.config.settings.uiScale||1},downloads:api.locked()?[]:downloads.snapshot()}),
 async command(cmd,p={}){if(await downloads.command(cmd,p))return true;
 switch(cmd){case 'appearance':if(!['light','dark','system'].includes(p.theme)||![.9,1,1.1,1.2].includes(Number(p.scale)))throw Error('Apariencia no válida.');api.config.settings.theme=p.theme;api.config.settings.uiScale=Number(p.scale);api.save();applyAppearance();api.update();return true;
 case 'reconnect-setting':if(typeof p.enabled!=='boolean')throw Error('Ajuste no válido.');api.config.settings.autoReconnect=p.enabled;api.save();return true;
 case 'network-check':checkNetwork();return true;
 case 'diagnostics':{const report=diagnosticReport({version:app.getVersion(),versions:process.versions,platform:process.platform,arch:process.arch,accountCount:api.config.accounts.length,events});const result=await dialog.showSaveDialog(api.window(),{title:'Guardar diagnóstico sin contenido personal',defaultPath:'Nexo-diagnostico.json',filters:[{name:'Diagnóstico',extensions:['json']}]});if(!result.canceled)fs.writeFileSync(result.filePath,JSON.stringify(report,null,2),{mode:0o600});return true;}
 default:return false;}}
 };}
module.exports={setup};
