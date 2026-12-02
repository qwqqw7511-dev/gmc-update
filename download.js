const button=document.querySelector('#download');
const status=document.querySelector('#status');
const progress=document.querySelector('#progress');
let release;
async function loadRelease(){
 try{
  const response=await fetch('download-manifest.json',{cache:'no-store',redirect:'error'});
  if(!response.ok)throw Error('metadata');
  const value=await response.json();
  if(!/^\d+\.\d+\.\d+$/.test(value.version)||!Number.isSafeInteger(value.bytes)||value.bytes<=0||value.bytes>100*1024*1024||
     !/^[a-f0-9]{64}$/.test(value.sha256)||!/^GENTLE_MEDICAL_CHECK_Setup_v[0-9.]+\.exe$/.test(value.filename)||
     !Array.isArray(value.parts)||!value.parts.length||value.parts.length>8||!value.parts.every(p=>/^assets\/[A-Za-z0-9._-]+$/.test(p)))throw Error('metadata');
  release=value;progress.max=value.parts.length;
  status.textContent=`EXE 설치 파일 · ${(value.bytes/1048576).toFixed(2)} MiB (${value.bytes.toLocaleString('en-US')} bytes) · Windows x64`;
  button.disabled=false;
 }catch{status.textContent='설치 파일 정보를 확인하지 못했습니다. 페이지를 새로 고쳐 주세요.';}
}
button.addEventListener('click',async()=>{
 if(!release)return;
 button.disabled=true;progress.hidden=false;progress.value=0;
 try{
  const parts=[];
  for(const [i,path] of release.parts.entries()){
   status.textContent=`설치 파일을 준비하고 있습니다 (${i+1}/${release.parts.length})…`;
   const response=await fetch(path,{cache:'no-store',redirect:'error'});
   if(!response.ok)throw new Error('network');
   parts.push(new Uint8Array(await response.arrayBuffer()));progress.value=i+1;
  }
  status.textContent='설치 파일을 확인하고 있습니다…';
  const bytes=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.length;}
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if(bytes.length!==release.bytes||hash!==release.sha256)throw new Error('integrity');
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
  const link=document.createElement('a');link.href=url;link.download=release.filename;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
  status.textContent='파일 확인 완료. 브라우저 다운로드 목록에서 설치 파일을 확인하세요.';
 }catch(error){status.textContent='다운로드하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.';}
 finally{button.disabled=false;progress.hidden=true;}
});
loadRelease();
