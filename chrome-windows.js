const {execFile}=require('node:child_process');
function chromeURL(value){
  if(typeof value!=='string'||value.length>16384)return null;
  try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}
}
function openInChrome(value,run=execFile){
  const url=chromeURL(value);if(!url)return Promise.reject(Error('Este enlace no se puede abrir en Chrome.'));
  return new Promise((resolve,reject)=>run('/usr/bin/open',['-b','com.google.Chrome',url],err=>err?reject(Error('No se pudo abrir Google Chrome. Comprueba que esté instalado.')):resolve()));
}
function routeNewWindows(contents,{locked=()=>false,open=openInChrome,onError=()=>{}}={}){
  contents.setWindowOpenHandler(({url})=>{
    if(!locked()&&chromeURL(url))Promise.resolve().then(()=>open(url)).catch(onError);
    // Never create a secondary Nexo window, even on invalid links or open errors.
    return {action:'deny'};
  });
}
module.exports={chromeURL,openInChrome,routeNewWindows};
