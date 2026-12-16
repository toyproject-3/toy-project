import type {Language,Role} from './data';

export type AuthSource='google'|'dev';
export type DevLoginInput={name:string;role:Role;language:Language};
export type OnboardingInput={role:Role;language:Language};
export type ApiUser={id?:string|number;email?:string;name:string;role:Role|null;language:Language|null};
export type AuthResult={accessToken:string;isNewUser:boolean;user:ApiUser};
export type ChatbotHistoryMessage={role:'user'|'assistant';content:string};
export type ChatbotSource={type:string;page:string};
export type ChatbotResponse={status:'answered'|'not_found';answer:string;sources:ChatbotSource[]};
export type StoredAuthSession={
 accessToken:string;
 source:AuthSource;
 isNewUser:boolean;
 onboardingRole?:Role;
 onboardingLanguage?:Language;
 languagePreference?:Language;
};
export type ApiErrorCode='configuration'|'network'|'http'|'rejected'|'invalid_response'|'google_not_configured'|'google_sdk'|'google_credential'|'google_cancelled'|'invalid_google_token'|'unauthorized'|'storage';

const authStorageKey='sungshin-guide-auth';

export class ApiError extends Error{
 constructor(readonly code:ApiErrorCode){
  super(code);
  this.name='ApiError';
 }
}

type JsonRecord=Record<string,unknown>;

function isRecord(value:unknown):value is JsonRecord{
 return typeof value==='object'&&value!==null;
}

function isRole(value:unknown):value is Role{
 return value==='exchange'||value==='local';
}

function isLanguage(value:unknown):value is Language{
 return value==='ko'||value==='en'||value==='zh'||value==='mn';
}

function getApiBaseUrl():string{
 const baseUrl=import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/,'');
 if(!baseUrl)throw new ApiError('configuration');
 return import.meta.env.DEV?'':baseUrl;
}

function getKnownApiError(payload:JsonRecord):ApiErrorCode|null{
 const candidates:unknown[]=[payload.code,payload.errorCode,payload.message];
 if(isRecord(payload.error))candidates.push(payload.error.code,payload.error.message);
 if(isRecord(payload.data))candidates.push(payload.data.code,payload.data.errorCode,payload.data.message);
 for(const candidate of candidates){
  if(typeof candidate!=='string')continue;
  switch(candidate.trim().toUpperCase()){
   case 'INVALID_GOOGLE_TOKEN':return 'invalid_google_token';
   case 'GOOGLE_LOGIN_NOT_CONFIGURED':return 'google_not_configured';
   case 'UNAUTHORIZED':return 'unauthorized';
  }
 }
 return null;
}

async function requestJson(path:string,init:RequestInit,accessToken?:string):Promise<JsonRecord>{
 const baseUrl=getApiBaseUrl();
 const headers=new Headers(init.headers);
 if(accessToken)headers.set('Authorization',`Bearer ${accessToken}`);
 let response:Response;
 try{
  response=await fetch(`${baseUrl}${path}`,{...init,headers});
 }catch{
  throw new ApiError('network');
 }

 let payload:unknown;
 try{
  payload=await response.json();
 }catch{
  if(response.status===401)throw new ApiError('unauthorized');
  if(!response.ok)throw new ApiError('http');
  throw new ApiError('invalid_response');
 }
 if(response.status===401)throw new ApiError('unauthorized');
 if(!isRecord(payload)){
  if(!response.ok)throw new ApiError('http');
  throw new ApiError('invalid_response');
 }
 const knownError=getKnownApiError(payload);
 if(knownError)throw new ApiError(knownError);
 if(!response.ok)throw new ApiError('http');
 if(payload.success!==true)throw new ApiError('rejected');
 if(!isRecord(payload.data))throw new ApiError('invalid_response');
 return payload.data;
}

function parseUser(value:unknown):ApiUser{
 if(!isRecord(value))throw new ApiError('invalid_response');
 const id=value.id;
 const email=value.email;
 const role=value.role;
 const language=value.language;
 if(typeof value.name!=='string'
  ||!value.name.trim()
  ||!(role===null||isRole(role))
  ||!(language===null||isLanguage(language))
  ||(id!==undefined&&typeof id!=='string'&&typeof id!=='number')
  ||(email!==undefined&&typeof email!=='string')){
  throw new ApiError('invalid_response');
 }
 return {
  id:typeof id==='string'||typeof id==='number'?id:undefined,
  email:typeof email==='string'?email:undefined,
  name:value.name,
  role:isRole(role)?role:null,
  language:isLanguage(language)?language:null
 };
}

