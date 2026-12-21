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
      const inbox=document.querySelector('a[href$="#inbox"][title]');
      const m=inbox?.getAttribute('title')?.match(/(?:Inbox|Recibidos|Bandeja de entrada)\s*\((\d+)\)/i);
      if(m){count=Number(m[1]);source='Gmail'}
    } else if(host.startsWith('outlook.')) {
      const rows = document.querySelectorAll('[role="treeitem"]');
      for (const row of rows) {
        const labels = ['aria-label','title','aria-description'].map(key => row.getAttribute(key) || '');
        // Restrict the count to the Inbox, even when other folders also have unread mail.
        const folder = row.querySelector?.('[title], [aria-label]');
        const folderName = folder?.getAttribute('title') || folder?.getAttribute('aria-label') || '';
        if (![...labels,folderName,row.textContent || ''].some(text => /^(?:Bandeja de entrada|Inbox)(?:\b|\d)/i.test(text.trim()))) continue;
        const described = (row.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)
          .map(id => document.getElementById?.(id)?.textContent || '');
        const hints = Array.from(row.querySelectorAll?.('[title], [aria-label]') || [],
          node => [node.getAttribute('title'), node.getAttribute('aria-label')].filter(Boolean).join(' '));
        for (const label of [...labels,...described,...hints,row.textContent || '']) {
          const match = label.match(/([\d]+(?:[.,\u00a0\u202f]\d{3})*)\s*(?:no le[ií]dos?|unread)/i);
          if (match) { count = number(match[1]); source = 'Outlook'; break; }
        }
        if (count !== null) break;
      }
    } else if(host==='web.whatsapp.com') {
      const badges=[...document.querySelectorAll('#pane-side [aria-label]')].filter(n=>/^\d+ (?:mensajes? no le[ií]dos?|unread messages?)$/i.test(n.getAttribute('aria-label')||''));
      if(badges.length){count=badges.reduce((sum,n)=>sum+parseInt(n.getAttribute('aria-label'),10),0);source='WhatsApp'}
    } else if(host==='web.telegram.org') {
      const candidates=[...document.querySelectorAll('.chatlist .badge.unread, .chat-list .badge.unread')].filter(n=>n.getClientRects().length);
      const values=candidates.map(n=>number(n.textContent)).filter(n=>n!==null);
      if(values.length){count=values.reduce((a,b)=>a+b,0);source='Telegram'}
    }
    if(count===null)count=titleCount();
    if(count===null){report({count:null,source:'unavailable',unit});previous='';return;}
    count=Math.min(99999,count);const key=count+'|'+source;if(key!==previous){previous=key;report({count,source,unit})}
  }
  let timer;const observer=new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=null;sample()},1500)});
  const start=()=>{observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','aria-description','aria-describedby']});sample();setInterval(sample,20000)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
module.exports={observeServiceCounters};
