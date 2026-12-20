import type {Language,Role} from './data';

export type AuthSource='google'|'dev';
export type DevLoginInput={name:string;role:Role;language:Language};
export type OnboardingInput={role:Role;language:Language};
export type ApiUser={id?:string|number;email?:string;name:string;role:Role|null;language:Language|null};
export type AuthResult={accessToken:string;isNewUser:boolean;user:ApiUser};
export type ChatbotHistoryMessage={role:'user'|'assistant';content:string};
export type ChatbotLanguage='ko'|'en';
export type ChatbotSource={type:string;page:string};
export type ChatbotResponse={status:'answered'|'not_found';answer:string;sources:ChatbotSource[]};
export type HomeQuestion={id:number;category:string;title:string;answerCount:number;answerPreview:AnswerPreview|null;createdAt:string};
export type TranslationStatus='translated'|'same-language'|'pending'|'failed';
export type QuestionAuthor={id:number;name:string;role:Role};
export type AnswerPreview={answerId:number;accepted:boolean;sourceLanguage:Language;original:{body:string};translated:{body:string}|null;translationStatus:TranslationStatus};
export type QuestionSummary={id:number;category:string;author:QuestionAuthor;sourceLanguage:Language;original:{title:string};translated:{title:string}|null;translationStatus:TranslationStatus;likeCount:number;viewCount:number;answerCount:number;acceptedAnswerId:number|null;answerPreview:AnswerPreview|null;createdAt:string};
export type TranslationNote={term:string;original:string;explanation:string;source:string};
export type QuestionDetail=Omit<QuestionSummary,'original'|'translated'>&{original:{title:string;body:string};translated:{title:string;body:string;notes:TranslationNote[]}|null;isMine?:boolean;likedByMe:boolean};
export type QuestionAnswer={id:number;questionId:number;author:QuestionAuthor;sourceLanguage:Language;original:{body:string};translated:{body:string;notes:TranslationNote[]}|null;translationStatus:TranslationStatus;likeCount:number;likedByMe:boolean;isAccepted:boolean;commentCount:number;createdAt:string};
export type AnswerComment={id:number;answerId:number;author:QuestionAuthor;sourceLanguage:Language;original:{body:string};translated:{body:string}|null;translationStatus:TranslationStatus;createdAt:string};
export type LikeState={likeCount:number;likedByMe:boolean};
export type ServerNotification={id:number;type:'ANSWER'|'COMMENT'|'QUESTION_LIKE'|'ANSWER_LIKE'|'DDAY';questionId:number|null;answerId:number|null;questionTitle:string|null;authorName:string|null;authorRole:Role|null;ddayName:string|null;daysLeft:number|null;isRead:boolean;createdAt:string};
export type NotificationPage={content:ServerNotification[];page:number;size:number;totalElements:number;hasNext:boolean};
export type UnreadNotifications={unreadCount:number;latest:ServerNotification|null};
export type NotificationSettings={answer:boolean;commentLike:boolean;dday:boolean};
export type QuestionPage={content:QuestionSummary[];page:number;size:number;totalElements:number;hasNext:boolean};
export type MyActivityEntry={question:QuestionSummary;answerId:number|null;answerText:string|null;answerCreatedAt:string|null;isAccepted:boolean};
export type MyActivityPage={content:MyActivityEntry[];page:number;size:number;totalElements:number;hasNext:boolean};
export type CreateQuestionInput={category:'학사'|'생활'|'수강신청';title:string;body:string};
export type QuestionPreview={sourceLanguage:Language;status:'translated'|'same-language';translated:{title:string;body:string}|null};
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
 constructor(readonly code:ApiErrorCode,readonly status?:number,readonly serverCode?:string){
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

async function requestData(path:string,init:RequestInit,accessToken?:string,allowMissingData=false):Promise<unknown>{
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
  if(!response.ok)throw new ApiError('http',response.status);
  throw new ApiError('invalid_response');
 }
 if(response.status===401)throw new ApiError('unauthorized');
 if(!isRecord(payload)){
  if(!response.ok)throw new ApiError('http',response.status);
  throw new ApiError('invalid_response');
 }
 const knownError=getKnownApiError(payload);
 const serverCode=typeof payload.code==='string'?payload.code:undefined;
 if(knownError)throw new ApiError(knownError,response.status,serverCode);
 if(!response.ok)throw new ApiError('http',response.status,serverCode);
 if(payload.success!==true)throw new ApiError('rejected');
 if(!Object.hasOwn(payload,'data')&&!allowMissingData)throw new ApiError('invalid_response');
 return payload.data;
}

