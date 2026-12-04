const path = require('node:path');
// File handles are created by Chromium's user-driven picker. Permit read-only
// access to a single selected file, only for the top-level mail origin.
const mailHosts = new Set(['outlook.cloud.microsoft','outlook.office.com','outlook.live.com','mail.google.com']);
function canReadPickedFile(webContents, requestingOrigin, details = {}, sameSessionContents = []) {
  if (details.fileAccessType !== 'readable' || details.isDirectory !== false || typeof details.filePath !== 'string' || !path.isAbsolute(details.filePath)) return false;
  try {
    const requester = new URL(requestingOrigin);
    if(requester.protocol !== 'https:' || !mailHosts.has(requester.hostname))return false;
    const candidates=webContents?[webContents]:sameSessionContents;
    return candidates.some(wc=>{try{return !wc.isDestroyed()&&new URL(wc.getURL()).origin===requester.origin}catch{return false}});
  } catch { return false; }
}
module.exports = {canReadPickedFile};