function parseAuthData(data:JsonRecord):{accessToken:string;isNewUser:boolean}{
 if(typeof data.accessToken!=='string'||!data.accessToken||typeof data.isNewUser!=='boolean'){
  throw new ApiError('invalid_response');
 }
 parseUser(data.user);
 return {accessToken:data.accessToken,isNewUser:data.isNewUser};
}

export async function getCurrentUser(accessToken:string):Promise<ApiUser>{
 const data=await requestJson('/api/users/me',{method:'GET'},accessToken);
 return parseUser(data.user??data);
}

async function authenticate(path:string,body:JsonRecord):Promise<AuthResult>{
 const data=await requestJson(path,{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify(body)
 });
 const {accessToken,isNewUser}=parseAuthData(data);
 const user=await getCurrentUser(accessToken);
 return {accessToken,isNewUser,user};
}

export function googleLoginAndGetCurrentUser(credential:string):Promise<AuthResult>{
 return authenticate('/api/auth/google',{idToken:credential});
}

export function devLoginAndGetCurrentUser(input:DevLoginInput):Promise<AuthResult>{
 return authenticate('/api/auth/dev-login',input);
}

export async function completeOnboarding(accessToken:string,input:OnboardingInput):Promise<ApiUser>{
 await requestJson('/api/users/me/onboarding',{
  method:'PATCH',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify(input)
 },accessToken);
 return getCurrentUser(accessToken);
}

export async function sendChatbotMessage(accessToken:string,input:{message:string;language:Language;history:ChatbotHistoryMessage[]}):Promise<ChatbotResponse>{
 const data=await requestJson('/api/chatbot/messages',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify(input)
 },accessToken);
 if((data.status!=='answered'&&data.status!=='not_found')
  ||typeof data.answer!=='string'||!data.answer.trim()
  ||!Array.isArray(data.sources)){
  throw new ApiError('invalid_response');
 }
 const sources=data.sources.map((source:unknown):ChatbotSource=>{
  if(!isRecord(source)||typeof source.type!=='string'||typeof source.page!=='string')throw new ApiError('invalid_response');
  return {type:source.type,page:source.page};
 });
 return {status:data.status,answer:data.answer,sources};
}

export function readStoredAuthSession():StoredAuthSession|null{
 let serialized:string|null;
 try{
  serialized=sessionStorage.getItem(authStorageKey);
 }catch{
  throw new ApiError('storage');
 }
 if(serialized===null)return null;

 let value:unknown;
 try{
  value=JSON.parse(serialized);
 }catch(error){
  if(!(error instanceof SyntaxError))throw error;
  sessionStorage.removeItem(authStorageKey);
  return null;
 }
 if(!isRecord(value)
  ||typeof value.accessToken!=='string'
  ||!value.accessToken
  ||(value.source!=='google'&&value.source!=='dev')
  ||typeof value.isNewUser!=='boolean'
  ||(value.onboardingRole!==undefined&&!isRole(value.onboardingRole))
  ||(value.onboardingLanguage!==undefined&&!isLanguage(value.onboardingLanguage))
  ||(value.languagePreference!==undefined&&!isLanguage(value.languagePreference))){
  sessionStorage.removeItem(authStorageKey);
  return null;
 }
 return {
  accessToken:value.accessToken,
  source:value.source,
  isNewUser:value.isNewUser,
  onboardingRole:isRole(value.onboardingRole)?value.onboardingRole:undefined,
  onboardingLanguage:isLanguage(value.onboardingLanguage)?value.onboardingLanguage:undefined,
  languagePreference:isLanguage(value.languagePreference)?value.languagePreference:undefined
 };
}

export function persistAuthSession(value:StoredAuthSession):void{
 try{
  sessionStorage.setItem(authStorageKey,JSON.stringify(value));
 }catch{
  throw new ApiError('storage');
 }
}

export function clearStoredAuthSession():void{
 try{
  sessionStorage.removeItem(authStorageKey);
 }catch{
  throw new ApiError('storage');
 }
}