async function requestJson(path:string,init:RequestInit,accessToken?:string):Promise<JsonRecord>{
 const data=await requestData(path,init,accessToken);
 if(!isRecord(data)||Array.isArray(data))throw new ApiError('invalid_response');
 return data;
}

export async function getHomeQuestions(accessToken:string,language:Language,kind:'unanswered'|'popular'):Promise<HomeQuestion[]>{
 const params=new URLSearchParams({limit:'3',lang:language});
 const data=await requestData(`/api/questions/${kind}?${params}`,{method:'GET'},accessToken);
 if(!Array.isArray(data))throw new ApiError('invalid_response');
 return data.map((item:unknown):HomeQuestion=>{
  if(!isRecord(item)||!Number.isSafeInteger(item.id)||typeof item.id!=='number'||item.id<=0
   ||typeof item.category!=='string'||!isRecord(item.original)||typeof item.original.title!=='string'||!item.original.title.trim()
   ||!(item.translated===null||(isRecord(item.translated)&&typeof item.translated.title==='string'&&Boolean(item.translated.title.trim())))
   ||typeof item.answerCount!=='number'||!Number.isSafeInteger(item.answerCount)||item.answerCount<0
   ||typeof item.createdAt!=='string'||!Number.isFinite(Date.parse(item.createdAt))){
   throw new ApiError('invalid_response');
  }
  return {id:item.id,category:item.category,title:isRecord(item.translated)?String(item.translated.title):item.original.title,answerCount:item.answerCount,answerPreview:parseAnswerPreview(item.answerPreview),createdAt:item.createdAt};
 });
}

