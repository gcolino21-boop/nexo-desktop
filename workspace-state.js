const AUTH_HOSTS=new Set(['login.microsoftonline.com','login.microsoft.com','login.live.com','accounts.google.com']);
function isAuthenticationURL(value){try{return AUTH_HOSTS.has(new URL(value).hostname)}catch{return false}}
function canAutoReconnect({failed,dirty,audible,locked,authentication,retries=0}){return !!failed&&!dirty&&!audible&&!locked&&!authentication&&retries<2;}
function paneBounds(width,height,{scale=1,split=false,find=false}={}){
 const x=Math.round(248*scale),y=Math.round((136+(find?44:0))*scale),w=Math.max(0,width-x),h=Math.max(0,height-y);const left=split?Math.floor(w/2):w;
 return [{x,y,width:left,height:h},{x:x+left+1,y,width:Math.max(0,w-left-1),height:h}];
}
function diagnosticReport({version,versions,platform,arch,accountCount,events}){
 const allowed=new Set(['load-start','load-ready','load-error','renderer-exit','network-offline','network-online','retry','retry-skipped','resume','suspended','download-start','download-done']);
 return {format:'nexo-diagnostics',version:1,appVersion:version,environment:{electron:versions.electron,chrome:versions.chrome,node:versions.node,platform,arch},accountCount,events:events.filter(e=>allowed.has(e.type)).slice(-300).map(e=>({time:e.time,type:e.type,...(Number.isInteger(e.account)?{account:e.account}:{}),...(Number.isFinite(e.code)?{code:e.code}:{})}))};
}
module.exports={isAuthenticationURL,canAutoReconnect,paneBounds,diagnosticReport};
