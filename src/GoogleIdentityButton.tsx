import {useEffect,useRef,useState} from 'react';
import type {Language} from './data';
import type {ApiErrorCode} from './api';
import {configureGoogleIdentity,googleButtonOptions,loadGoogleIdentity,type GoogleIdentityApi} from './googleIdentity';

type Props={
 clientId?:string;
 language:Language;
 pending:boolean;
 onCredential:(credential:string)=>void|Promise<void>;
 onError:(error:ApiErrorCode)=>void;
};

export default function GoogleIdentityButton({clientId,language,pending,onCredential,onError}:Props){
 const containerRef=useRef<HTMLDivElement>(null);
 const onCredentialRef=useRef(onCredential);
 const onErrorRef=useRef(onError);
 const [identity,setIdentity]=useState<GoogleIdentityApi|null>(null);

 useEffect(()=>{onCredentialRef.current=onCredential},[onCredential]);
 useEffect(()=>{onErrorRef.current=onError},[onError]);

 useEffect(()=>{
  let active=true;
  let removeCredentialHandler=()=>{};
  setIdentity(null);
  if(!clientId){
   onErrorRef.current('google_not_configured');
   return ()=>{active=false};
  }
  void loadGoogleIdentity().then(api=>{
   if(!active)return;
   removeCredentialHandler=configureGoogleIdentity(api,clientId,response=>{
    if(typeof response.credential!=='string'||!response.credential.trim()){
     onErrorRef.current('google_credential');
     return;
    }
    void onCredentialRef.current(response.credential);
   });
   setIdentity(api);
  }).catch(()=>{
   if(active)onErrorRef.current('google_sdk');
  });
  return ()=>{
   active=false;
   removeCredentialHandler();
  };
 },[clientId]);

 useEffect(()=>{
  const container=containerRef.current;
  if(!container)return;
  container.replaceChildren();
  if(!identity)return;
  try{
   identity.renderButton(container,googleButtonOptions(language,Math.max(200,Math.min(350,window.innerWidth-40))));
  }catch{
   onErrorRef.current('google_sdk');
  }
  return ()=>container.replaceChildren();
 },[identity,language]);

 return <div
  ref={containerRef}
  className={`on03-google-button-slot${pending?' pending':''}`}
  role="group"
  aria-busy={pending}
  aria-disabled={pending}
 />;
}
