import type {Language} from './data';

export type GoogleCredentialResponse={credential?:string};
export type GoogleButtonLocale=Language;

type GoogleIdentityButtonOptions={
 type:'standard';
 theme:'outline';
 size:'large';
 text:'signin_with';
 shape:'rectangular';
 logo_alignment:'left';
 width:number;
 locale:string;
};

export type GoogleIdentityApi={
 initialize:(options:{
  client_id:string;
  callback:(response:GoogleCredentialResponse)=>void;
  auto_select:false;
  ux_mode:'popup';
  cancel_on_tap_outside:true;
 })=>void;
 renderButton:(container:HTMLElement,options:GoogleIdentityButtonOptions)=>void;
 disableAutoSelect:()=>void;
};

declare global{
 interface Window{
  google?:{accounts?:{id?:GoogleIdentityApi}};
 }
}

const scriptUrl='https://accounts.google.com/gsi/client';
let scriptPromise:Promise<GoogleIdentityApi>|null=null;
let configuredClientId:string|null=null;
let activeCredentialHandler:((response:GoogleCredentialResponse)=>void)|null=null;

function getIdentityApi():GoogleIdentityApi|undefined{
 return window.google?.accounts?.id;
}

export function loadGoogleIdentity():Promise<GoogleIdentityApi>{
 const loadedApi=getIdentityApi();
 if(loadedApi)return Promise.resolve(loadedApi);
 if(!scriptPromise){
  scriptPromise=new Promise<GoogleIdentityApi>((resolve,reject)=>{
   const existing=document.querySelector<HTMLScriptElement>('script[data-google-identity]');
   const script=existing??document.createElement('script');
   const onLoad=()=>{
    script.dataset.googleIdentityLoaded='true';
    const api=getIdentityApi();
    if(api)resolve(api);
    else{
     script.remove();
     reject(new Error('Google Identity Services did not initialize.'));
    }
   };
   const onError=()=>{
    script.remove();
    reject(new Error('Google Identity Services could not be loaded.'));
   };
   if(existing?.dataset.googleIdentityLoaded==='true'){
    onLoad();
    return;
   }
   script.addEventListener('load',onLoad,{once:true});
   script.addEventListener('error',onError,{once:true});
   if(!existing){
    script.src=scriptUrl;
    script.async=true;
    script.dataset.googleIdentity='true';
    document.head.appendChild(script);
   }
  }).catch((error:unknown)=>{
   scriptPromise=null;
   throw error;
  });
 }
 const pendingScript=scriptPromise;
 if(!pendingScript)return Promise.reject(new Error('Google Identity Services could not be loaded.'));
 return pendingScript;
}

export function configureGoogleIdentity(api:GoogleIdentityApi,clientId:string,handler:(response:GoogleCredentialResponse)=>void):()=>void{
 activeCredentialHandler=handler;
 if(configuredClientId!==clientId){
  api.initialize({
   client_id:clientId,
   callback:response=>activeCredentialHandler?.(response),
   auto_select:false,
   ux_mode:'popup',
   cancel_on_tap_outside:true
  });
  configuredClientId=clientId;
 }
 return ()=>{
  if(activeCredentialHandler===handler)activeCredentialHandler=null;
 };
}

export function googleButtonOptions(language:GoogleButtonLocale,width:number):GoogleIdentityButtonOptions{
 const locale:Record<Language,string>={ko:'ko',en:'en',zh:'zh-CN',mn:'mn'};
 return {
  type:'standard',
  theme:'outline',
  size:'large',
  text:'signin_with',
  shape:'rectangular',
  logo_alignment:'left',
  width,
  locale:locale[language]
 };
}

export function disableGoogleAutoSelect():void{
 getIdentityApi()?.disableAutoSelect();
}