function record(value:unknown):JsonRecord{
 if(!isRecord(value)||Array.isArray(value))throw new ApiError('invalid_response');
 return value;
}
function text(value:unknown):string{
 if(typeof value!=='string')throw new ApiError('invalid_response');
 return value;
}
function count(value:unknown):number{
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0)throw new ApiError('invalid_response');
 return value;
}
function boolean(value:unknown):boolean{
 if(typeof value!=='boolean')throw new ApiError('invalid_response');
 return value;
}
function identifier(value:unknown):number{
 const id=count(value);
 if(id===0)throw new ApiError('invalid_response');
 return id;
}
function timestamp(value:unknown):string{
 const result=text(value);
 if(!Number.isFinite(Date.parse(result)))throw new ApiError('invalid_response');
 return result;
}
function parseNotes(value:unknown):TranslationNote[]{
 if(!Array.isArray(value))throw new ApiError('invalid_response');
 return value.map((value:unknown)=>{
  const note=record(value);
  return {term:text(note.term),original:text(note.original),explanation:text(note.explanation),source:text(note.source)};
 });
}
function translationStatus(value:unknown):TranslationStatus{
 if(value!=='translated'&&value!=='same-language'&&value!=='pending'&&value!=='failed')throw new ApiError('invalid_response');
 return value;
}
function author(value:unknown):QuestionAuthor{
 const result=record(value);
 if(!isRole(result.role))throw new ApiError('invalid_response');
 return {id:identifier(result.id),name:text(result.name),role:result.role};
}
function parseComment(value:unknown,answerId:number):AnswerComment{
 const comment=record(value),original=record(comment.original),translated=comment.translated===null?null:record(comment.translated);
 if(!isLanguage(comment.sourceLanguage)||identifier(comment.answerId)!==answerId)throw new ApiError('invalid_response');
 return {id:identifier(comment.id),answerId,author:author(comment.author),sourceLanguage:comment.sourceLanguage,original:{body:text(original.body)},translated:translated?{body:text(translated.body)}:null,translationStatus:translationStatus(comment.translationStatus),createdAt:timestamp(comment.createdAt)};
}
export async function getAnswerComments(accessToken:string,answerId:number,language:Language):Promise<AnswerComment[]>{
 const data=await requestData(`/api/answers/${answerId}/comments?${new URLSearchParams({lang:language})}`,{method:'GET'},accessToken);
 if(!Array.isArray(data))throw new ApiError('invalid_response');
 return data.map(value=>parseComment(value,answerId));
}
export async function createAnswerComment(accessToken:string,answerId:number,body:string):Promise<AnswerComment>{
 const data=await requestJson(`/api/answers/${answerId}/comments`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body})},accessToken);
 return parseComment(data,answerId);
}
function parseAnswerPreview(value:unknown):AnswerPreview|null{
 if(value==null)return null;
 const preview=record(value),original=record(preview.original),translated=preview.translated===null?null:record(preview.translated);
 if(!isLanguage(preview.sourceLanguage))throw new ApiError('invalid_response');
 return {answerId:identifier(preview.answerId),accepted:boolean(preview.accepted),sourceLanguage:preview.sourceLanguage,original:{body:text(original.body)},translated:translated?{body:text(translated.body)}:null,translationStatus:translationStatus(preview.translationStatus)};
}
function summary(value:unknown):QuestionSummary{
 const q=record(value),original=record(q.original),translated=q.translated===null?null:record(q.translated);
 if(!isLanguage(q.sourceLanguage))throw new ApiError('invalid_response');
 return {
  id:identifier(q.id),category:text(q.category),author:author(q.author),sourceLanguage:q.sourceLanguage,
  original:{title:text(original.title)},translated:translated?{title:text(translated.title)}:null,
  translationStatus:translationStatus(q.translationStatus),likeCount:count(q.likeCount),viewCount:count(q.viewCount),
  answerCount:count(q.answerCount),acceptedAnswerId:q.acceptedAnswerId===null?null:identifier(q.acceptedAnswerId),answerPreview:parseAnswerPreview(q.answerPreview),createdAt:timestamp(q.createdAt)
 };
}
function parseNotification(value:unknown):ServerNotification{
 const item=record(value);
 if(item.type!=='ANSWER'&&item.type!=='COMMENT'&&item.type!=='QUESTION_LIKE'&&item.type!=='ANSWER_LIKE'&&item.type!=='DDAY')throw new ApiError('invalid_response');
 if(item.authorRole!=null&&!isRole(item.authorRole))throw new ApiError('invalid_response');
 return {
  id:identifier(item.id),type:item.type,questionId:item.questionId==null?null:identifier(item.questionId),
  answerId:item.answerId==null?null:identifier(item.answerId),questionTitle:item.questionTitle==null?null:text(item.questionTitle),
  authorName:item.authorName==null?null:text(item.authorName),authorRole:item.authorRole==null?null:item.authorRole,
  ddayName:item.ddayName==null?null:text(item.ddayName),daysLeft:item.daysLeft==null?null:count(item.daysLeft),
  isRead:boolean(item.isRead),createdAt:timestamp(item.createdAt)
 };
}
export async function getNotifications(accessToken:string,page:number):Promise<NotificationPage>{
 const data=await requestJson(`/api/notifications?${new URLSearchParams({page:String(page),size:'20'})}`,{method:'GET'},accessToken);
 if(!Array.isArray(data.content)||typeof data.hasNext!=='boolean'||count(data.page)!==page)throw new ApiError('invalid_response');
 return {content:data.content.map(parseNotification),page:count(data.page),size:count(data.size),totalElements:count(data.totalElements),hasNext:data.hasNext};
}
export async function getUnreadNotifications(accessToken:string):Promise<UnreadNotifications>{
 const data=await requestJson('/api/notifications/unread-count',{method:'GET'},accessToken);
 return {unreadCount:count(data.unreadCount),latest:data.latest===null?null:parseNotification(data.latest)};
}
export async function markServerNotificationRead(accessToken:string,id:number):Promise<void>{
 const data=await requestJson(`/api/notifications/${id}/read`,{method:'PATCH'},accessToken);
 if(identifier(data.id)!==id||data.isRead!==true)throw new ApiError('invalid_response');
}
function parseNotificationSettings(data:JsonRecord):NotificationSettings{
 return {answer:boolean(data.answer),commentLike:boolean(data.commentLike),dday:boolean(data.dday)};
}
export async function getNotificationSettings(accessToken:string):Promise<NotificationSettings>{
 return parseNotificationSettings(await requestJson('/api/users/me/notification-settings',{method:'GET'},accessToken));
}
export async function updateNotificationSettings(accessToken:string,change:Partial<NotificationSettings>):Promise<NotificationSettings>{
 return parseNotificationSettings(await requestJson('/api/users/me/notification-settings',{
  method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)
 },accessToken));
}
export async function previewQuestionTranslation(accessToken:string,input:CreateQuestionInput):Promise<QuestionPreview>{
 const data=await requestJson('/api/translations/preview',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,targetLanguage:'ko'})
 },accessToken);
 if(!isLanguage(data.sourceLanguage)||(data.status!=='translated'&&data.status!=='same-language'))throw new ApiError('invalid_response');
 const translated=data.translated===null?null:record(data.translated);
 if((data.status==='translated')!==Boolean(translated))throw new ApiError('invalid_response');
 return {sourceLanguage:data.sourceLanguage,status:data.status,translated:translated?{title:text(translated.title),body:text(translated.body)}:null};
}
export async function createQuestion(accessToken:string,input:CreateQuestionInput):Promise<{id:number;translationStatus:TranslationStatus}>{
 const data=await requestJson('/api/questions',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)
 },accessToken);
 return {id:identifier(data.id),translationStatus:translationStatus(data.translationStatus)};
}
export async function updateQuestion(accessToken:string,id:number,input:CreateQuestionInput):Promise<void>{
 const data=await requestJson(`/api/questions/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)},accessToken);
 if(identifier(data.id)!==id)throw new ApiError('invalid_response');
 translationStatus(data.translationStatus);
}
export async function updateAnswer(accessToken:string,questionId:number,id:number,body:string):Promise<void>{
 const data=await requestJson(`/api/answers/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({body})},accessToken);
 if(identifier(data.id)!==id||identifier(data.questionId)!==questionId)throw new ApiError('invalid_response');
 translationStatus(data.translationStatus);
}
export async function deleteQnaContent(accessToken:string,target:'question'|'answer',id:number):Promise<void>{
 await requestData(`/api/${target==='question'?'questions':'answers'}/${id}`,{method:'DELETE'},accessToken,true);
}
export async function createQuestionAnswer(accessToken:string,questionId:number,body:string):Promise<void>{
 const data=await requestJson(`/api/questions/${questionId}/answers`,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body})
 },accessToken);
 identifier(data.id);
 if(identifier(data.questionId)!==questionId)throw new ApiError('invalid_response');
 translationStatus(data.translationStatus);
}
export async function acceptQuestionAnswer(accessToken:string,questionId:number,answerId:number):Promise<void>{
 const data=await requestJson(`/api/questions/${questionId}/accept`,{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answerId})
 },accessToken);
 if(identifier(data.questionId)!==questionId||identifier(data.acceptedAnswerId)!==answerId)throw new ApiError('invalid_response');
}
export async function setLike(accessToken:string,target:'question'|'answer',id:number,liked:boolean):Promise<LikeState>{
 const path=target==='question'?`/api/questions/${id}/like`:`/api/answers/${id}/like`;
 const data=await requestJson(path,{method:liked?'POST':'DELETE'},accessToken);
 const result={likeCount:count(data.likeCount),likedByMe:boolean(data.likedByMe)};
 if(result.likedByMe!==liked)throw new ApiError('invalid_response');
 return result;
}
export async function getQuestions(accessToken:string,language:Language,options:{page:number;category?:string;hasAnswer?:boolean;q?:string}):Promise<QuestionPage>{
 const params=new URLSearchParams({lang:language,page:String(options.page),size:'20'});
 if(options.category)params.set('category',options.category);
 if(options.hasAnswer)params.set('hasAnswer','true');
 if(options.q)params.set('q',options.q);
 const data=await requestJson(`/api/questions?${params}`,{method:'GET'},accessToken);
 if(!Array.isArray(data.content)||typeof data.hasNext!=='boolean')throw new ApiError('invalid_response');
 return {content:data.content.map(summary),page:count(data.page),size:count(data.size),totalElements:count(data.totalElements),hasNext:data.hasNext};
}
export async function getMyActivity(accessToken:string,language:Language,kind:'questions'|'answers',page:number,hasAnswer=false):Promise<MyActivityPage>{
 const params=new URLSearchParams({lang:language,page:String(page),size:'20'});
 if(kind==='questions'&&hasAnswer)params.set('hasAnswer','true');
 const data=await requestJson(`/api/users/me/${kind}?${params}`,{method:'GET'},accessToken);
 if(!Array.isArray(data.content)||typeof data.hasNext!=='boolean'||count(data.page)!==page)throw new ApiError('invalid_response');
 const content=data.content.map((value:unknown):MyActivityEntry=>{
  if(kind==='questions'){
   const question=summary(value);
   return {question,answerId:null,answerText:null,answerCreatedAt:null,isAccepted:question.acceptedAnswerId!==null};
  }
  const entry=record(value),answer=record(entry.myAnswer),original=record(answer.original);
  const translated=answer.translated==null?null:record(answer.translated);
  const answerText=translated?text(translated.body):text(original.body);
  return {
   question:summary(entry.question),
   answerId:identifier(answer.id),
   answerText,
   answerCreatedAt:timestamp(answer.createdAt),
   isAccepted:boolean(answer.isAccepted)
  };
 });
 return {content,page:count(data.page),size:count(data.size),totalElements:count(data.totalElements),hasNext:data.hasNext};
}
export async function getQuestionDetail(accessToken:string,language:Language,id:number):Promise<{question:QuestionDetail;answers:QuestionAnswer[]}>{
 const data=await requestJson(`/api/questions/${id}?${new URLSearchParams({lang:language})}`,{method:'GET'},accessToken);
 const q=record(data.question),base=summary(q),original=record(q.original),translated=q.translated===null?null:record(q.translated);
 if(base.id!==id||!Array.isArray(data.answers)||(q.isMine!==undefined&&typeof q.isMine!=='boolean'))throw new ApiError('invalid_response');
 const question:QuestionDetail={...base,original:{title:base.original.title,body:text(original.body)},translated:translated?{title:text(translated.title),body:text(translated.body),notes:parseNotes(translated.notes)}:null,isMine:q.isMine,likedByMe:boolean(q.likedByMe)};
 const answers=data.answers.map((value:unknown):QuestionAnswer=>{
  const a=record(value),originalAnswer=record(a.original),translatedAnswer=a.translated===null?null:record(a.translated);
  if(!isLanguage(a.sourceLanguage)||typeof a.isAccepted!=='boolean')throw new ApiError('invalid_response');
  const questionId=identifier(a.questionId);
  if(questionId!==id)throw new ApiError('invalid_response');
  const notes=translatedAnswer?parseNotes(translatedAnswer.notes):[];
  return {id:identifier(a.id),questionId,author:author(a.author),sourceLanguage:a.sourceLanguage,original:{body:text(originalAnswer.body)},translated:translatedAnswer?{body:text(translatedAnswer.body),notes}:null,translationStatus:translationStatus(a.translationStatus),likeCount:count(a.likeCount),likedByMe:boolean(a.likedByMe),isAccepted:a.isAccepted,commentCount:count(a.commentCount),createdAt:timestamp(a.createdAt)};
 });
 return {question,answers};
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
export async function updateUserLanguage(accessToken:string,language:Language):Promise<ApiUser>{
 const data=await requestJson('/api/users/me/language',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({language})},accessToken);
 const user=parseUser(data);
 if(user.language!==language||user.role===null)throw new ApiError('invalid_response');
 return user;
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

export async function sendChatbotMessage(accessToken:string,input:{message:string;language:ChatbotLanguage;history:ChatbotHistoryMessage[]}):Promise<ChatbotResponse>{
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
