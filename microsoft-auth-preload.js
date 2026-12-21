// Nexo does not implement a native passkey prompt. Fail this unsupported
// request explicitly, so Microsoft's page can offer its allowed alternatives.
const { contextBridge } = require('electron');
contextBridge.executeInMainWorld({func:()=>{
 if(!['login.microsoft.com','login.microsoftonline.com','login.live.com'].includes(location.hostname)) return;
 const credentials=navigator.credentials;if(!credentials)return;
 const original=credentials.get.bind(credentials);
 Object.defineProperty(credentials,'get',{configurable:true,value:function(options){
  if(options?.publicKey)return Promise.reject(new DOMException('Passkey sign-in is unavailable in Nexo. Choose another sign-in method.','NotAllowedError'));
  return original(options);
 }});
}});

const {ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('nexoNotify',{send:title=>ipcRenderer.send('nexo-notification',{title:String(title).slice(0,180)})});
contextBridge.executeInMainWorld({func:()=>{
 const Original=window.Notification;if(!Original)return;
 class NexoNotification extends EventTarget {
  constructor(title,options={}){super();window.nexoNotify.send(String(title));this.title=String(title);this.body=options.body||'';}
  close(){} static get permission(){return 'granted'}
  static requestPermission(callback){callback?.('granted');return Promise.resolve('granted')}
 }
 Object.defineProperty(window,'Notification',{configurable:true,value:NexoNotification});
}});

// Runs in the isolated preload, only reads counters/accessible navigation labels.
// Never scans message contents or exports message text.
function observeServiceCounters(report) {
  const host = location.hostname;
  const supported = ['web.whatsapp.com','web.telegram.org','mail.google.com','outlook.cloud.microsoft','outlook.office.com','outlook.live.com'].includes(host);
  if (!supported || window.top !== window) return;
  function number(s) {if(!s)return null;const m=String(s).replace(/[\u200e\u200f]/g,'').match(/^\s*(\d[\d.,\s]*)(\+)?\s*$/);return m?Math.min(99999,Number(m[1].replace(/\D/g,''))):null;}
  function titleCount(){const m=document.title.match(/^\s*\((\d+)\)|(?:Inbox|Recibidos|Bandeja de entrada)\s*\((\d+)\)/i);return m?Number(m[1]||m[2]):null;}
  let previous='';
  function sample() {
    let count=null,unit='messages',source='title';
    if(host==='mail.google.com') {
      const inbox = document.querySelector('a[href$="#inbox"]');
      const label = inbox?.getAttribute('title') || inbox?.getAttribute('aria-label') || '';
      const namedCount = label.match(/(?:Inbox|Recibidos|Bandeja de entrada)\s*\((\d+)\)/i);
      if (namedCount) { count = number(namedCount[1]); source = 'Gmail'; }
      if (count === null && inbox) {
        const mailNavigation = Array.from(document.querySelectorAll('[aria-label]')).find(node =>
          /^(?:Correo|Mail),\s*\d+\s+(?:mensajes? sin leer|unread messages?)/i.test(node.getAttribute('aria-label') || ''));
        const badge = mailNavigation?.getAttribute('aria-label')?.match(/,\s*(\d+)/);
        if (badge) { count = number(badge[1]); source = 'Gmail'; }
      }
    } else if(host.startsWith('outlook.')) {
      const folderName = /^(?:Bandeja de entrada|Inbox)(?=$|[\s:()0-9])/i;
      const labelAttributes = ['aria-label', 'title', 'aria-description', 'data-tooltip-content'];
      const readLabels = node => labelAttributes.map(key => node.getAttribute(key) || '');
      const rows = document.querySelectorAll('[role="treeitem"], [role="row"], [title], [aria-label]');
      for (const candidate of rows) {
        const labels = readLabels(candidate);
        const row = candidate.closest?.('[role="treeitem"], [role="row"]') || candidate;
        if (![...labels, row.textContent?.trim() || ''].some(text => folderName.test(text))) continue;
        const description = node => (node.getAttribute('aria-describedby') || '').split(/\s+/)
          .filter(Boolean).map(id => document.getElementById?.(id)?.textContent || '');
        const hints = [row, ...Array.from(row.querySelectorAll?.('[title], [aria-label], [aria-description], [aria-describedby], [data-tooltip-content]') || [])];
        for (const label of [...labels, ...hints.flatMap(node => [...readLabels(node), ...description(node)]), row.textContent || '']) {
          const match = label.match(/(\d+(?:[.,\u00a0\u202f]\d{3})*)\s*(?:no le[ií]dos?|unread)/i);
          if (match) { count = number(match[1]); source = 'Outlook'; break; }
        }
        if (count !== null) break;
      }
    } else if(host==='web.whatsapp.com') {
      const chats = document.querySelector('#pane-side');
      const badges = Array.from(document.querySelectorAll('#pane-side [aria-label]'));
      const unreadMessages = /^([\d.,]+)\+?\s+(?:mensajes? (?:no le[ií]dos?|sin leer)|unread messages?)$/i;
      const values = badges.map(node => number(node.getAttribute('aria-label')?.match(unreadMessages)?.[1]))
        .filter(value => value !== null);
      if (values.length || chats?.querySelector?.('[role="row"], [role="listitem"], [data-testid="cell-frame-container"]')) {
        count = values.reduce((sum,value) => sum + value, 0);
        source = 'WhatsApp';
        unit = 'listed';
      }
    } else if(host==='web.telegram.org') {
      const chats = document.querySelector('.chatlist, .chat-list, [aria-label="Lista de chats"], [aria-label="Chat list"]');
      const badges = Array.from(document.querySelectorAll(
        '.chatlist .badge.unread, .chat-list .badge.unread, .chatlist .dialog-subtitle-badge.unread, .chatlist .badge-unread, .chatlist .unread-count'))
        .filter(node => node.getClientRects().length);
      const values = badges.map(node => number(node.textContent)).filter(value => value !== null);
      if (values.length || chats?.querySelector?.('a[href*="#"], .chatlist-chat[data-peer-id]')) {
        count = values.reduce((sum,value) => sum + value, 0);
        source = 'Telegram';
        unit = 'listed';
      }
    }
    const fromTitle = titleCount();
    if(count===null||(unit==='listed'&&count===0&&fromTitle>0)){count=fromTitle;source='title';unit='messages';}
    if(count===null){if(previous!=='unknown')report({count:null,source:'unavailable',unit});previous='unknown';return;}
    count=Math.min(99999,count);const key=count+'|'+source;if(key!==previous){previous=key;report({count,source,unit})}
  }
  let timer;const observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;sample()},1500)});
  const start=()=>{observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','aria-description','aria-describedby','data-tooltip-content']});sample();setInterval(sample,20000)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}

observeServiceCounters(data=>ipcRenderer.send("nexo-counter",data));

// Track only the presence of user edits; never send field values or message text.
if(window.top===window)document.addEventListener('input',event=>{if(event.isTrusted)ipcRenderer.send('nexo-page-edited')},true);
