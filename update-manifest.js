function validateManifest(value){if(!value||!/^\d+\.\d+\.\d+$/.test(value.version)||!(/^[a-f0-9]{64}$/i.test(value.sha256)))throw Error('Manifiesto no válido.');return {version:value.version,sha256:value.sha256.toLowerCase(),notes:typeof value.notes==='string'?value.notes.slice(0,6000):''}}
function shouldCheck(settings,now=Date.now()){return settings.checkUpdates!==false&&(!Number.isFinite(settings.lastUpdateCheck)||now-settings.lastUpdateCheck>=86400000)}
module.exports={validateManifest,shouldCheck};
