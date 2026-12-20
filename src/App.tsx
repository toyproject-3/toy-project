import {Fragment,useCallback,useEffect,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import type {TFunction} from 'i18next';
import {Link,NavLink,Navigate,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {ChevronLeft,MessageCircle,X} from 'lucide-react';
import {initialQuestions,languageNames,sampleCourses,supportedLanguages,type Course,type Language,type Question,type Role} from './data';
import {ApiError,clearStoredAuthSession,completeOnboarding,createQuestion,createQuestionAnswer,devLoginAndGetCurrentUser,getCurrentUser,getHomeQuestions,getMyActivity,getNotifications,getQuestionDetail,getUnreadNotifications,googleLoginAndGetCurrentUser,markServerNotificationRead,persistAuthSession,previewQuestionTranslation,readStoredAuthSession,sendChatbotMessage,updateQuestion,updateUserLanguage,type AnswerComment,type ApiErrorCode,type ApiUser,type AuthResult,type AuthSource,type ChatbotHistoryMessage,type ChatbotLanguage,type CreateQuestionInput,type HomeQuestion,type MyActivityEntry,type MyActivityPage as MyActivityResult,type NotificationPage,type ServerNotification,type StoredAuthSession,type TranslationStatus} from './api';
import ChatbotConversationPage from './ChatbotConversationPage';
import ChatbotStartPage from './ChatbotStartPage';
import {qnaMutationError,ServerAnswerEditPage,ServerAnswerPage,ServerQuestionDetail,ServerQuestionList} from './QnaServerPages';
import Qa01Card from './Qa01QuestionCard';
import AnswerPreview from './AnswerPreview';
import AnswerComments,{AnswerCommentDock,mockAnswerComments,type ServerCommentState} from './AnswerComments';
import GoogleIdentityButton from './GoogleIdentityButton';
import {chatbotHistory,type ChatbotMessage} from './chatbot';
import {libraryInformationVerification} from './libraryVerification';
import {translateQuestionToKorean,type QuestionTranslationResult} from './questionTranslationService';
import i18n from './i18n';
import {answerCopyForLanguage,hasAnswerTranslationForLanguage,hasQuestionTranslationForLanguage,questionCopyForLanguage} from './qnaTranslations';
import {publicAuthorName} from './qnaAuthors';
import chatbotIcon from './assets/figma/chatbot.svg';
import Qa02ActionMenu from './Qa02ActionMenu';
import NotificationSettings from './NotificationSettings';
import chevronRightIcon from './assets/figma/chevron-right.svg';
import chevronSectionIcon from './assets/figma/chevron-section.svg';
import headerBellIcon from './assets/figma/header-bell.svg';
import lb01BellIcon from './assets/figma/lb01-bell.svg';
import lb01BookIcon from './assets/figma/lb01-book.svg';
import lb01ChevronIcon from './assets/figma/lb01-chevron.svg';
import lb01ChevronWhiteIcon from './assets/figma/lb01-chevron-white.svg';
import lb01FoodIcon from './assets/figma/lb01-food.svg';
import lb01HeroBookIcon from './assets/figma/lb01-hero-book.svg';
import lb01LaptopIcon from './assets/figma/lb01-laptop.svg';
import lb01TabBookIcon from './assets/figma/lb01-tab-book.svg';
import lb01UsersIcon from './assets/figma/lb01-users.svg';
import lb03StepEnterIcon from './assets/figma/lb03-step-enter.svg';
import lb03StepPhoneIcon from './assets/figma/lb03-step-phone.svg';
import lb03StepSeatIcon from './assets/figma/lb03-step-seat.svg';
import logoWhite from './assets/figma/logo-white.png';
import mascotHappy from './assets/figma/mascot-happy.png';
import qa03MascotJump from './assets/figma/qa03-mascot-jump.png';
import on02BackIcon from './assets/figma/on02-back.svg';
import on02BookIcon from './assets/figma/on02-book.svg';
import on02CheckIcon from './assets/figma/on02-check.svg';
import on02GlobeIcon from './assets/figma/on02-globe.svg';
import on03BackIcon from './assets/figma/on03-back.svg';
import on03MascotWalk from './assets/figma/on03-mascot-walk.png';
import qa02ShareIcon from './assets/figma/qa02-share.svg';
import qa02ThumbIcon from './assets/figma/qa02-thumb.svg';
import qa03SparkIcon from './assets/figma/qa03-spark.svg';
import qa01BellIcon from './assets/figma/qa01-bell.svg';
import qa01CheckIcon from './assets/figma/qa01-check.svg';
import qa01EditIcon from './assets/figma/qa01-edit.svg';
import qa01HeartIcon from './assets/figma/qa01-heart.svg';
import qa01MascotSad from './assets/figma/qa01-mascot-sad.png';
import qa01MascotStudy from './assets/figma/qa01-mascot-study.png';
import qa01SearchIcon from './assets/figma/qa01-search.svg';
import qa01SparkIcon from './assets/figma/qa01-spark.svg';
import tabCourseIcon from './assets/figma/tab-course.svg';
import tabHomeIcon from './assets/figma/tab-home.svg';
import tabMyIcon from './assets/figma/tab-my.svg';
import tabQnaIcon from './assets/figma/tab-qna.svg';
import checkIcon from './assets/figma/check.svg';
import cr01StepSearchIcon from './assets/figma/cr01-step-search.svg';
import cr01StepCartIcon from './assets/figma/cr01-step-cart.svg';
import cr01StepClockIcon from './assets/figma/cr01-step-clock.svg';
import cr02SearchBackIcon from './assets/figma/cr02-search-back.svg';
import cr02SearchIcon from './assets/figma/cr02-search-icon.svg';
import cr02EmptyBackIcon from './assets/figma/cr02-empty-back.svg';
import cr02EmptySearchIcon from './assets/figma/cr02-empty-search.svg';
import crMainGearIcon from './assets/figma/cr-main-gear.svg';
import crMainBellIcon from './assets/figma/cr-main-bell.svg';
import crMainChevronRightIcon from './assets/figma/cr-main-chevron-right.svg';
import my01BellIcon from './assets/figma/my01-bell.svg';
import my01ChevronRightIcon from './assets/figma/my01-chevron-right.svg';
import my01GearIcon from './assets/figma/my01-gear.svg';
import my01GlobeIcon from './assets/figma/my01-globe.svg';
import my01ShortcutChatIcon from './assets/figma/my01-shortcut-chat.svg';
import my03BackIcon from './assets/figma/my03-back.svg';
import my03ChevronRightIcon from './assets/figma/my03-chevron-right.svg';
import crMainLookupIcon from './assets/figma/cr-main-lookup.svg';
import crMainCartIcon from './assets/figma/cr-main-cart.svg';
import crMainRegisterIcon from './assets/figma/cr-main-register.svg';
import ForeignQnaDetail from './ForeignQnaDetail';
import StudentAnswerPage from './StudentAnswerPage';
import {disableGoogleAutoSelect} from './googleIdentity';
import './home.css';
import './my01.css';
import './my02.css';
import './on01.css';
import './on02.css';
import './on03.css';
import './qa01.css';
import './qa02.css';
import './qa02-foreign.css';
import './qa03.css';
import './qa04.css';
import './cr01.css';
import './cr02.css';
import './cr04.css';
import './cr05.css';
import './cr05-registration.css';
import './my03.css';
import './hm02.css';
import './lb01.css';
import './lb02.css';
import './lb03.css';
import './bottomNav.css';

type Session={language:Language;role:Role;name:string;email?:string;userId:string;authSource:'mock'|'dev'|'google'};
type AuthState=StoredAuthSession&{user:ApiUser|null};
type QuestionDraft=Pick<Question,'category'|'title'|'body'>;
type OwnedQuestionDraft={owner:string;recoverable:boolean;draft:QuestionDraft};
const emptyQuestionDraft=():QuestionDraft=>({category:'학사',title:'',body:''});
type AnswerNotification={id:string;questionId:number;answerId:number;recipientId:string;authorId:string;authorName:string;authorRole:Role;createdAt:string;isRead:boolean};
const QUESTIONS_STORAGE_KEY='sungshin-guide-mock-questions';
const NOTIFICATIONS_STORAGE_KEY='sungshin-guide-mock-notifications';
const AUTH_SOURCE_PREFIX:Record<AuthSource,string>={google:'google',dev:'dev'};
const languageSubtitles:Record<Language,string>={en:'영어',zh:'중국어',mn:'몽골어',ko:'Korean'};
const myLanguageOptions:readonly Language[]=['ko','en','zh','mn'];
const identity=(s:Session)=>s.authSource==='mock'&&s.role==='local'?'김성신':s.name;
const mockUserId=(name:string)=>name.trim().toLowerCase();
const sameUser=(first:string,second:string)=>mockUserId(first)===mockUserId(second);
const sessionUserId=(session:Session)=>session.authSource==='mock'?mockUserId(identity(session)):`${AUTH_SOURCE_PREFIX[session.authSource]}:${session.userId}`;
const ownsMockRecord=(author:string,authorId:string|undefined,session:Session)=>authorId
 ?authorId===sessionUserId(session)
 :session.authSource==='mock'&&sameUser(author,identity(session));
function hasOnboardingDetails(user:ApiUser):user is ApiUser&{role:Role;language:Language}{
 return user.role!==null&&user.language!==null;
}
const requiresOnboarding=(user:ApiUser,isNewUser:boolean)=>isNewUser||user.role===null||user.language===null;
function sessionFromApiUser(user:ApiUser,authSource:AuthSource):Session{
 if(!hasOnboardingDetails(user))throw new ApiError('invalid_response');
 return {
  role:user.role,
  language:user.language,
  name:user.name,
  email:user.email,
  userId:user.id===undefined?user.name.trim().toLowerCase():String(user.id),
  authSource
 };
}
function getApiErrorCode(error:unknown):ApiErrorCode{
 return error instanceof ApiError?error.code:'invalid_response';
}
function readInitialAuth():{session:StoredAuthSession|null;error:ApiErrorCode|null}{
 try{
  return {session:readStoredAuthSession(),error:null};
 }catch(error){
  return {session:null,error:getApiErrorCode(error)};
 }
}
function storedAuthFromState(state:AuthState):StoredAuthSession{
 return {
  accessToken:state.accessToken,
  source:state.source,
  isNewUser:state.isNewUser,
  onboardingRole:state.onboardingRole,
  onboardingLanguage:state.onboardingLanguage,
  languagePreference:state.languagePreference
 };
}
function isStoredAnswer(value:unknown):value is Question['answers'][number]{
 if(typeof value!=='object'||value===null)return false;
 const item=value as Record<string,unknown>;
 return typeof item.id==='number'&&typeof item.author==='string'&&(item.authorId===undefined||typeof item.authorId==='string')&&(item.sourceLanguage===undefined||supportedLanguages.some(language=>language===item.sourceLanguage))&&typeof item.text==='string'&&typeof item.translation==='string'&&typeof item.likes==='number'&&(item.translationStale===undefined||typeof item.translationStale==='boolean')&&(item.translationStatus===undefined||item.translationStatus==='ready'||item.translationStatus==='pending');
}
function isStoredQuestion(value:unknown):value is Question{
 if(typeof value!=='object'||value===null)return false;
 const item=value as Record<string,unknown>;
 return typeof item.id==='number'&&typeof item.category==='string'&&typeof item.author==='string'&&(item.authorId===undefined||typeof item.authorId==='string')&&(item.sourceLanguage===undefined||supportedLanguages.some(language=>language===item.sourceLanguage))&&typeof item.title==='string'&&typeof item.translation==='string'&&typeof item.body==='string'&&typeof item.bodyTranslation==='string'&&typeof item.likes==='number'&&(item.views===undefined||(typeof item.views==='number'&&Number.isInteger(item.views)&&item.views>=0))&&typeof item.createdAt==='string'&&(item.translationStale===undefined||typeof item.translationStale==='boolean')&&(item.translationStatus===undefined||item.translationStatus==='ready'||item.translationStatus==='pending')&&Array.isArray(item.answers)&&item.answers.every(isStoredAnswer);
}
function isStoredNotification(value:unknown):value is AnswerNotification{
 if(typeof value!=='object'||value===null)return false;
 const item=value as Record<string,unknown>;
 return typeof item.id==='string'&&typeof item.questionId==='number'&&typeof item.answerId==='number'&&typeof item.recipientId==='string'&&typeof item.authorId==='string'&&typeof item.authorName==='string'&&(item.authorRole==='local'||item.authorRole==='exchange')&&typeof item.createdAt==='string'&&typeof item.isRead==='boolean';
}
function isArrayOf<T>(value:unknown,isItem:(item:unknown)=>item is T):value is T[]{return Array.isArray(value)&&value.every(isItem)}
function readStoredArray<T>(key:string,isItem:(item:unknown)=>item is T,fallback:T[]):T[]{
 const stored=localStorage.getItem(key);
 if(stored===null)return fallback;
 let parsed:unknown;
 try{parsed=JSON.parse(stored)}catch(error){console.error(`Unable to parse stored mock data for ${key}.`,error);localStorage.removeItem(key);return fallback}
 if(isArrayOf(parsed,isItem))return parsed;
 console.error(`Ignoring invalid stored mock data for ${key}.`);
 localStorage.removeItem(key);
 return fallback;
}
function notificationDateGroup(createdAt:string):'today'|'previous'{
 const date=new Date(createdAt);
 return Number.isNaN(date.getTime())||date.toDateString()!==new Date().toDateString()?'previous':'today';
}
function getNotificationRelativeTime(createdAt:string):{key:string;count?:number}{
 const timestamp=Date.parse(createdAt);
 if(Number.isNaN(timestamp))return {key:'notifications.unknownTime'};
 const elapsedSeconds=Math.max(0,Math.floor((Date.now()-timestamp)/1000));
 if(elapsedSeconds<60)return {key:'qa01.time.justNow'};
 const minutes=Math.floor(elapsedSeconds/60);
 if(minutes<60)return {key:'qa01.time.minutesAgo',count:minutes};
 const hours=Math.floor(minutes/60);
 if(hours<24)return {key:'qa01.time.hoursAgo',count:hours};
 return {key:'qa01.time.daysAgo',count:Math.floor(hours/24)};
}
function App(){
 const {t}=useTranslation();
 const authBootstrapRef=useRef<ReturnType<typeof readInitialAuth>|null>(null);
 if(authBootstrapRef.current===null)authBootstrapRef.current=readInitialAuth();
 const authBootstrap=authBootstrapRef.current;
 const [authState,setAuthState]=useState<AuthState|null>(()=>authBootstrap.session?{...authBootstrap.session,user:null}:null);
 const [authRestoring,setAuthRestoring]=useState(Boolean(authState));
 const [authRestoreError,setAuthRestoreError]=useState<ApiErrorCode|null>(null);
 const [authError,setAuthError]=useState<ApiErrorCode|null>(authBootstrap.error);
 const [forceLoginRedirect,setForceLoginRedirect]=useState(false);
 const [session,setSession]=useState<Session|null>(null);
 const [onboardingLang,setOnboardingLang]=useState<Language>(()=>authBootstrap.session?.onboardingLanguage??supportedLanguages.find(language=>language===i18n.language)??'ko');
 const [onboardingRole,setOnboardingRole]=useState<Role>(()=>authBootstrap.session?.onboardingRole??'exchange');
 const [authPending,setAuthPending]=useState(false);
 const [onboardingPending,setOnboardingPending]=useState(false);
 const [onboardingError,setOnboardingError]=useState<ApiErrorCode|null>(null);
 const [languageSaving,setLanguageSaving]=useState(false);
 const [languageError,setLanguageError]=useState<string|null>(null);
 const languageRequest=useRef(0);
 const languageSavingRef=useRef(false);
 const [questions,setQuestions]=useState<Question[]>(()=>readStoredArray(QUESTIONS_STORAGE_KEY,isStoredQuestion,initialQuestions));
 const [deleteNotice,setDeleteNotice]=useState<{target:'question'|'answer';id:number}|null>(null);
 const [ownedQuestionDraft,setOwnedQuestionDraft]=useState<OwnedQuestionDraft|null>(null);
 const questionDraftOwner=authState?.user?JSON.stringify([authState.source,authState.user.id===undefined?`token:${authState.accessToken}`:`id:${authState.user.id}`]):null;
 const questionDraftUserId=authState?.user?.id;
 const questionDraftRecoverable=typeof questionDraftUserId==='string'?Boolean(questionDraftUserId.trim()):typeof questionDraftUserId==='number'&&Number.isSafeInteger(questionDraftUserId)&&questionDraftUserId>0;
 const newQuestionDraft=ownedQuestionDraft?.owner===questionDraftOwner?ownedQuestionDraft.draft:emptyQuestionDraft();
 const [questionSubmitting,setQuestionSubmitting]=useState(false);
 const questionSubmittingRef=useRef(false);
 const [answerDrafts,setAnswerDrafts]=useState<Record<string,string>>({});
 const [questionEditDrafts,setQuestionEditDrafts]=useState<Record<string,QuestionDraft>>({});
 const [answerEditDrafts,setAnswerEditDrafts]=useState<Record<string,string>>({});
 const [commentDrafts,setCommentDrafts]=useState<Record<string,ServerCommentState>>({});
 const [answerSubmitting,setAnswerSubmitting]=useState(false);
 const answerSubmittingRef=useRef(false);
 const [chatbotDraft,setChatbotDraft]=useState('');
 const [chatbotMessages,setChatbotMessages]=useState<ChatbotMessage[]>([]);
 const [selectedChatbotLanguage,setSelectedChatbotLanguage]=useState<ChatbotLanguage|null>(null);
 const [chatbotSending,setChatbotSending]=useState(false);
 const chatbotSendingRef=useRef(false);
 const chatbotSessionRef=useRef(0);
 const nextChatbotMessageId=useRef(0);
 const [basket,setBasket]=useState<Course[]>([]);
 const [notifications,setNotifications]=useState<AnswerNotification[]>(()=>readStoredArray(NOTIFICATIONS_STORAGE_KEY,isStoredNotification,[]));
 const nextAnswerId=useRef(0);
 const deleteNoticeSequence=useRef(0);
 const navigate=useNavigate();
 const location=useLocation();
 const authAttemptRef=useRef(false);
 const restorePromiseRef=useRef<Promise<ApiUser>|null>(null);
 const initialAuthRef=useRef(authState);
 const restoreStartedRef=useRef(false);
 useEffect(()=>{localStorage.setItem(QUESTIONS_STORAGE_KEY,JSON.stringify(questions))},[questions]);
 useEffect(()=>{localStorage.setItem(NOTIFICATIONS_STORAGE_KEY,JSON.stringify(notifications))},[notifications]);
 useEffect(()=>{
  if(questionDraftOwner!==null)setOwnedQuestionDraft(current=>current&&current.owner!==questionDraftOwner?null:current);
 },[questionDraftOwner]);
 useEffect(()=>{
  if(!deleteNotice)return;
  const timer=window.setTimeout(()=>setDeleteNotice(null),2600);
  return ()=>window.clearTimeout(timer);
 },[deleteNotice]);
 const clearAuthAndRedirect=useCallback((reason:'unauthorized'|'logout')=>{
  languageRequest.current++;
  languageSavingRef.current=false;
  setLanguageSaving(false);
  setLanguageError(null);
  setOwnedQuestionDraft(current=>reason==='unauthorized'&&current?.recoverable?current:null);
  if(reason==='logout'){setAnswerDrafts({});setQuestionEditDrafts({});setAnswerEditDrafts({});setCommentDrafts({})}
  chatbotSessionRef.current++;
  chatbotSendingRef.current=false;
  setChatbotSending(false);
  setChatbotMessages([]);
  setChatbotDraft('');
  setSelectedChatbotLanguage(null);
  let nextError:ApiErrorCode|null=reason==='unauthorized'?'unauthorized':null;
  try{
   clearStoredAuthSession();
  }catch{
   nextError='storage';
  }
  disableGoogleAutoSelect();
  setAuthState(null);
  setSession(null);
  setAuthPending(false);
  setOnboardingPending(false);
  setAuthRestoreError(null);
  setOnboardingError(null);
  setForceLoginRedirect(true);
  setAuthError(nextError);
  navigate('/login',{replace:true});
 },[navigate]);
 const restoreAuth=useCallback(async(stored:AuthState)=>{
  setAuthRestoring(true);
  setAuthRestoreError(null);
  try{
   const user=await (restorePromiseRef.current??=getCurrentUser(stored.accessToken));
   const nextState:AuthState={...stored,user,languagePreference:undefined};
   persistAuthSession(storedAuthFromState(nextState));
   setAuthState(nextState);
   const needsOnboarding=requiresOnboarding(user,nextState.isNewUser);
   const language=user.language??nextState.onboardingLanguage??supportedLanguages.find(option=>option===i18n.language)??'ko';
   setOnboardingRole(user.role??nextState.onboardingRole??'exchange');
   setOnboardingLang(language);
   setAuthError(null);
   if(needsOnboarding){
    setSession(null);
    void i18n.changeLanguage(language);
    if(location.pathname!=='/welcome'&&location.pathname!=='/role')navigate('/welcome',{replace:true});
   }else{
    const restoredSession=sessionFromApiUser(user,nextState.source);
    setSession(restoredSession);
    setOnboardingRole(restoredSession.role);
    setOnboardingLang(restoredSession.language);
    void i18n.changeLanguage(restoredSession.language);
    if(['/welcome','/role','/login','/dev/login'].includes(location.pathname))navigate('/',{replace:true});
   }
  }catch(error){
   restorePromiseRef.current=null;
   const code=getApiErrorCode(error);
   if(code==='unauthorized')clearAuthAndRedirect('unauthorized');
   else setAuthRestoreError(code);
  }finally{
   setAuthRestoring(false);
  }
 },[clearAuthAndRedirect,location.pathname,navigate]);
 useEffect(()=>{
  if(!initialAuthRef.current||restoreStartedRef.current)return;
  restoreStartedRef.current=true;
  void restoreAuth(initialAuthRef.current);
 },[restoreAuth]);
 const changeLanguage=(language:Language)=>{
  setOnboardingLang(language);
  setSession(current=>current?{...current,language}:current);
  void i18n.changeLanguage(language);
  if(!authState?.user)return;
  const nextState:AuthState=requiresOnboarding(authState.user,authState.isNewUser)
   ?{...authState,onboardingLanguage:language}
   :{...authState,languagePreference:language};
  setAuthState(nextState);
  try{
   persistAuthSession(storedAuthFromState(nextState));
   setAuthError(null);
  }catch(error){
   setAuthError(getApiErrorCode(error));
  }
 };
 const applyServerProfile=useCallback((user:ApiUser)=>{
  if(!hasOnboardingDetails(user))throw new ApiError('invalid_response');
  const {name,email,role,language,id}=user;
  setAuthState(current=>current?{...current,user,languagePreference:undefined}:current);
  setSession(current=>current?{...current,name,email,role,language,userId:id===undefined?name.trim().toLowerCase():String(id)}:current);
  setOnboardingLang(language);
  void i18n.changeLanguage(language);
 },[]);
 const changeServerLanguage=async(language:Language):Promise<boolean>=>{
  if(!authState||!session||languageSavingRef.current)return false;
  if(language===session.language){setLanguageError(null);return true}
  const requestId=++languageRequest.current;
  languageSavingRef.current=true;
  setLanguageSaving(true);
  setLanguageError(null);
  try{
   const user=await updateUserLanguage(authState.accessToken,language);
   if(requestId!==languageRequest.current)return false;
   applyServerProfile(user);
   try{persistAuthSession(storedAuthFromState({...authState,user,languagePreference:undefined}));setAuthError(null)}
   catch(error){setAuthError(getApiErrorCode(error))}
   return true;
  }catch(error){
   if(requestId!==languageRequest.current)return false;
   if(error instanceof ApiError&&error.code==='unauthorized'){clearAuthAndRedirect('unauthorized');return false}
   console.error('Unable to update language.',error);
   setLanguageError('myPage.languageError');
   return false;
  }finally{
   if(requestId===languageRequest.current){languageSavingRef.current=false;setLanguageSaving(false)}
  }
 };
 const changeRole=(nextRole:Role)=>{
  setOnboardingRole(nextRole);
  if(!authState?.user||!requiresOnboarding(authState.user,authState.isNewUser))return;
  const nextState:AuthState={...authState,onboardingRole:nextRole};
  setAuthState(nextState);
  try{
   persistAuthSession(storedAuthFromState(nextState));
   setAuthError(null);
  }catch(error){
   setAuthError(getApiErrorCode(error));
  }
 };
 const completeAuthentication=useCallback((result:AuthResult,source:AuthSource)=>{
  const needsOnboarding=requiresOnboarding(result.user,result.isNewUser);
  const nextState:AuthState={
   ...result,
   source,
   user:result.user,
   onboardingRole:needsOnboarding?result.user.role??onboardingRole:undefined,
   onboardingLanguage:needsOnboarding?result.user.language??onboardingLang:undefined,
   languagePreference:undefined
  };
  persistAuthSession(storedAuthFromState(nextState));
  setAuthState(nextState);
  setAuthError(null);
  setAuthRestoreError(null);
  setForceLoginRedirect(false);
  setOnboardingError(null);
  if(needsOnboarding){
   const language=nextState.onboardingLanguage??onboardingLang;
   setSession(null);
   setOnboardingRole(nextState.onboardingRole??onboardingRole);
   setOnboardingLang(language);
   void i18n.changeLanguage(language);
   navigate('/welcome');
   return;
  }
  const authenticatedSession=sessionFromApiUser(result.user,source);
  setSession(authenticatedSession);
  setOnboardingRole(authenticatedSession.role);
  setOnboardingLang(authenticatedSession.language);
  void i18n.changeLanguage(authenticatedSession.language);
  navigate('/');
 },[navigate,onboardingLang,onboardingRole]);
 const loginWithGoogle=useCallback(async(credential:string)=>{
  if(authAttemptRef.current)return;
  authAttemptRef.current=true;
  setAuthPending(true);
  setAuthError(null);
  try{
   const result=await googleLoginAndGetCurrentUser(credential);
   completeAuthentication(result,'google');
  }catch(error){
   const code=getApiErrorCode(error);
   if(code==='unauthorized')clearAuthAndRedirect('unauthorized');
   else setAuthError(code);
  }finally{
   authAttemptRef.current=false;
   setAuthPending(false);
  }
 },[clearAuthAndRedirect,completeAuthentication]);
 const loginWithDevApi=useCallback(async()=>{
  if(!import.meta.env.DEV||authAttemptRef.current)return;
  authAttemptRef.current=true;
  setAuthPending(true);
  setAuthError(null);
  try{
   const result=await devLoginAndGetCurrentUser({name:onboardingRole==='local'?'성신':'An',role:onboardingRole,language:onboardingLang});
   completeAuthentication(result,'dev');
  }catch(error){
   const code=getApiErrorCode(error);
   if(code==='unauthorized')clearAuthAndRedirect('unauthorized');
   else setAuthError(code);
  }finally{
   authAttemptRef.current=false;
   setAuthPending(false);
  }
 },[clearAuthAndRedirect,completeAuthentication,onboardingLang,onboardingRole]);
 const finishOnboarding=useCallback(async()=>{
  if(!authState?.user||authAttemptRef.current)return;
  authAttemptRef.current=true;
  setOnboardingPending(true);
  setOnboardingError(null);
  try{
   let user=authState.user;
   if(user.role===null){
    user=await completeOnboarding(authState.accessToken,{role:onboardingRole,language:onboardingLang});
   }else if(user.language===null){
    throw new ApiError('invalid_response');
   }
   if(!hasOnboardingDetails(user))throw new ApiError('invalid_response');
   const nextState:AuthState={
    ...authState,
    isNewUser:false,
    user,
    onboardingRole:undefined,
    onboardingLanguage:undefined,
    languagePreference:undefined
   };
   persistAuthSession(storedAuthFromState(nextState));
   setAuthState(nextState);
   setSession(sessionFromApiUser(user,nextState.source));
   setForceLoginRedirect(false);
   setOnboardingRole(user.role);
   setOnboardingLang(user.language);
   setAuthError(null);
   void i18n.changeLanguage(user.language);
   navigate('/');
  }catch(error){
   const code=getApiErrorCode(error);
   if(code==='unauthorized')clearAuthAndRedirect('unauthorized');
   else setOnboardingError(code);
  }finally{
   authAttemptRef.current=false;
   setOnboardingPending(false);
  }
 },[authState,clearAuthAndRedirect,navigate,onboardingLang,onboardingRole]);
 const logout=useCallback(()=>clearAuthAndRedirect('logout'),[clearAuthAndRedirect]);
 const retryAuthRestore=()=>{if(authState)void restoreAuth(authState)};
 const homeActive=Boolean(session&&location.pathname==='/');
 const myActive=Boolean(session&&location.pathname==='/my');
 const myActivityActive=Boolean(session&&location.pathname==='/my/activity');
 const myLanguageActive=Boolean(session&&location.pathname==='/my/language');
 const notificationsActive=Boolean(session&&location.pathname==='/notifications');
 const libraryActive=Boolean(session&&location.pathname.startsWith('/library'));
 const libraryRulesActive=Boolean(session&&location.pathname==='/library/rules');
 const librarySeatGuideActive=Boolean(session&&location.pathname==='/library/seat-guide');
 const on01Active=Boolean(!session&&location.pathname==='/welcome');
 const on02Active=Boolean(!session&&location.pathname==='/role');
 const on03Active=Boolean(!session&&location.pathname==='/login');
 const qa01Active=Boolean(session&&(location.pathname==='/qna'||location.pathname==='/qna/search'));
 const qa03Active=Boolean(session&&(location.pathname==='/qna/new'||/^\/qna\/(?:mock\/)?\d+\/edit$/.test(location.pathname)));
 const qa02StudentActive=Boolean(session?.role==='local'&&/^\/qna\/(?:mock\/)?\d+$/.test(location.pathname));
 const qa02ExchangeActive=Boolean(session?.role==='exchange'&&/^\/qna\/(?:mock\/)?\d+$/.test(location.pathname));
 const qa04StudentActive=Boolean(session&&/^\/qna\/(?:mock\/)?\d+\/answer(?:\/\d+\/edit)?$/.test(location.pathname));
 const chatbotActive=Boolean(session&&location.pathname.startsWith('/chatbot'));
 const chatbotLanguage:ChatbotLanguage|null=session?.language==='ko'||session?.language==='en'?session.language:selectedChatbotLanguage;
 useEffect(()=>{setSelectedChatbotLanguage(null)},[chatbotActive,session?.language,session?.userId]);
 const role=session?.role??'exchange';
 const userNotifications=session?notifications.filter(notification=>notification.recipientId===sessionUserId(session)):[];
 const activeNotification=userNotifications.find(notification=>!notification.isRead&&questions.some(question=>question.id===notification.questionId));
 const ownsCurrentRecord=(author:string,authorId:string|undefined)=>session?ownsMockRecord(author,authorId,session):false;
 const submitQuestion=async(input:CreateQuestionInput)=>{
  if(questionSubmittingRef.current)throw new Error('Question submission already in progress.');
  if(!authState)throw new ApiError('unauthorized');
  questionSubmittingRef.current=true;
  setQuestionSubmitting(true);
  try{
   const result=await createQuestion(authState.accessToken,input);
   setOwnedQuestionDraft(current=>current?.owner===questionDraftOwner?null:current);
   return result;
  }finally{
   questionSubmittingRef.current=false;
   setQuestionSubmitting(false);
  }
 };
 const submitServerAnswer=async(questionId:number,body:string)=>{
  if(answerSubmittingRef.current)throw new Error('Answer submission already in progress.');
  if(!authState||!session)throw new ApiError('unauthorized');
  const draftKey=`${sessionUserId(session)}:${questionId}`;
  answerSubmittingRef.current=true;
  setAnswerSubmitting(true);
  try{
   await createQuestionAnswer(authState.accessToken,questionId,body);
   setAnswerDrafts(previous=>{const next={...previous};delete next[draftKey];return next});
  }finally{
   answerSubmittingRef.current=false;
   setAnswerSubmitting(false);
  }
 };
 const addAnswer=(qid:number,text:string)=>{
  const question=questions.find(item=>item.id===qid);
  if(!question){console.error(`Cannot add an answer to missing question ${qid}.`);return}
  const authorName=identity(session!);
  const authorId=sessionUserId(session!);
  const answerId=Math.max(Date.now(),nextAnswerId.current+1);
  nextAnswerId.current=answerId;
  const answer={id:answerId,author:authorName,authorId,sourceLanguage:'ko' as const,text,translation:text,translationStatus:'pending' as const,likes:0};
  setQuestions(prev=>prev.map(item=>item.id===qid?{...item,answers:[...item.answers,answer]}:item));
  const recipientId=question.authorId??mockUserId(question.author);
  if(question.author.trim()&&recipientId!==authorId){
   const notification:AnswerNotification={id:`${qid}:${answerId}`,questionId:qid,answerId,recipientId,authorId,authorName,authorRole:session!.role,createdAt:new Date().toISOString(),isRead:false};
   setNotifications(prev=>prev.some(item=>item.id===notification.id)?prev:[notification,...prev]);
  }
 };
 const markNotificationRead=(id:string)=>setNotifications(prev=>prev.map(notification=>notification.id===id?{...notification,isRead:true}:notification));
 const adopt=(qid:number,aid:number)=>setQuestions(prev=>prev.map(q=>q.id!==qid||q.acceptedId!==undefined||!q.answers.some(answer=>answer.id===aid)?q:{...q,acceptedId:aid}));
 const like=(qid:number,aid?:number)=>setQuestions(prev=>prev.map(q=>q.id!==qid?q:aid?{...q,answers:q.answers.map(a=>a.id===aid?{...a,likes:a.likes+1}:a)}:{...q,likes:q.likes+1}));
 const showDeleteNotice=(target:'question'|'answer')=>setDeleteNotice({target,id:++deleteNoticeSequence.current});
 const deleteQuestion=(qid:number):boolean=>{
  if(!session)return false;
  const question=questions.find(item=>item.id===qid);
  if(!question||!ownsMockRecord(question.author,question.authorId,session)||question.acceptedId!==undefined)return false;
  setQuestions(previous=>previous.filter(item=>item.id!==qid));
  setNotifications(previous=>previous.filter(notification=>notification.questionId!==qid));
  showDeleteNotice('question');
  navigate('/qna');
  return true;
 };
 const deleteAnswer=(qid:number,aid:number):boolean=>{
  if(!session)return false;
  const question=questions.find(item=>item.id===qid);
  const answer=question?.answers.find(item=>item.id===aid);
  if(!question||!answer||!ownsMockRecord(answer.author,answer.authorId,session)||question.acceptedId===aid)return false;
  setQuestions(previous=>previous.map(item=>item.id!==qid?item:{...item,answers:item.answers.filter(candidate=>candidate.id!==aid)}));
  setNotifications(previous=>previous.filter(notification=>notification.questionId!==qid||notification.answerId!==aid));
  showDeleteNotice('answer');
  return true;
 };
 const updateQuestionContent=(qid:number,draft:QuestionDraft,translation:QuestionTranslationResult):boolean=>{
  if(!session)return false;
  const question=questions.find(item=>item.id===qid);
  if(!question||!ownsMockRecord(question.author,question.authorId,session)||question.acceptedId!==undefined||!draft.title.trim()||draft.title.length>80||draft.body.trim().length<30)return false;
  const pending=translation.status==='pending'||translation.status==='unsupported';
  setQuestions(previous=>previous.map(item=>item.id!==qid?item:{...item,...draft,sourceLanguage:item.sourceLanguage??session.language,translation:pending?draft.title:translation.title,bodyTranslation:pending?draft.body:translation.body,translationStatus:pending?'pending':'ready',translationStale:false}));
  return true;
 };
 const updateAnswerContent=(qid:number,aid:number,text:string):boolean=>{
  if(!session)return false;
  const question=questions.find(item=>item.id===qid);
  const answer=question?.answers.find(item=>item.id===aid);
  if(!question||!answer||!ownsMockRecord(answer.author,answer.authorId,session)||question.acceptedId===aid||text.trim().length<10)return false;
  setQuestions(previous=>previous.map(item=>item.id!==qid?item:{...item,answers:item.answers.map(candidate=>candidate.id!==aid?candidate:{...candidate,text,translation:text,sourceLanguage:candidate.sourceLanguage??'ko',translationStale:false,translationStatus:'pending'})}));
  return true;
 };
 const createChatbotMessage=(message:Omit<ChatbotMessage,'id'>):ChatbotMessage=>({id:++nextChatbotMessageId.current,...message});
 const updateChatbotResponse=(message:Omit<ChatbotMessage,'id'>,replaceMessageId?:number)=>{
  if(replaceMessageId===undefined){
   const assistantMessage=createChatbotMessage(message);
   setChatbotMessages(previous=>[...previous,assistantMessage]);
   return;
  }
  setChatbotMessages(previous=>previous.map(existing=>existing.id===replaceMessageId?{...message,id:existing.id}:existing));
 };
 const requestChatbotReply=async(question:string,language:ChatbotLanguage,accessToken:string,requestMessageId:number,history:ChatbotHistoryMessage[],replaceMessageId?:number)=>{
  if(chatbotSendingRef.current)return;
  const requestSession=chatbotSessionRef.current;
  chatbotSendingRef.current=true;
  setChatbotSending(true);
  try{
   const response=await sendChatbotMessage(accessToken,{message:question,language,history});
   if(requestSession!==chatbotSessionRef.current)return;
   const assistantMessage:Omit<ChatbotMessage,'id'>=response.status==='answered'
    ?{role:'assistant',text:response.answer,status:'answer',requestText:question,requestMessageId,sources:response.sources}
    :{role:'assistant',text:response.answer,status:'unanswerable',requestText:question,requestMessageId};
   updateChatbotResponse(assistantMessage,replaceMessageId);
  }catch(error){
   if(requestSession!==chatbotSessionRef.current)return;
   console.error('Unable to load chatbot response.',error);
   updateChatbotResponse({role:'assistant',text:'',status:'error',requestText:question,requestMessageId},replaceMessageId);
  }finally{
   if(requestSession===chatbotSessionRef.current){
    chatbotSendingRef.current=false;
    setChatbotSending(false);
   }
  }
 };
 const submitChatbotQuestion=async(value:string)=>{
  const question=value.trim();
  if(!session||!authState||!chatbotLanguage||!question||question.length>300||chatbotSendingRef.current)return;
  setChatbotDraft('');
  const userMessage=createChatbotMessage({role:'user',text:question});
  setChatbotMessages(previous=>[...previous,userMessage]);
  if(location.pathname!=='/chatbot/conversation')navigate('/chatbot/conversation');
  await requestChatbotReply(question,chatbotLanguage,authState.accessToken,userMessage.id,chatbotHistory(chatbotMessages));
 };
 const retryChatbotQuestion=async(messageId:number)=>{
  const failedMessage=chatbotMessages.find(message=>message.id===messageId&&message.role==='assistant'&&message.status==='error');
  if(!session||!authState||!chatbotLanguage||!failedMessage?.requestText||failedMessage.requestMessageId===undefined)return;
  const questionIndex=chatbotMessages.findIndex(message=>message.id===failedMessage.requestMessageId);
  if(questionIndex<0)return;
  await requestChatbotReply(failedMessage.requestText,chatbotLanguage,authState.accessToken,failedMessage.requestMessageId,chatbotHistory(chatbotMessages.slice(0,questionIndex)),messageId);
 };
 const askQuestionInQna=(question:string,choice?:'keep'|'replace'):boolean=>{
  if(session?.role!=='exchange'||authState?.user?.role!=='exchange'||!questionDraftOwner){
   navigate('/qna');
   return false;
  }
  const draft=ownedQuestionDraft?.owner===questionDraftOwner?ownedQuestionDraft.draft:emptyQuestionDraft();
  if(!choice&&(draft.title.length>0||draft.body.length>0))return true;
  if(choice!=='keep')setOwnedQuestionDraft({owner:questionDraftOwner,recoverable:questionDraftRecoverable,draft:{...draft,title:question.length<=80?question:'',body:question}});
  navigate('/qna/new');
  return false;
 };
 return <div className={`app-shell${homeActive?' home-shell':''}${myActive?' my-shell':''}${myActivityActive?' my02-shell':''}${myLanguageActive?' my03-shell':''}${notificationsActive?' hm02-shell':''}${libraryActive&&!libraryRulesActive&&!librarySeatGuideActive?' lb01-shell':''}${libraryRulesActive?' lb02-shell':''}${librarySeatGuideActive?' lb03-shell':''}${on01Active?' on01-shell':''}${on02Active?' on02-shell':''}${on03Active?' on03-shell':''}${qa01Active?' qa01-shell':''}${qa03Active?' qa03-shell':''}${qa02StudentActive?' qa02-student-shell':''}${qa02ExchangeActive?' qa02-exchange-shell':''}${qa04StudentActive?' qa04-student-shell':''}${chatbotActive?' cb01-shell':''}`}>
  {authRestoring
   ?<AuthLoading/>
   :authRestoreError
    ?<AuthRestoreError error={authRestoreError} onRetry={retryAuthRestore} onLogout={logout}/>
    :<>
     <Routes>
      <Route path="/welcome" element={session?<Navigate to="/" replace/>:<LanguageSelectionPage language={onboardingLang} onLanguageChange={changeLanguage} onNext={()=>navigate('/role')}/>}/>
      <Route path="/role" element={session?<Navigate to="/" replace/>:<RoleSelectionPage role={onboardingRole} onRoleChange={changeRole} onNext={authState?.user&&requiresOnboarding(authState.user,authState.isNewUser)?finishOnboarding:()=>navigate('/login')} locked={Boolean(authState?.user?.role)} pending={onboardingPending} error={onboardingError}/>}/>
      <Route path="/login" element={session?<Navigate to="/" replace/>:<GoogleLoginPage language={onboardingLang} pending={authPending} error={authError} onCredential={loginWithGoogle} onError={setAuthError} onDismissError={()=>setAuthError(null)}/>}/>
      <Route path="/dev/login" element={import.meta.env.DEV?<DevLoginPage role={onboardingRole} language={onboardingLang} onRoleChange={changeRole} onLanguageChange={changeLanguage} onLogin={loginWithDevApi} pending={authPending} error={authError}/>:<Navigate to={session?'/':'/welcome'} replace/>}/>
      {import.meta.env.DEV?<><Route path="/qna/mock/:id/edit" element={session?<QuestionEditPage questions={questions} canEditQuestion={question=>ownsCurrentRecord(question.author,question.authorId)} language={session.language} userName={identity(session)} onUpdateQuestion={updateQuestionContent}/>:<WelcomeRedirect to={forceLoginRedirect?'/login':'/welcome'}/>}/>
      <Route path="/qna/mock/:id/answer/:answerId/edit" element={session?<StudentAnswerPage questions={questions} onAnswer={addAnswer} onUpdateAnswer={updateAnswerContent} user={identity(session)} isSameUser={(author,_user,authorId)=>ownsCurrentRecord(author,authorId)} language={session.language}/>:<WelcomeRedirect to={forceLoginRedirect?'/login':'/welcome'}/>}/></>:<Route path="/qna/mock/*" element={<Navigate to="/qna" replace/>}/>}
      <Route path="/library/seat-guide" element={session?<LibrarySeatGuidePage/>:<WelcomeRedirect to={forceLoginRedirect?'/login':'/welcome'}/>}/>
      <Route path="*" element={session?<><Routes>
       <Route path="/" element={<HomePage key={session.language} accessToken={authState?.accessToken} language={session.language} onUnauthorized={clearAuthAndRedirect}/>}/>
       <Route path="/notifications" element={authState?<Notifications accessToken={authState.accessToken} language={session.language} role={session.role} onUnauthorized={clearAuthAndRedirect}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/search" element={<Navigate to="/qna/search" replace/>}/>
       <Route path="/qna" element={authState?<ServerQuestionList key="list" accessToken={authState.accessToken} language={session.language} role={role} onUnauthorized={clearAuthAndRedirect}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/qna/search" element={authState?<ServerQuestionList key="search" search accessToken={authState.accessToken} language={session.language} role={role} onUnauthorized={clearAuthAndRedirect}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/qna/mock" element={<QnaPage questions={questions} role={role} notification={activeNotification} onNotificationRead={markNotificationRead}/>}/>
       <Route path="/qna/mock/search" element={<SearchPage questions={questions} role={role}/>}/>
       <Route path="/qna/new" element={authState?.user?.role==='exchange'&&session.role==='exchange'&&questionDraftOwner?<NewQuestion key={questionDraftOwner} draft={newQuestionDraft} onDraftChange={draft=>setOwnedQuestionDraft({owner:questionDraftOwner,recoverable:questionDraftRecoverable,draft})} language={session.language} userName={identity(session)} accessToken={authState.accessToken} submitting={questionSubmitting} onUnauthorized={clearAuthAndRedirect} onCreate={submitQuestion}/>:<Navigate to="/qna" replace/>}/>
       <Route path="/qna/mock/:id/answer" element={role==='local'?<StudentAnswerPage questions={questions} onAnswer={addAnswer} language={session.language}/>:<Navigate to="/qna" replace/>}/>
       <Route path="/qna/mock/:id" element={role==='local'
        ?<StudentQnaDetail questions={questions} language={session.language} user={identity(session)} isSameUser={(author,authorId)=>ownsCurrentRecord(author,authorId)} onDeleteQuestion={deleteQuestion} onDeleteAnswer={deleteAnswer}/>
        :<ForeignQnaDetail questions={questions} language={session.language} onAdopt={adopt} onLike={like} user={identity(session)} isSameUser={(author,_user,authorId)=>ownsCurrentRecord(author,authorId)} onDeleteQuestion={deleteQuestion} onDeleteAnswer={deleteAnswer}/>}/>
       <Route path="/qna/:id/answer" element={role==='local'&&authState?<ServerAnswerPage key={`${location.pathname}:${session.language}`} accessToken={authState.accessToken} language={session.language} onUnauthorized={clearAuthAndRedirect} drafts={answerDrafts} draftScope={sessionUserId(session)} onDraftChange={(questionId,value)=>setAnswerDrafts(previous=>({...previous,[`${sessionUserId(session)}:${questionId}`]:value}))} onSubmit={submitServerAnswer} submitting={answerSubmitting}/>:<Navigate to="/qna" replace/>}/>
       <Route path="/qna/:id/edit" element={authState?<ServerQuestionEditPage key={`${location.pathname}:${session.language}`} accessToken={authState.accessToken} language={session.language} userName={identity(session)} onUnauthorized={clearAuthAndRedirect} drafts={questionEditDrafts} draftScope={sessionUserId(session)} setDrafts={setQuestionEditDrafts}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/qna/:id/answer/:answerId/edit" element={authState?<ServerAnswerEditRoute key={`${location.pathname}:${session.language}`} accessToken={authState.accessToken} language={session.language} userId={authState.user?.id} onUnauthorized={clearAuthAndRedirect} drafts={answerEditDrafts} draftScope={sessionUserId(session)} setDrafts={setAnswerEditDrafts}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/qna/:id" element={authState?<ServerQuestionDetail key={`${location.pathname}:${session.language}`} accessToken={authState.accessToken} language={session.language} role={role} userId={authState.user?.id} commentDrafts={commentDrafts} draftScope={sessionUserId(session)} onCommentDraftChange={(answerId,update)=>setCommentDrafts(previous=>{const key=`${sessionUserId(session)}:${answerId}`;return {...previous,[key]:update(previous[key]??{draft:'',submission:null})}})} onUnauthorized={clearAuthAndRedirect}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/course/*" element={<CoursePractice basket={basket} setBasket={setBasket}/>}/>
       <Route path="/library/rules" element={<LibraryRulesPage/>}/>
       <Route path="/library/*" element={<LibraryPage/>}/>
       <Route path="/my/activity" element={authState?<MyActivityPage session={session} accessToken={authState.accessToken} onUnauthorized={clearAuthAndRedirect}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/my/language" element={<MyLanguageSettingsPage language={session.language} onLanguageChange={changeServerLanguage} saving={languageSaving} error={languageError} accessToken={authState?.accessToken} onUnauthorized={clearAuthAndRedirect}/>}/>
       <Route path="/my" element={authState?<MyPage session={session} accessToken={authState.accessToken} onProfile={applyServerProfile} onUnauthorized={clearAuthAndRedirect} onLogout={logout} error={authError}/>:<WelcomeRedirect to="/login"/>}/>
       <Route path="/chatbot" element={<ChatbotStartPage value={chatbotDraft} userName={identity(session)} language={chatbotLanguage} sending={chatbotSending} onSelectLanguage={setSelectedChatbotLanguage} onChange={setChatbotDraft} onSubmit={submitChatbotQuestion}/>}/>
       <Route path="/chatbot/conversation" element={chatbotMessages.length&&chatbotLanguage?<ChatbotConversationPage messages={chatbotMessages} role={role} value={chatbotDraft} sending={chatbotSending} onChange={setChatbotDraft} onSubmit={submitChatbotQuestion} onRetry={retryChatbotQuestion} onAskInQna={askQuestionInQna}/>:<Navigate to="/chatbot" replace/>}/>
      </Routes>{!(qa03Active||qa02StudentActive||qa02ExchangeActive||qa04StudentActive||myActivityActive||myLanguageActive||notificationsActive||libraryRulesActive||chatbotActive)&&<BottomNav/>}</>:<WelcomeRedirect to={forceLoginRedirect?'/login':'/welcome'}/>}/>
     </Routes>
     {deleteNotice&&<p key={deleteNotice.id} className="qa02-delete-success" role="status">{t(`qa02.actions.${deleteNotice.target}DeleteSuccess`)}</p>}
    </>}
 </div>;
}
function WelcomeRedirect({to='/welcome'}:{to?:string}){const nav=useNavigate();useEffect(()=>{void nav(to,{replace:true})},[nav,to]);return null}
function AuthLoading(){
 const {t}=useTranslation();
 return <main className="auth-loading"><p role="status">{t('auth.loading')}</p></main>;
}
function AuthRestoreError({error,onRetry,onLogout}:{error:ApiErrorCode;onRetry:()=>void;onLogout:()=>void}){
 const {t}=useTranslation();
 return <main className="auth-restore-error">
  <h1>{t('auth.restore.title')}</h1>
  <p role="alert">{t(`auth.errors.${error}`)}</p>
  <button type="button" onClick={onRetry}>{t('auth.restore.retry')}</button>
  <button type="button" onClick={onLogout}>{t('auth.restore.logout')}</button>
 </main>;
}
function LanguageSelectionPage({language,onLanguageChange,onNext}:{language:Language;onLanguageChange:(language:Language)=>void;onNext:()=>void}){const {t}=useTranslation();return <main className="on01-page"><div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div><div className="on01-progress"><span>1/3</span></div><section className="on01-title-group"><h1>{t('onboarding.language.titleFirst')}<br/>{t('onboarding.language.titleSecond')}</h1><p>{t('onboarding.language.descriptionFirst')}<br/>{t('onboarding.language.descriptionSecond')}</p></section><div className="on01-language-list" role="radiogroup" aria-label={t('onboarding.language.accessibilityLabel')}>{supportedLanguages.map(option=>{const selected=language===option;return <button type="button" role="radio" aria-checked={selected} className={`on01-language-card${selected?' selected':''}`} key={option} onClick={()=>onLanguageChange(option)}><span className="on01-language-copy"><strong>{languageNames[option]}</strong><span>{languageSubtitles[option]}</span></span><span className={`on01-check${selected?' selected':''}`}><img src={checkIcon} alt=""/></span></button>})}</div><button type="button" className="on01-next" onClick={onNext}>{t('common.next')}</button><div className="on01-home-indicator" aria-hidden="true"/></main>}
function RoleSelectionPage({role,onRoleChange,onNext,locked,pending,error}:{role:Role;onRoleChange:(role:Role)=>void;onNext:()=>void;locked:boolean;pending:boolean;error:ApiErrorCode|null}){
 const {t}=useTranslation();
 const options=[{id:'exchange',title:t('onboarding.role.exchange.title'),description:[t('onboarding.role.exchange.descriptionFirst'),t('onboarding.role.exchange.descriptionSecond')],icon:on02GlobeIcon},{id:'local',title:t('onboarding.role.local.title'),description:[t('onboarding.role.local.descriptionFirst'),t('onboarding.role.local.descriptionSecond')],icon:on02BookIcon}] as const;
 return <main className="on02-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="on02-content">
   <header className="on02-topbar"><Link to="/welcome" className="on02-back" aria-label={t('common.previousStep')}><img src={on02BackIcon} alt=""/></Link><span className="on02-progress">2/3</span></header>
   <section className="on02-title-group"><h1>{t('onboarding.role.title')}</h1><p>{t('onboarding.role.description')}</p></section>
   <div className="on02-role-list" role="radiogroup" aria-label={t('onboarding.role.accessibilityLabel')}>
    {options.map(option=>{
     const selected=role===option.id;
     return <button key={option.id} type="button" role="radio" aria-checked={selected} aria-disabled={locked} disabled={locked||pending} className={`on02-role-card${selected?' selected':''}`} onClick={()=>onRoleChange(option.id)}>
      <span className="on02-role-icon"><img src={option.icon} alt=""/></span><strong>{option.title}</strong><span className="on02-role-description"><span>{option.description[0]}</span><span>{option.description[1]}</span></span><span className={`on02-role-check${selected?' selected':''}`}><img src={on02CheckIcon} alt=""/></span>
     </button>;
    })}
   </div>
  </div>
  {error&&<p className="on02-auth-error" role="alert">{t(`auth.errors.${error}`)}</p>}
  <button type="button" className="on02-next" disabled={pending} onClick={onNext}>{t(pending?'auth.completingOnboarding':'common.next')}</button>
  <div className="on02-home-indicator" aria-hidden="true"/>
 </main>;
}
function GoogleLoginPage({language,pending,error,onCredential,onError,onDismissError}:{language:Language;pending:boolean;error:ApiErrorCode|null;onCredential:(credential:string)=>void|Promise<void>;onError:(error:ApiErrorCode)=>void;onDismissError:()=>void}) {
 const {t}=useTranslation();
 const [identityAttempt,setIdentityAttempt]=useState(0);
 const [retryReady,setRetryReady]=useState(false);
 const handleError=(nextError:ApiErrorCode)=>{setRetryReady(false);onError(nextError)};
 const retry=()=>{
  if(error==='google_sdk'||error==='google_not_configured')setIdentityAttempt(attempt=>attempt+1);
  setRetryReady(true);
  onDismissError();
 };
 return <main className="on02-page on03-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="on02-content">
   <header className="on02-topbar"><Link to="/role" className="on02-back" aria-label={t('common.previousStep')}><img src={on03BackIcon} alt=""/></Link><span className="on02-progress">3/3</span></header>
   <div className="on03-header-spacer" aria-hidden="true"/>
   <section className="on03-welcome">
    <img className="on03-mascot" src={on03MascotWalk} alt={t('common.mascotAlt')}/>
    <div className="on03-progress-dots" aria-hidden="true"><span/><span/><span className="active"/></div>
    <h1 className="on03-title"><span>{t('onboarding.login.greeting')}</span><span>{t('onboarding.login.title')}</span></h1>
    <div className="on03-description-spacer" aria-hidden="true"/>
    <p className="on03-description"><span>{t('onboarding.login.descriptionFirst')}</span><span>{t('onboarding.login.descriptionSecond')}</span></p>
   </section>
  </div>
  <div className="on03-login-actions">
   <GoogleIdentityButton key={identityAttempt} clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID} language={language} pending={pending} onCredential={credential=>{setRetryReady(false);return onCredential(credential)}} onError={handleError}/>
   <p className="on03-login-note">{t('onboarding.login.accountNote')}</p>
   {pending&&<p className="on03-login-status" role="status">{t('auth.loginPending')}</p>}
   {!pending&&(error==='google_cancelled'||(!error&&retryReady))&&<p className="on03-login-status" role="status">{t(error==='google_cancelled'?'auth.errors.google_cancelled':'onboarding.login.retryInstruction')}</p>}
  </div>
  <div className="on02-home-indicator" aria-hidden="true"/>
  {error&&error!=='google_cancelled'&&<GoogleLoginFailureModal error={error} onClose={onDismissError} onRetry={retry}/>}
 </main>;
}
function GoogleLoginFailureModal({error,onClose,onRetry}:{error:ApiErrorCode;onClose:()=>void;onRetry:()=>void}){
 const {t}=useTranslation();
 const dialogRef=useRef<HTMLElement>(null);
 const retryRef=useRef<HTMLButtonElement>(null);
 const closeRef=useRef(onClose);
 useEffect(()=>{closeRef.current=onClose},[onClose]);
 useEffect(()=>{
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  retryRef.current?.focus();
  const onKeyDown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();closeRef.current();return}
   if(event.key!=='Tab')return;
   const buttons=dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
   if(!buttons?.length)return;
   const first=buttons[0],last=buttons[buttons.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
  };
  document.addEventListener('keydown',onKeyDown);
  return ()=>{document.removeEventListener('keydown',onKeyDown);if(previous?.isConnected)previous.focus()};
 },[]);
 return <div className="on03-modal-overlay" onClick={onClose}>
  <section ref={dialogRef} className="on03-modal" role="alertdialog" aria-modal="true" aria-labelledby="on03-error-title" aria-describedby="on03-error-description" onClick={event=>event.stopPropagation()}>
   <button type="button" className="on03-modal-close" aria-label={t('onboarding.login.close')} onClick={onClose}><X size={18} aria-hidden="true"/></button>
   <h2 id="on03-error-title">{t('onboarding.login.failureTitle')}</h2>
   <div id="on03-error-description" className="on03-modal-description">
    <p>{t('onboarding.login.failureHint')}</p>
    <p>{t(`auth.errors.${error}`)}</p>
   </div>
   <button ref={retryRef} type="button" className="on03-modal-retry" onClick={onRetry}>{t('onboarding.login.retry')}</button>
  </section>
 </div>;
}
function DevLoginPage({role,language,onRoleChange,onLanguageChange,onLogin,pending,error}:{role:Role;language:Language;onRoleChange:(role:Role)=>void;onLanguageChange:(language:Language)=>void;onLogin:()=>Promise<void>;pending:boolean;error:ApiErrorCode|null}){
 const {t}=useTranslation();
 return <main className="dev-login-page">
  <h1>{t('devLogin.title')}</h1>
  <p>{t('devLogin.description')}</p>
  <div className="dev-login-fields">
   <label>{t('devLogin.roleLabel')}<select value={role} onChange={event=>{const value=event.currentTarget.value;if(value==='exchange'||value==='local')onRoleChange(value)}}>{(['exchange','local'] as const).map(option=><option key={option} value={option}>{t(`onboarding.role.${option}.title`)}</option>)}</select></label>
   <label>{t('devLogin.languageLabel')}<select value={language} onChange={event=>{const value=supportedLanguages.find(option=>option===event.currentTarget.value);if(value)onLanguageChange(value)}}>{supportedLanguages.map(option=><option key={option} value={option}>{languageNames[option]}</option>)}</select></label>
  </div>
  <button type="button" onClick={()=>void onLogin()} disabled={pending}>{t(pending?'devLogin.pending':'devLogin.button')}</button>
  {error&&<p className="dev-login-error" role="alert">{t(`auth.errors.${error}`)}</p>}
  <Link className="dev-login-back" to="/login">{t('devLogin.back')}</Link>
 </main>;
}
function BottomNav({inCoursePractice=false}:{inCoursePractice?:boolean}){
 const {t}=useTranslation();
 const location=useLocation();
 if(location.pathname.startsWith('/course')&&!inCoursePractice)return null;
 const tabs=[{to:'/',label:t('home.tabs.home'),icon:tabHomeIcon},{to:'/qna',label:t('home.qnaLabel'),icon:tabQnaIcon},{to:'/course',label:t('home.tabs.course'),icon:tabCourseIcon},{to:'/library',label:t('home.tabs.campus'),icon:lb01TabBookIcon},{to:'/my',label:t('home.tabs.my'),icon:tabMyIcon}] as const;
 return <nav className="bottom-nav" aria-label={t('qa01.bottomNavLabel')}>{tabs.map(tab=>{const active=isBottomTabActive(location.pathname,tab.to);return <NavLink end={tab.to==='/'} key={tab.to} to={tab.to} className={active?'active':''} aria-current={active?'page':undefined}><span className="bottom-nav-icon" aria-hidden="true" style={{maskImage:`url("${tab.icon}")`,WebkitMaskImage:`url("${tab.icon}")`}}/><span className="bottom-nav-label">{tab.label}</span></NavLink>})}</nav>;
}
function isBottomTabActive(pathname:string,to:string):boolean{return to==='/'?pathname==='/':pathname===to||pathname.startsWith(`${to}/`)}
type HomeListState={status:'loading'}|{status:'error'}|{status:'ready';questions:HomeQuestion[]};
function HomePage({accessToken,language,onUnauthorized}:{accessToken?:string;language:Language;onUnauthorized:(reason:'unauthorized')=>void}){
 const {t}=useTranslation();
 const [waiting,setWaiting]=useState<HomeListState>({status:'loading'});
 const [popular,setPopular]=useState<HomeListState>({status:'loading'});
 useEffect(()=>{
  let active=true;
  if(!accessToken){
   onUnauthorized('unauthorized');
   return ()=>{active=false};
  }
  const load=(kind:'unanswered'|'popular',setState:(state:HomeListState)=>void)=>{
   setState({status:'loading'});
   void getHomeQuestions(accessToken,language,kind).then(questions=>{
    if(active)setState({status:'ready',questions:questions.slice(0,3)});
   }).catch((error:unknown)=>{
    if(!active)return;
    if(error instanceof ApiError&&error.code==='unauthorized'){
     active=false;
     onUnauthorized('unauthorized');
     return;
    }
    console.error(`Unable to load home ${kind} questions.`,error);
    setState({status:'error'});
   });
  };
  load('unanswered',setWaiting);
  load('popular',setPopular);
  return ()=>{active=false};
 },[accessToken,language,onUnauthorized]);
 return <main className="home-page">
  <header className="home-header">
   <div className="home-status-bar" aria-hidden="true"><strong>9:41</strong><span className="home-status-icons"><span className="home-signal"><i/><i/><i/><i/></span><span className="home-battery"><i/></span></span></div>
   <div className="home-header-row"><Link to="/" className="home-brand"><img src={logoWhite} alt=""/><strong>{t('home.brand')}</strong><span className="home-brand-divider"/><span>{t('home.qnaLabel')}</span></Link><div className="home-header-actions"><Link to="/notifications" state={{notificationFrom:'/'}} aria-label={t('home.notifications')}><img src={headerBellIcon} alt=""/></Link></div></div>
  </header>
  <div className="home-main">
   <Link to="/course" className="home-banner">
    <div className="home-banner-copy"><span className="home-dday">{t('home.courseRegistration')} D-12</span><strong>{t('home.banner.titleFirst')}<br/>{t('home.banner.titleSecond')}</strong><span className="home-banner-description">{t('home.banner.description')}</span><span className="home-banner-link">{t('home.banner.action')}<img src={chevronRightIcon} alt=""/></span></div>
    <img className="home-mascot" src={mascotHappy} alt={t('common.mascotAlt')}/>
   </Link>
   <section className="home-section">
    <Link to="/qna" className="home-section-title"><h2>{t('home.waitingTitle')}</h2><img src={chevronSectionIcon} alt=""/></Link>
    <div className="home-waiting-panel"><span className="home-panel-label">{t('home.recentQuestions')}</span><HomeQuestionList state={waiting} language={language} emptyKey="home.noQuestions"/></div>
   </section>
   <section className="home-section home-popular">
    <div className="home-popular-heading"><h2>{t('home.popularTitle')}</h2><p>{t('home.popularDescription')}</p></div>
    <div className="home-popular-list"><HomeQuestionList state={popular} language={language} emptyKey="home.noPopularQuestions"/></div>
   </section>
  </div>
  <Link to="/chatbot" className="home-ai-button"><img src={chatbotIcon} alt=""/>{t('home.aiAsk')}</Link>
 </main>;
}
function HomeQuestionList({state,language,emptyKey}:{state:HomeListState;language:Language;emptyKey:string}){
 const {t}=useTranslation();
 if(state.status==='loading')return <p className="home-empty" role="status">{t('home.loadingQuestions')}</p>;
 if(state.status==='error')return <p className="home-empty" role="alert">{t('home.questionsError')}</p>;
 return state.questions.length?state.questions.map(q=><HomeQuestionCard key={q.id} q={q} language={language}/>):<p className="home-empty">{t(emptyKey)}</p>;
}
function HomeQuestionCard({q,language}:{q:HomeQuestion;language:Language}){
 const {t}=useTranslation();
 const categoryKeys:Record<string,string>={'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'};
 const category=categoryKeys[q.category]?t(categoryKeys[q.category]):q.category;
 const time=getNotificationRelativeTime(q.createdAt);
 return <Link to={`/qna/${q.id}`} className="home-question-card"><strong>{q.title}</strong><AnswerPreview preview={q.answerPreview} language={language}/><span>{category} · {t(time.key,{count:time.count})} · {t('home.repliesCount',{count:q.answerCount})}</span></Link>;
}
function SearchPage({questions,role}:{questions:Question[];role:Role}){
 const {t}=useTranslation();
 const navigate=useNavigate();
 const [term,setTerm]=useState('');
 const query=term.trim();
 const normalizedQuery=query.toLowerCase();
 const results=normalizedQuery?questions.filter(question=>[question.title,question.body,question.translation,question.bodyTranslation].some(text=>text.toLowerCase().includes(normalizedQuery))):[];
 const submitSearch=()=>{
  if(!query){navigate('/qna',{replace:true});return}
  setTerm(query);
 };
 const searchBack=()=>navigate('/qna');
 const copy=role==='exchange'?'qa01.foreign':'qa01.student';
 return <main className="qa01-page qa01-search-page">
  <Qa01Header
   titleFirst={t(`${copy}.titleFirst`)}
   titleSecond={t(`${copy}.titleSecond`)}
   description={t(`${copy}.description`)}
   searchPlaceholder={t('qa01.search.placeholder')}
   searchTerm={term}
   onSearchTermChange={setTerm}
   onSearchSubmit={submitSearch}
   onSearchBack={searchBack}
  />
  <section className="qa01-list qa01-search-list">
   {normalizedQuery?<p className="qa01-search-count">{t('qa01.search.resultCount',{term:query,count:results.length})}</p>:<p className="qa01-search-prompt">{t('qa01.search.prompt')}</p>}
   {normalizedQuery&&results.length>0&&<div className="qa01-cards">{results.map(question=><Qa01QuestionCard key={question.id} question={question} role={role}/>)}</div>}
   {normalizedQuery&&results.length===0&&<div className="qa01-search-empty"><img className="qa01-search-empty-mascot" src={qa01MascotSad} alt=""/><h2>{t('qa01.search.noResults')}</h2><p>{t('qa01.search.noResultsDescription')}</p></div>}
  </section>
  <Qa01AskButton/>
 </main>;
}
function QnaPage({questions,role,notification,onNotificationRead}:{questions:Question[];role:Role;notification?:AnswerNotification;onNotificationRead:(id:string)=>void}){
 const notificationQuestion=notification?questions.find(question=>question.id===notification.questionId):undefined;
 const bannerNotification=notificationQuestion?notification:undefined;
 return role==='exchange'?<ForeignQnaPage questions={questions} notification={bannerNotification} notificationQuestion={notificationQuestion} onNotificationRead={onNotificationRead}/>:<StudentQnaPage questions={questions} notification={bannerNotification} notificationQuestion={notificationQuestion} onNotificationRead={onNotificationRead}/>;
}
function StudentQnaPage({questions,notification,notificationQuestion,onNotificationRead}:{questions:Question[];notification?:AnswerNotification;notificationQuestion?:Question;onNotificationRead:(id:string)=>void}) {
 const {t}=useTranslation();
 const [category,setCategory]=useState('전체');
 const [answeredOnly,setAnsweredOnly]=useState(false);
 const filtered=questions.filter(q=>(category==='전체'||q.category===category)&&(!answeredOnly||q.answers.length>0));
 return <main className="qa01-page">
  <Qa01Header titleFirst={t('qa01.student.titleFirst')} titleSecond={t('qa01.student.titleSecond')} description={t('qa01.student.description')} searchPlaceholder={t('qa01.search.placeholder')}/>
  <Qa01AnswerAlertBanner notification={notification} question={notificationQuestion} onRead={onNotificationRead}/>
  <section className="qa01-list">
   <Qa01FilterControls category={category} onCategoryChange={setCategory} questionCount={filtered.length} answeredOnly={answeredOnly} onAnsweredOnlyChange={setAnsweredOnly}/>
   {filtered.length>0?<div className="qa01-cards">{filtered.map(question=><Qa01QuestionCard key={question.id} question={question} role="local"/>)}</div>:<p className="qa01-empty">{category==='전체'&&answeredOnly?t('qa01.empty.completed'):t('qa01.empty.category')}</p>}
  </section>
 </main>;
}
function Qa01Header({titleFirst,titleSecond,description,searchPlaceholder,searchTerm,onSearchTermChange,onSearchSubmit,onSearchBack}:{titleFirst:string;titleSecond:string;description:string;searchPlaceholder:string;searchTerm?:string;onSearchTermChange?:(value:string)=>void;onSearchSubmit?:()=>void;onSearchBack?:()=>void}) {
 const {t}=useTranslation();
 const location=useLocation();
 return <>
  <header className="qa01-header">
   <div className="home-status-bar" aria-hidden="true"><strong>9:41</strong><span className="home-status-icons"><span className="home-signal"><i/><i/><i/><i/></span><span className="home-battery"><i/></span></span></div>
   <div className="qa01-heading-row"><strong>{t('qa01.brand')}</strong><Link to="/notifications" state={{notificationFrom:`${location.pathname}${location.search}`}} aria-label={t('home.notifications')}><img src={qa01BellIcon} alt=""/></Link></div>
   <div className="qa01-intro"><div className="qa01-intro-copy"><h1>{titleFirst}<br/>{titleSecond}</h1><p>{description}</p></div><div className="qa01-mascot-circle"><img src={qa01MascotStudy} alt={t('common.mascotAlt')}/></div></div>
  </header>
  <div className="qa01-search-row">{searchTerm!==undefined&&onSearchTermChange?<form className="qa01-search qa01-search-form" role="search" onSubmit={event=>{event.preventDefault();onSearchSubmit?.()}}><input className="qa01-search-input" type="text" value={searchTerm} autoFocus placeholder={searchPlaceholder} aria-label={t('qa01.search.accessibilityLabel')} onChange={event=>onSearchTermChange(event.target.value)} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();onSearchBack?.()}}}/><button type="submit" className="qa01-search-submit" aria-label={t('qa01.search.submit')}><img src={qa01SearchIcon} alt=""/></button></form>:<Link to="/qna/search" className="qa01-search"><span>{searchPlaceholder}</span><img src={qa01SearchIcon} alt=""/></Link>}</div>
 </>;
}
function Qa01AnswerAlertBanner({notification,question,onRead}:{notification?:AnswerNotification;question?:Question;onRead:(id:string)=>void}){
 const {t}=useTranslation();
 if(!notification||!question)return null;
 const time=getNotificationRelativeTime(notification.createdAt);
 const answerCount=t('notifications.answerCount',{count:question.answers.length});
 return <Link to={`/qna/mock/${question.id}`} className="qa01-answer-alert" onClick={()=>onRead(notification.id)}>
  <span className="qa01-answer-alert-icon" aria-hidden="true"><MessageCircle size={22} strokeWidth={2}/></span>
  <span className="qa01-answer-alert-copy">
   <span className="qa01-answer-alert-heading"><span>{t('home.brand')}</span><time>{time.count===undefined?t(time.key):t(time.key,{count:time.count})}</time></span>
   <strong>{t('notifications.bannerTitle')}</strong>
   <span className="qa01-answer-alert-preview">{question.title} · {answerCount}</span>
  </span>
 </Link>;
}
function Qa01FilterControls({category,onCategoryChange,questionCount,answeredOnly,onAnsweredOnlyChange}:{category:string;onCategoryChange:(value:string)=>void;questionCount:number;answeredOnly:boolean;onAnsweredOnlyChange:(value:boolean)=>void}) {
 const {t}=useTranslation();
 const categories=[{value:'전체',key:'qa01.categories.all'},{value:'학사',key:'qa01.categories.academic'},{value:'생활',key:'qa01.categories.life'},{value:'수강신청',key:'qa01.categories.courseRegistration'}];
 return <>
  <div className="qa01-categories" role="tablist" aria-label={t('qa01.filter.accessibilityLabel')}>{categories.map(item=><button key={item.value} type="button" role="tab" aria-selected={category===item.value} className={`qa01-category${category===item.value?' selected':''}`} onClick={()=>onCategoryChange(item.value)}>{t(item.key)}</button>)}</div>
  <div className="qa01-filter-row"><span className="qa01-count">{t('qa01.filter.questionCount',{count:questionCount})}</span><button type="button" className="qa01-completed-filter" aria-pressed={answeredOnly} onClick={()=>onAnsweredOnlyChange(!answeredOnly)}><span className={`qa01-checkbox${answeredOnly?' selected':''}`}><img src={qa01CheckIcon} alt=""/></span><span>{t('qa01.filter.answeredOnly')}</span></button></div>
 </>;
}
function ForeignQnaPage({questions,notification,notificationQuestion,onNotificationRead}:{questions:Question[];notification?:AnswerNotification;notificationQuestion?:Question;onNotificationRead:(id:string)=>void}) {
 const {t}=useTranslation();
 const [category,setCategory]=useState('전체');
 const [answeredOnly,setAnsweredOnly]=useState(false);
 const filtered=questions.filter(q=>(category==='전체'||q.category===category)&&(!answeredOnly||q.answers.length>0));
 const isEmptyScreen=questions.length===0;
 return <main className="qa01-page">
   <Qa01Header titleFirst={t('qa01.foreign.titleFirst')} titleSecond={t('qa01.foreign.titleSecond')} description={t('qa01.foreign.description')} searchPlaceholder={t('qa01.search.placeholder')}/>
   <Qa01AnswerAlertBanner notification={notification} question={notificationQuestion} onRead={onNotificationRead}/>
  <section className="qa01-list">
   <Qa01FilterControls category={category} onCategoryChange={setCategory} questionCount={filtered.length} answeredOnly={answeredOnly} onAnsweredOnlyChange={setAnsweredOnly}/>
   {filtered.length>0?<div className="qa01-cards">{filtered.map(question=><Qa01QuestionCard key={question.id} question={question} role="exchange"/>)}</div>:isEmptyScreen?<div className="qa01-empty-state"><img className="qa01-empty-mascot" src={qa01MascotSad} alt=""/><div className="qa01-empty-spacer" aria-hidden="true"/><h2>{t('qa01.empty.title')}</h2><p>{t('qa01.empty.description')}</p><Qa01AskButton/></div>:<p className="qa01-empty">{category==='전체'&&answeredOnly?t('qa01.empty.completed'):t('qa01.empty.category')}</p>}
  </section>
  {!isEmptyScreen&&<Qa01AskButton/>}
 </main>;
}
function Qa01AskButton(){const {t}=useTranslation();return <Link to="/qna/new" className="qa01-ask-button"><img src={qa01EditIcon} alt=""/><span>{t('qa01.empty.askButton')}</span></Link>}
function Qa01QuestionCard({question,role}:{question:Question;role:Role}) {
 const {t,i18n}=useTranslation();
 const language=supportedLanguages.find(value=>value===i18n.resolvedLanguage)??'ko';
 const answer=question.answers[0];
 const targetLanguage=role==='local'?'ko':language;
 const translationPending=question.translationStatus==='pending'&&question.sourceLanguage!==targetLanguage;
 const showAiTranslation=!translationPending&&(hasQuestionTranslationForLanguage(question,targetLanguage)||(role==='exchange'&&answer!==undefined&&hasAnswerTranslationForLanguage(answer,language)));
 const questionCopy=question.sourceLanguage===targetLanguage?{title:question.title}:questionCopyForLanguage(question,targetLanguage);
 const categoryKeys:Record<string,string>={'학사':'home.categories.academic','생활':'home.categories.life','수강신청':'home.courseRegistration'};
 const category=categoryKeys[question.category]?t(categoryKeys[question.category]):question.category;
 const timeParts=question.createdAt.match(/^(\d+)(분|시간|일) 전$/);
 const createdAt=timeParts?t(`qa01.time.${timeParts[2]==='분'?'minutesAgo':timeParts[2]==='시간'?'hoursAgo':'daysAgo'}`,{count:Number(timeParts[1])}):question.createdAt==='어제'?t('qa01.time.yesterday'):question.createdAt==='방금 전'?t('qa01.time.justNow'):question.createdAt;
 return <Qa01Card to={`/qna/mock/${question.id}`} role={role} category={category} badge={translationPending?<span className="translation-pending-tag">{t('qa01.card.translationPending')}</span>:showAiTranslation&&<span className="qa01-translation-tag"><img src={qa01SparkIcon} alt=""/><span>{t('qa01.card.aiTranslation')}</span></span>} title={role==='local'?questionCopy.title:question.title} preview={answer?{kind:'answer',author:answer.author,body:role==='local'?answer.text:answerCopyForLanguage(answer,language)}:{kind:'unanswered'}} author={question.author} time={createdAt} answerCount={question.answers.length} likeCount={question.likes}/>;
}
function Qa03StatusBar(){return <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>}
function Qa03HomeIndicator(){return <div className="qa03-home-indicator" aria-hidden="true"/>}
function ServerAnswerEditRoute({accessToken,language,userId,onUnauthorized,drafts,draftScope,setDrafts}:{accessToken:string;language:Language;userId?:string|number;onUnauthorized:(reason:'unauthorized')=>void;drafts:Record<string,string>;draftScope:string;setDrafts:React.Dispatch<React.SetStateAction<Record<string,string>>>}){
 const {id,answerId}=useParams();
 const key=JSON.stringify([draftScope,id,answerId]);
 return <ServerAnswerEditPage accessToken={accessToken} language={language} userId={userId} onUnauthorized={onUnauthorized} draft={drafts[key]} onDraftInit={value=>setDrafts(previous=>Object.hasOwn(previous,key)?previous:{...previous,[key]:value})} onDraftChange={value=>setDrafts(previous=>({...previous,[key]:value}))} onSaved={()=>setDrafts(previous=>{const next={...previous};delete next[key];return next})}/>;
}
function ServerQuestionEditPage({accessToken,language,userName,onUnauthorized,drafts,draftScope,setDrafts}:{accessToken:string;language:Language;userName:string;onUnauthorized:(reason:'unauthorized')=>void;drafts:Record<string,QuestionDraft>;draftScope:string;setDrafts:React.Dispatch<React.SetStateAction<Record<string,QuestionDraft>>>}){
 const {t}=useTranslation();
 const {id}=useParams();
 const questionId=Number(id),key=JSON.stringify([draftScope,id]);
 const [state,setState]=useState<{status:'loading'}|{status:'error';message:string}|{status:'ready';sourceLanguage:Language}>({status:'loading'});
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  let active=true;
  setState({status:'loading'});
  if(!Number.isSafeInteger(questionId)||questionId<=0){setState({status:'error',message:'qnaEdit.notFound'});return ()=>{active=false}}
  void getQuestionDetail(accessToken,language,questionId).then(({question})=>{
   if(!active)return;
   if(question.isMine!==true||question.answerCount>0){setState({status:'error',message:'qnaEdit.unavailable'});return}
   if(question.category!=='학사'&&question.category!=='생활'&&question.category!=='수강신청'){setState({status:'error',message:'qnaEdit.invalid'});return}
   setDrafts(previous=>Object.hasOwn(previous,key)?previous:{...previous,[key]:{category:question.category,title:question.original.title,body:question.original.body}});
   setState({status:'ready',sourceLanguage:question.sourceLanguage});
  }).catch((failure:unknown)=>{
   if(!active)return;
   if(failure instanceof ApiError&&failure.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load question for editing.',failure);
   setState({status:'error',message:qnaMutationError(failure)});
  });
  return ()=>{active=false};
 },[accessToken,language,questionId,key,onUnauthorized,setDrafts,reload]);
 const draft=drafts[key];
 if(state.status!=='ready'||!draft)return <main className="qa03-page">
  <Qa03StatusBar/><div className="qa03-content"><header className="qa03-topbar"><Link to={`/qna/${questionId}`} className="qa03-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link><strong>{t('qa03.editTitle')}</strong><span className="qa03-topbar-space"/></header>
   <p role={state.status==='error'?'alert':'status'}>{t(state.status==='error'?state.message:'qnaRead.loading')} {state.status==='error'&&<button type="button" onClick={()=>setReload(value=>value+1)}>{t('qnaRead.retry')}</button>}</p>
  </div><Qa03HomeIndicator/>
 </main>;
 return <NewQuestion draft={draft} onDraftChange={value=>setDrafts(previous=>({...previous,[key]:value}))} language={language} userName={userName} onUnauthorized={onUnauthorized} serverEdit={{id:questionId,sourceLanguage:state.sourceLanguage,save:input=>updateQuestion(accessToken,questionId,input),onSaved:()=>setDrafts(previous=>{const next={...previous};delete next[key];return next})}}/>;
}
function QuestionEditPage({questions,canEditQuestion,language,userName,onUpdateQuestion}:{questions:Question[];canEditQuestion:(question:Question)=>boolean;language:Language;userName:string;onUpdateQuestion:(questionId:number,draft:QuestionDraft,translation:QuestionTranslationResult)=>boolean}){
 const {id}=useParams();
 const question=questions.find(item=>item.id===Number(id));
 const [editDraft,setEditDraft]=useState<{questionId:number;draft:QuestionDraft}|null>(null);

 useEffect(()=>{
  if(question)setEditDraft({questionId:question.id,draft:{category:question.category,title:question.title,body:question.body}});
  else setEditDraft(null);
 },[question?.id]);

 if(!question)return <Navigate to="/qna" replace/>;
 if(!canEditQuestion(question)||question.acceptedId!==undefined)return <Navigate to={`/qna/mock/${question.id}`} replace/>;
 if(!editDraft||editDraft.questionId!==question.id)return null;

 return <NewQuestion
  key={question.id}
  draft={editDraft.draft}
  onDraftChange={draft=>setEditDraft({questionId:question.id,draft})}
  language={language}
  userName={userName}
  editQuestion={question}
  onUpdateQuestion={onUpdateQuestion}
 />;
}
function NewQuestion({draft,onDraftChange,language,userName,accessToken,submitting=false,onUnauthorized,onCreate,editQuestion,onUpdateQuestion,serverEdit}:{draft:QuestionDraft;onDraftChange:(draft:QuestionDraft)=>void;language:Language;userName:string;accessToken?:string;submitting?:boolean;onUnauthorized?:(reason:'unauthorized')=>void;onCreate?:(input:CreateQuestionInput)=>Promise<{id:number;translationStatus:TranslationStatus}>;editQuestion?:Question;onUpdateQuestion?:(questionId:number,draft:QuestionDraft,translation:QuestionTranslationResult)=>boolean;serverEdit?:{id:number;sourceLanguage:Language;save:(input:CreateQuestionInput)=>Promise<void>;onSaved:()=>void}}){
 const {t}=useTranslation();
 const nav=useNavigate();
 const [stage,setStage]=useState<'form'|'loading'|'submitting'|'preview'|'failure'|'complete'>('form');
 const [translation,setTranslation]=useState<QuestionTranslationResult|null>(null);
 const [createdQuestionId,setCreatedQuestionId]=useState<number|null>(null);
 const [createdTranslationStatus,setCreatedTranslationStatus]=useState<TranslationStatus|null>(null);
 const [detectedLanguage,setDetectedLanguage]=useState<Language|null>(null);
 const [requestError,setRequestError]=useState<string|null>(null);
 const [editError,setEditError]=useState(false);
 const requestVersion=useRef(0);
 const previewStarted=useRef(false);
 const registrationStarted=useRef(false);
 const editing=Boolean(editQuestion||serverEdit);
 const sourceLanguage=detectedLanguage??serverEdit?.sourceLanguage??editQuestion?.sourceLanguage??language;
 const category=draft.category;
 const input:CreateQuestionInput|null=category==='학사'||category==='생활'||category==='수강신청'?{category,title:draft.title,body:draft.body}:null;
 const canPreview=Boolean(draft.title.trim())&&draft.body.trim().length>=(serverEdit?1:30)&&(Boolean(editQuestion)||(input!==null&&draft.body.length<=1000&&draft.title.length<=(serverEdit?100:80)));

 useEffect(()=>()=>{requestVersion.current+=1},[]);
 useEffect(()=>{
  requestVersion.current+=1;
  previewStarted.current=false;
  setTranslation(null);
  setCreatedQuestionId(null);
  setCreatedTranslationStatus(null);
  setDetectedLanguage(null);
  setRequestError(null);
  setStage('form');
 },[language]);

 const handleRequestError=(error:unknown,operation:'preview'|'create')=>{
  if(error instanceof ApiError&&error.code==='unauthorized'&&onUnauthorized){onUnauthorized('unauthorized');return}
  console.error(`Unable to ${operation==='preview'?'preview translation':'create question'}.`,error);
  if(error instanceof ApiError&&error.serverCode==='CONTENT_BLOCKED')setRequestError('qa03.errors.blocked');
  else if(error instanceof ApiError&&error.status===400)setRequestError('qa03.errors.invalid');
  else if(error instanceof ApiError&&error.status===403)setRequestError('qa03.errors.forbidden');
  else if(error instanceof ApiError&&error.status===429)setRequestError('qa03.errors.rateLimit');
  else setRequestError(operation==='create'?'qa03.errors.createUnknown':'qa03.errors.preview');
 };
 const startTranslation=async()=>{
  if(!canPreview||submitting||previewStarted.current)return;
  if(serverEdit){
   if(!input||registrationStarted.current)return;
   registrationStarted.current=true;
   const requestId=++requestVersion.current;
   setRequestError(null);
   setStage('submitting');
   try{
    await serverEdit.save(input);
    if(requestId!==requestVersion.current)return;
    serverEdit.onSaved();
    nav(`/qna/${serverEdit.id}`,{replace:true});
   }catch(error){
    if(requestId!==requestVersion.current)return;
    if(error instanceof ApiError&&error.code==='unauthorized'&&onUnauthorized){onUnauthorized('unauthorized');return}
    console.error('Unable to update question.',error);
    setRequestError(qnaMutationError(error));
    setStage('form');
   }finally{
    registrationStarted.current=false;
   }
   return;
  }
  previewStarted.current=true;
  const requestId=++requestVersion.current;
  setTranslation(null);
  setDetectedLanguage(null);
  setRequestError(null);
  setStage('loading');
  let result:QuestionTranslationResult;
  try{
   if(editQuestion){
    result=await translateQuestionToKorean(draft.title,draft.body,sourceLanguage);
   }else{
    if(!accessToken||!input)throw new ApiError('invalid_response');
    const preview=await previewQuestionTranslation(accessToken,input);
    if(requestId!==requestVersion.current)return;
    setDetectedLanguage(preview.sourceLanguage);
    result={title:preview.translated?.title??draft.title,body:preview.translated?.body??draft.body,status:preview.status};
   }
  }catch(error){
   if(requestId!==requestVersion.current)return;
   if(editQuestion||(error instanceof ApiError&&error.status===502&&error.serverCode==='TRANSLATION_FAILED')){
    console.error('Question translation failed.',error);
    setStage('failure');
   }else{
    handleRequestError(error,'preview');
    setStage('form');
   }
   return;
  }finally{
   if(requestId===requestVersion.current)previewStarted.current=false;
  }
  if(requestId!==requestVersion.current)return;
  if(editQuestion){
   saveQuestion(draft,result);
   return;
  }
  setTranslation(result);
  setStage('preview');
 };
 const cancelTranslation=()=>{
  requestVersion.current+=1;
  previewStarted.current=false;
  setStage('form');
 };
 const saveQuestion=async(questionDraft:QuestionDraft,result:QuestionTranslationResult)=>{
  if(registrationStarted.current||submitting)return;
  registrationStarted.current=true;
  if(editQuestion){
   if(onUpdateQuestion?.(editQuestion.id,questionDraft,result)){nav(`/qna/mock/${editQuestion.id}`);return}
   registrationStarted.current=false;
   setEditError(true);
   setStage('form');
   return;
  }
  if(!onCreate||!input){
   registrationStarted.current=false;
   console.error('Question creation handler is unavailable.');
   setRequestError('qa03.errors.invalid');
   return;
  }
  const previousStage=stage==='failure'?'failure':'preview';
  setRequestError(null);
  setStage('submitting');
  try{
   const created=await onCreate(input);
   setCreatedQuestionId(created.id);
   setCreatedTranslationStatus(created.translationStatus);
   setStage('complete');
  }catch(error){
   handleRequestError(error,'create');
   setStage(previousStage);
   registrationStarted.current=false;
  }
 };
 const registerOriginalQuestion=()=>void saveQuestion(draft,{title:draft.title,body:draft.body,status:'pending'});

 const posting=stage==='submitting'||(!editQuestion&&submitting);
 if(stage==='loading'||posting)return <main className={`qa03-page qa03-loading-page${posting?'':' qa03-translating-page'}`} role="status">
  <Qa03StatusBar/>
  <div className="qa03-loading-content">
   <div className="qa03-loading-title">
    <h1>{posting?t(serverEdit?'qnaEdit.saving':'qa03.loading.submitting'):<>{t('qa03.loading.titleFirst',{name:userName})}<br/>{t('qa03.loading.titleSecond')}</>}</h1>
    {!posting&&<span className="qa03-translation-chip"><img src={qa01SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>}
    <div className="qa03-loading-mascot-space" aria-hidden="true"/>
    <img className="qa03-loading-mascot" src={qa01MascotStudy} alt=""/>
    <div className="qa03-loading-dots" aria-label={t(posting?'qa03.loading.submitting':'qa03.loading.progress')}>
     <span className="active"/><span/><span/>
    </div>
   </div>
  </div>
  {stage==='loading'&&!submitting&&<button type="button" className="qa03-loading-cancel" onClick={cancelTranslation}>{t('qa03.loading.cancel')}</button>}
  <Qa03HomeIndicator/>
 </main>;

 if(stage==='failure')return <main className="qa03-page qa03-failure-page">
  <Qa03StatusBar/>
  <div className="qa03-content">
   <header className="qa03-topbar">
    <button type="button" className="qa03-back qa03-flow-back" aria-label={t('qa03.preview.backToForm')} onClick={()=>setStage('form')}><img src={on02BackIcon} alt=""/></button>
    <strong>{t('qa03.preview.title')}</strong>
    <span className="qa03-topbar-space" aria-hidden="true"/>
   </header>
   <div className="qa03-failure-heading">
    <h1>{t('qa03.failure.title')}</h1>
    <p>{t('qa03.failure.description')}</p>
   </div>
   <article className="qa03-failure-card">
    <span className="qa03-failure-label">{t('qa03.preview.sourceLanguage',{language:languageNames[sourceLanguage]})}</span>
    <strong>{draft.title}</strong>
    <p>{draft.body}</p>
   </article>
   <div className="qa03-failure-notice" role="status"><p>{t('qa03.failure.notice')}</p></div>
  </div>
  {requestError&&<p className="qa03-edit-error" role="alert">{t(requestError)}</p>}
  <div className="qa03-flow-actions qa03-failure-actions">
   <button type="button" className="qa03-flow-button secondary qa03-failure-button" onClick={()=>void startTranslation()}>{t('qa03.failure.retry')}</button>
   <button type="button" className="qa03-flow-button primary qa03-failure-button" onClick={registerOriginalQuestion}>{t('qa03.failure.registerOriginal')}</button>
  </div>
  <Qa03HomeIndicator/>
 </main>;

 if(stage==='preview'&&translation)return <main className="qa03-page qa03-preview-page">
  <Qa03StatusBar/>
  <div className="qa03-content">
   <header className="qa03-topbar">
    <button type="button" className="qa03-back qa03-flow-back" aria-label={t('qa03.preview.backToForm')} onClick={()=>setStage('form')}><img src={on02BackIcon} alt=""/></button>
    <strong>{t('qa03.preview.title')}</strong>
    <span className="qa03-topbar-space" aria-hidden="true"/>
   </header>
   <div className="qa03-preview-heading">
    <h1>{t('qa03.preview.confirmTitle')}</h1>
    <p>{t('qa03.preview.description')}</p>
   </div>
   <div className="qa03-preview-cards">
    <article className="qa03-preview-card qa03-preview-source">
     <span className="qa03-preview-label">{t('qa03.preview.sourceLanguage',{language:languageNames[sourceLanguage]})}</span>
     <strong>{draft.title}</strong>
     <p>{draft.body}</p>
    </article>
    <article className="qa03-preview-card qa03-preview-result">
     <div className="qa03-preview-card-heading">
      <span className="qa03-preview-label">{t('qa03.preview.koreanTranslation')}</span>
      {translation.status==='translated'&&<span className="qa03-translation-chip"><img src={qa03SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>}
     </div>
     <strong><span>Q.</span> {translation.title}</strong>
     <p>{translation.body}</p>
     {translation.status==='unsupported'&&<p className="qa03-preview-status unsupported">{t('qa03.preview.unsupported')}</p>}
     {translation.status==='same-language'&&<p className="qa03-preview-status">{t('qa03.preview.sameLanguage')}</p>}
    </article>
   </div>
  </div>
  {requestError&&<p className="qa03-edit-error" role="alert">{t(requestError)}</p>}
  <div className="qa03-flow-actions">
   <button type="button" className="qa03-flow-button secondary" onClick={()=>setStage('form')}>{t('qa03.preview.edit')}</button>
   <button type="button" className="qa03-flow-button primary" onClick={()=>void saveQuestion(draft,translation)}>{t('qa03.preview.submit')}</button>
  </div>
  <Qa03HomeIndicator/>
 </main>;

 if(stage==='complete'&&createdQuestionId!==null)return <main className="qa03-page qa03-complete-page">
  <Qa03StatusBar/>
  <div className="qa03-complete-content">
   <div className="qa03-complete-illustration-space" aria-hidden="true"/>
   <img className="qa03-complete-mascot" src={qa03MascotJump} alt=""/>
   <div className="qa03-complete-copy">
    <h1>{t('qa03.complete.title')}</h1>
    <p>{t('qa03.complete.description')}</p>
    {(createdTranslationStatus==='pending'||createdTranslationStatus==='failed')&&<p role="status">{t(createdTranslationStatus==='pending'?'qa01.card.translationPending':'qnaRead.translationFailed')}</p>}
   </div>
  </div>
  <div className="qa03-flow-actions">
   <button type="button" className="qa03-flow-button secondary" onClick={()=>nav('/qna')}>{t('qa03.complete.list')}</button>
   <button type="button" className="qa03-flow-button primary" onClick={()=>nav(`/qna/${createdQuestionId}`)}>{t('qa03.complete.detail')}</button>
  </div>
  <Qa03HomeIndicator/>
 </main>;

 return <main className="qa03-page">
  <Qa03StatusBar/>
  <div className="qa03-content">
   <header className="qa03-topbar">
    <Link to={serverEdit?`/qna/${serverEdit.id}`:editQuestion?`/qna/mock/${editQuestion.id}`:'/qna'} className="qa03-back" aria-label={editing?t('qa02.back'):t('qa03.backToQuestions')}><img src={on02BackIcon} alt=""/></Link>
    <strong>{editing?t('qa03.editTitle'):t('qa03.title')}</strong>
    <span className="qa03-topbar-space" aria-hidden="true"/>
   </header>
   <div className="qa03-header-space" aria-hidden="true"/>
   <div className="qa03-form">
    <section className="qa03-category-group">
     <h2>{t('qa03.category')}</h2>
     <div className="qa03-category-list" role="radiogroup" aria-label={t('qa01.filter.accessibilityLabel')}>
      {[{value:'학사',key:'qa01.categories.academic'},{value:'생활',key:'qa01.categories.life'},{value:'수강신청',key:'qa01.categories.courseRegistration'}].map(category=><button key={category.value} type="button" role="radio" aria-checked={draft.category===category.value} className={`qa03-category-chip${draft.category===category.value?' selected':''}`} onClick={()=>onDraftChange({...draft,category:category.value})}>{t(category.key)}</button>)}
     </div>
    </section>
    <section className="qa03-field-group">
     <label htmlFor="qa03-title">{t('qa03.titleLabel')}</label>
     <input id="qa03-title" className="qa03-title-input" type="text" value={draft.title} maxLength={serverEdit?100:80} placeholder={t('qa03.titlePlaceholder')} onChange={event=>onDraftChange({...draft,title:event.target.value})}/>
     <div className="qa03-title-rule" aria-hidden="true"/>
     <p className="qa03-character-count">{t('qa03.titleCount',{count:draft.title.length,max:serverEdit?100:80})}</p>
    </section>
    <section className="qa03-field-group qa03-body-group">
     <label htmlFor="qa03-body">{t('qa03.bodyLabel')}</label>
     <textarea id="qa03-body" className="qa03-body-input" value={draft.body} rows={2} maxLength={editQuestion?undefined:Math.max(1000,draft.body.length)} aria-invalid={!editQuestion&&draft.body.length>1000} aria-describedby={!editQuestion&&draft.body.length>1000?'qa03-body-too-long':undefined} placeholder={t('qa03.bodyPlaceholder',{min:serverEdit?1:30})} onChange={event=>onDraftChange({...draft,body:event.target.value})}/>
     <div className="qa03-body-rule" aria-hidden="true"/>
     <p className="qa03-character-count">{t(editQuestion?'qa03.bodyCount':'qa03.bodyCountWithMax',{count:draft.body.length,min:serverEdit?1:30,max:1000})}</p>
     {!editQuestion&&draft.body.length>1000&&<p id="qa03-body-too-long" className="qa03-body-error" role="alert">{t('qa03.bodyTooLong',{max:1000})}</p>}
    </section>
    <div className="qa03-language-notice"><img src={qa03SparkIcon} alt=""/><p>{t(serverEdit?'qnaEdit.questionTranslation':editQuestion?'qa03.editTranslationNotice':'qa03.languageNotice')}</p></div>
   </div>
  </div>
  {editError&&<p className="qa03-edit-error" role="alert">{t('qa03.editUnavailable')}</p>}
  {requestError&&<p className="qa03-edit-error" role="alert">{t(requestError)}</p>}
  <button type="button" className="qa03-preview-button" disabled={!canPreview} onClick={()=>void startTranslation()}>{t(editing?'qa03.saveChanges':'qa03.previewButton')}</button>
  <Qa03HomeIndicator/>
 </main>;
}
function StudentQnaDetail({questions,language,user,isSameUser,onDeleteQuestion,onDeleteAnswer}:{questions:Question[];language:Language;user:string;isSameUser:(author:string,authorId?:string)=>boolean;onDeleteQuestion:(questionId:number)=>boolean;onDeleteAnswer:(questionId:number,answerId:number)=>boolean}){
 const {t}=useTranslation();
 const {id}=useParams();
 const navigate=useNavigate();
 const question=questions.find(item=>item.id===Number(id));
 const [openCommentAnswerId,setOpenCommentAnswerId]=useState<number|null>(null);
 const [commentTargetId,setCommentTargetId]=useState<number|null>(null);
 const [commentDrafts,setCommentDrafts]=useState<Record<number,string>>({});
 const [commentsByAnswer,setCommentsByAnswer]=useState<Record<number,AnswerComment[]>>(()=>Object.fromEntries((question?.answers??[]).map(answer=>[answer.id,mockAnswerComments(question!.id,answer.id,language)])));
 useEffect(()=>{
  setOpenCommentAnswerId(null);
  setCommentTargetId(null);
  setCommentDrafts({});
  setCommentsByAnswer(Object.fromEntries((question?.answers??[]).map(answer=>[answer.id,mockAnswerComments(question!.id,answer.id,language)])));
 },[id,language]);

 if(!question)return <main className="qa02-student-page"><div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div><div className="qa02-student-scroll"><header className="qa02-topbar"><Link to="/qna" className="qa02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link><strong>{t('qa02.detailTitle')}</strong><span className="qa02-share-space"/></header><p className="qa02-not-found">{t('qa02.questionNotFound')}</p></div><div className="qa02-home-indicator" aria-hidden="true"/></main>;

 const answers=[...question.answers].sort((a,b)=>Number(b.id===question.acceptedId)-Number(a.id===question.acceptedId));
 const hasAcceptedAnswer=question.acceptedId!==undefined;
 const canEditQuestion=isSameUser(question.author,question.authorId)&&!hasAcceptedAnswer;
 const answerTimes=[{key:'qa01.time.hoursAgo',count:1},{key:'qa01.time.minutesAgo',count:30}];
 const categoryKeys:Record<string,string>={'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'};
 const category=categoryKeys[question.category]?t(categoryKeys[question.category]):question.category;
 const timeParts=question.createdAt.match(/^(\d+)(분|시간|일) 전$/);
 const createdAt=timeParts?t(`qa01.time.${timeParts[2]==='분'?'minutesAgo':timeParts[2]==='시간'?'hoursAgo':'daysAgo'}`,{count:Number(timeParts[1])}):question.createdAt==='어제'?t('qa01.time.yesterday'):question.createdAt==='방금 전'?t('qa01.time.justNow'):question.createdAt;
 const selectedCommentAnswer=answers.find(answer=>answer.id===commentTargetId);
 const selectedCommentIndex=selectedCommentAnswer?answers.findIndex(answer=>answer.id===selectedCommentAnswer.id)+1:0;
 const submitComment=()=>{
  if(!selectedCommentAnswer)return;
  const body=(commentDrafts[selectedCommentAnswer.id]??'').trim();
  if(!body)return;
  const created:AnswerComment={id:Date.now(),answerId:selectedCommentAnswer.id,author:{id:1,name:user,role:'local'},sourceLanguage:language,original:{body},translated:null,translationStatus:'same-language',createdAt:new Date().toISOString()};
  setCommentsByAnswer(current=>({...current,[selectedCommentAnswer.id]:[...(current[selectedCommentAnswer.id]??mockAnswerComments(question.id,selectedCommentAnswer.id,language)),created]}));
  setCommentDrafts(current=>({...current,[selectedCommentAnswer.id]:''}));
 };

 return <main className="qa02-student-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa02-student-scroll">
   <header className="qa02-topbar">
    <Link to="/qna" className="qa02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link>
    <strong>{category}</strong>
    <div className="qa02-topbar-actions">
     <span className="qa02-share" aria-label={t('qa02.share')}><img src={qa02ShareIcon} alt=""/></span>
     {canEditQuestion&&<Qa02ActionMenu target="question" onEdit={()=>{navigate(`/qna/mock/${question.id}/edit`);return true}} onConfirmDelete={()=>onDeleteQuestion(question.id)}/>}
    </div>
   </header>
   <section className="qa02-question">
    {!question.translationStale&&question.translationStatus!=='pending'&&<div className="qa02-question-tags">
     <span className="qa02-translation-tag"><img src={qa01SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>
     <div className="qa02-translation-toggle" role="group" aria-label={t('qa02.translationToggleLabel')}>
      <span>{t('qa02.original')}</span><span className="selected">{t('qa02.translation')}</span>
     </div>
    </div>}
    <h1><span>Q.</span> {question.translationStale||question.translationStatus==='pending'?question.title:question.translation}</h1>
    <p className="qa02-question-body">{question.translationStale||question.translationStatus==='pending'?question.body:question.bodyTranslation}</p>
    <div className="qa02-reactions">
     <span className="qa02-question-meta">{question.author} · {createdAt}</span>
     <span className="qa02-reaction"><img src={qa02ThumbIcon} alt=""/>{t('qa01.card.likes',{count:question.likes})}</span>
    </div>
   </section>
   <div className="qa02-section-divider"/>
   <section className="qa02-answers">
    <h2>{t('qa02.answerLabel')} <span>{answers.length}</span></h2>
    {answers.length===0&&<p className="qa02-answer-empty">{t('qa02.noAnswers.local')}</p>}
    {answers.map((answer,index)=>{
     const accepted=answer.id===question.acceptedId;
     const canEditAnswer=isSameUser(answer.author,answer.authorId)&&!accepted;
     return <article className="qa02-answer-card" key={answer.id}>
      <div className="qa02-answer-author">
       <span className="qa02-answer-avatar">{answer.author.slice(0,1)}</span>
       <div><strong>{t('qa02.studentAuthor',{name:`${answer.author.slice(0,1)}OO`})}</strong><span>{answerTimes[index]?t(answerTimes[index].key,{count:answerTimes[index].count}):t('qa01.time.justNow')}</span></div>
       {canEditAnswer&&<Qa02ActionMenu target="answer" onEdit={()=>{navigate(`/qna/mock/${question.id}/answer/${answer.id}/edit`);return true}} onConfirmDelete={()=>onDeleteAnswer(question.id,answer.id)}/>}
      </div>
      <p className="qa02-answer-text">{answer.text}</p>
      <AnswerComments key={`${question.id}-${answer.id}-${language}`} answerId={answer.id} count={(commentsByAnswer[answer.id]??[]).length} language={language} showOriginal={false} open={openCommentAnswerId===answer.id} onSelect={()=>{setOpenCommentAnswerId(answer.id);setCommentTargetId(answer.id)}} source={{kind:'mock',user,role:'local',initial:commentsByAnswer[answer.id]??[]}}><div className="qa02-answer-reaction" aria-label={t('qa01.card.likes',{count:answer.likes})}><img src={qa01HeartIcon} alt=""/><span>{answer.likes}</span></div></AnswerComments>
     </article>;
    })}
   </section>
  </div>
  {selectedCommentAnswer?<AnswerCommentDock
   answerNumber={selectedCommentIndex}
   draft={commentDrafts[selectedCommentAnswer.id]??''}
   onChange={value=>setCommentDrafts(current=>({...current,[selectedCommentAnswer.id]:value}))}
   onSubmit={submitComment}
   onClose={()=>setCommentTargetId(null)}
  />:<div className="qa02-answer-dock">
   <Link to={`/qna/mock/${question.id}/answer`} className="qa02-answer-placeholder">{t('qa02.answerInput')}</Link>
  </div>}
  <div className="qa02-home-indicator" aria-hidden="true"/>
 </main>;
}
function Notifications({accessToken,language,role,onUnauthorized}:{accessToken:string;language:Language;role:Role;onUnauthorized:(reason:'unauthorized')=>void}){
 const {t}=useTranslation();
 const navigate=useNavigate();
 const location=useLocation();
 const notificationFrom=location.state&&typeof location.state==='object'&&'notificationFrom' in location.state&&typeof location.state.notificationFrom==='string'&&location.state.notificationFrom.startsWith('/')&&!location.state.notificationFrom.startsWith('/notifications')?location.state.notificationFrom:null;
 const [page,setPage]=useState(0);
 const [reload,setReload]=useState(0);
 const [state,setState]=useState<{status:'loading'}|{status:'error'}|{status:'ready';data:NotificationPage}>({status:'loading'});
 const [unreadCount,setUnreadCount]=useState<number|null>(null);
 const [countError,setCountError]=useState(false);
 const [readError,setReadError]=useState(false);
 const [readBusy,setReadBusy]=useState(false);
 const readBusyRef=useRef(false);
 const countVersion=useRef(0);
 const refreshCount=useRef<()=>void>(()=>{});
 const mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false}},[]);
 useEffect(()=>{
  let active=true;
  setState({status:'loading'});
  void getNotifications(accessToken,page).then(data=>{
   if(active)setState({status:'ready',data});
  }).catch((error:unknown)=>{
   if(!active)return;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load notifications.',error);
   setState({status:'error'});
  });
  return ()=>{active=false};
 },[accessToken,page,language,reload,onUnauthorized]);
 useEffect(()=>{
  let active=true;
  let busy=false;
  let queued=false;
  const load=()=>{
   if(busy){queued=true;return}
   busy=true;
   const version=countVersion.current;
   void getUnreadNotifications(accessToken).then(data=>{
    if(active&&version===countVersion.current){setUnreadCount(data.unreadCount);setCountError(false)}
   }).catch((error:unknown)=>{
    if(!active||version!==countVersion.current)return;
    if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
    console.error('Unable to load unread notification count.',error);
    setUnreadCount(null);
    setCountError(true);
   }).finally(()=>{
    busy=false;
    if(active&&queued){queued=false;load()}
   });
  };
  refreshCount.current=load;
  load();
  const timer=setInterval(load,30000);
  return ()=>{active=false;clearInterval(timer);refreshCount.current=()=>{}};
 },[accessToken,onUnauthorized]);
 const openNotification=async(notification:ServerNotification)=>{
  if(readBusyRef.current)return;
  setReadError(false);
  const target=notification.type==='DDAY'?'/course':notification.questionId!==null?`/qna/${notification.questionId}`:null;
  if(notification.isRead){if(target)navigate(target);return}
  readBusyRef.current=true;
  setReadBusy(true);
  try{
   await markServerNotificationRead(accessToken,notification.id);
   if(!mounted.current)return;
   countVersion.current+=1;
   setState(current=>current.status!=='ready'?current:{status:'ready',data:{...current.data,content:current.data.content.map(item=>item.id===notification.id?{...item,isRead:true}:item)}});
   refreshCount.current();
   if(target)navigate(target);
  }catch(error){
   if(!mounted.current)return;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to mark notification as read.',error);
   setReadError(true);
  }finally{
   readBusyRef.current=false;
   if(mounted.current)setReadBusy(false);
  }
 };
 const sorted=state.status==='ready'?[...state.data.content].sort((first,second)=>Date.parse(second.createdAt)-Date.parse(first.createdAt)):[];
 const groups=[{key:'today' as const,items:sorted.filter(item=>notificationDateGroup(item.createdAt)==='today')},{key:'previous' as const,items:sorted.filter(item=>notificationDateGroup(item.createdAt)==='previous')}].filter(group=>group.items.length>0);
 return <main className="hm02-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="hm02-scroll">
   <header className="hm02-topbar"><button type="button" className="hm02-back" aria-label={t('qa02.back')} onClick={()=>notificationFrom?navigate(-1):navigate('/',{replace:true})}><img src={on02BackIcon} alt=""/></button><h1>{t('notifications.title')}</h1><span className="hm02-topbar-space" aria-hidden="true"/></header>
   {unreadCount!==null&&<span className="hm02-sr-only" role="status">{t('notifications.unreadCount',{total:unreadCount})}</span>}
   {countError&&<p className="hm02-status" role="alert">{t('notifications.countError')} <button type="button" onClick={()=>refreshCount.current()}>{t('notifications.retry')}</button></p>}
   {readError&&<p className="hm02-status" role="alert">{t('notifications.readError')}</p>}
   {state.status==='loading'?<p className="hm02-status" role="status">{t('notifications.loading')}</p>:state.status==='error'?<p className="hm02-status" role="alert">{t('notifications.loadError')} <button type="button" onClick={()=>setReload(value=>value+1)}>{t('notifications.retry')}</button></p>:groups.length>0?<div className="hm02-groups">{groups.map(group=><section className="hm02-group" key={group.key}>
    <h2>{t(`notifications.${group.key}`)}</h2>
    <div>{group.items.map(notification=>{
     const authorName=notification.authorName?.trim()?publicAuthorName({name:notification.authorName,role:notification.authorRole??'local'}):t('notifications.unknownAuthor');
     const authorLabel=notification.authorRole==='local'?t('qa02.studentAuthor',{name:authorName}):notification.authorRole==='exchange'?`${t('myPage.roles.exchange')} ${authorName}`:authorName;
     const ddayName=notification.ddayName?.trim()||t('notifications.unknownEvent');
     const message=notification.type==='DDAY'
      ?t(notification.daysLeft===null?'notifications.ddayUnknown':notification.daysLeft===0?'notifications.ddayToday':'notifications.ddayRemaining',{name:ddayName,days:notification.daysLeft})
      :t(({ANSWER:'notifications.answerReceived',COMMENT:'notifications.commentReceived',QUESTION_LIKE:'notifications.questionLiked',ANSWER_LIKE:'notifications.answerLiked'} as const)[notification.type],{name:authorLabel});
     const time=getNotificationRelativeTime(notification.createdAt);
     return <button type="button" className="hm02-row" key={notification.id} disabled={readBusy} onClick={()=>void openNotification(notification)}>
      <span className="hm02-avatar" aria-hidden="true">{notification.type==='DDAY'?'D':Array.from(authorName)[0]||'?'}</span>
      <span className="hm02-row-copy">
       <strong>{message}</strong>
       {notification.questionTitle&&<span className="hm02-question-preview">{notification.questionTitle}</span>}
       <time dateTime={notification.createdAt}>{time.count===undefined?t(time.key):t(time.key,{count:time.count})}</time>
      </span>
      {notification.isRead?<span className="hm02-unread-space" aria-hidden="true"/>:<span className="hm02-unread-dot" aria-label={t('notifications.unread')}/>}
     </button>;
    })}</div>
   </section>)}</div>:<section className="hm02-empty">
    <img src={qa01MascotSad} alt=""/>
    <h2>{t('notifications.emptyTitle')}</h2>
    <p>{t(role==='local'?'notifications.emptyDescriptionLocal':'notifications.emptyDescription')}</p>
    <Link to={role==='local'?'/qna':'/qna/new'} className="hm02-ask-button">{t(role==='local'?'notifications.browseQuestions':'notifications.askQuestion')}</Link>
   </section>}
   {state.status==='ready'&&(page>0||state.data.hasNext)&&<div className="qna-pagination"><button type="button" disabled={readBusy||page===0} onClick={()=>setPage(value=>value-1)}>{t('qnaRead.previous')}</button><span>{page+1}</span><button type="button" disabled={readBusy||!state.data.hasNext} onClick={()=>setPage(value=>value+1)}>{t('qnaRead.next')}</button></div>}
  </div>
  <div className="hm02-home-indicator" aria-hidden="true"/>
 </main>;
}
type CourseApplicationOutcome={status:'success'|'failure';reason?:'capacity'|'timeout';elapsedSeconds:number};
function getCourseApplicationOutcome(courseId:string,mode:'normal'|'hard'):CourseApplicationOutcome['status']{
 let hash=0;
 for(const character of courseId)hash=(hash*31+character.charCodeAt(0))>>>0;
 return hash%100<(mode==='hard'?35:10)?'failure':'success';
}
function formatPracticeTime(seconds:number){
 return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}
function CoursePractice({basket,setBasket}:{basket:Course[];setBasket:React.Dispatch<React.SetStateAction<Course[]>>}){
 const navigate=useNavigate();
 const location=useLocation();
 const [step,setStep]=useState(0);
 const [search,setSearch]=useState('');
 const [menuMessage,setMenuMessage]=useState<'notice'|'lookup'|null>(null);
 const [mode,setMode]=useState<'normal'|'hard'>('hard');
 const [practiceMethod,setPracticeMethod]=useState<'basket'|'courses'>('basket');
 const [time,setTime]=useState(60);
 const [queue,setQueue]=useState(0);
 const [applicationResults,setApplicationResults]=useState<Record<string,CourseApplicationOutcome>>({});
 const [resultElapsed,setResultElapsed]=useState(0);
 const [registeredCourses,setRegisteredCourses]=useState<Course[]>([]);
 const [activeLiveTab,setActiveLiveTab]=useState<'basket'|'courses'|'history'>('basket');
 const [alert,setAlert]=useState<{course:Course;status:CourseApplicationOutcome['status']}|null>(null);
 const [manual,setManual]=useState('BA045600');
 const [result,setResult]=useState(false);
 const resultShownRef=useRef(false);
 const isMenuHistoryEntry=typeof location.state==='object'&&location.state!==null&&'coursePracticeMenu' in location.state&&location.state.coursePracticeMenu===true;
 useEffect(()=>{setStep(isMenuHistoryEntry?1:0)},[location.key,isMenuHistoryEntry]);
 const finishPractice=(recordUnfinished=false)=>{
  if(resultShownRef.current)return;
  resultShownRef.current=true;
  if(recordUnfinished){
   const normalizedManual=normalizeCourseCode(manual.trim());
   const manualCourse=practiceMethod==='courses'?sampleCourses.find(course=>[course.registrationCode,course.id].some(code=>code!==undefined&&normalizeCourseCode(code)===normalizedManual)):undefined;
   const unfinishedCourses=practiceMethod==='basket'?basket:manualCourse?[manualCourse]:[];
   const finalResults={...applicationResults};
   unfinishedCourses.forEach(course=>{
    finalResults[course.id]??={status:'failure',reason:'timeout',elapsedSeconds:60-time};
   });
   setApplicationResults(finalResults);
  }
  setQueue(0);
  setAlert(null);
  setResultElapsed(60-time);
  setResult(true);
 };
 useEffect(()=>{if(step!==5||queue>0||result)return;const timer=setInterval(()=>setTime(n=>Math.max(0,n-1)),1000);return ()=>clearInterval(timer)},[step,queue,result]);
 useEffect(()=>{
  if(step!==5||queue>0||time!==0||result||resultShownRef.current)return;
  finishPractice(true);
 },[step,queue,time,result,practiceMethod,basket,manual,applicationResults]);
 useEffect(()=>{if(step!==5||queue===0)return;const timer=setInterval(()=>setQueue(n=>Math.max(0,n-(mode==='normal'?10:25))),1000);return ()=>clearInterval(timer)},[step,queue,mode]);
 const navigateStep=(next:number)=>{if(step===5&&next!==5){setQueue(0);setTime(60)}setStep(next);window.scrollTo({top:0})};
 const start=()=>{resultShownRef.current=false;setTime(60);setQueue(mode==='normal'?40:250);setApplicationResults({});setRegisteredCourses([]);setActiveLiveTab(practiceMethod);setAlert(null);setManual('BA045600');setResultElapsed(0);setResult(false);navigateStep(5)};
 const reset=()=>{setApplicationResults({});setRegisteredCourses([]);setAlert(null);setManual('BA045600');setResultElapsed(0);setResult(false);navigateStep(4)};
 const applyCourse=(course:Course)=>{
  if(time===0||result||applicationResults[course.id])return;
  const status=getCourseApplicationOutcome(course.id,mode);
  const outcome:CourseApplicationOutcome={status,...(status==='failure'?{reason:'capacity' as const}:{}),elapsedSeconds:60-time};
  setApplicationResults(previous=>({...previous,[course.id]:outcome}));
  if(status==='success')setRegisteredCourses(previous=>previous.some(item=>item.id===course.id)?previous:[...previous,course]);
  setAlert({course,status});
 };
 const confirmAlert=()=>{
  const basketComplete=practiceMethod==='basket'&&basket.length>0&&basket.every(course=>course.id===alert?.course.id||Boolean(applicationResults[course.id]));
  setAlert(null);
  if(basketComplete)finishPractice();
 };
 const resultCourses=sampleCourses.filter(course=>applicationResults[course.id]);
 let practiceScreen:React.ReactNode=null;
 if(step===0)practiceScreen=<CoursePracticeIntro onStart={()=>{navigate('/course',{state:{coursePracticeMenu:true}});navigateStep(1)}}/>;
 else if(step===1)practiceScreen=<CourseRegistrationMenu message={menuMessage} onMessage={setMenuMessage} onDismissMessage={()=>setMenuMessage(null)} onShowCourses={()=>navigateStep(2)} onStartPractice={()=>navigateStep(4)} onBack={()=>navigate(-1)}/>;
 else if(step===2)practiceScreen=<CourseSearchScreen search={search} onSearchChange={setSearch} basket={basket} onToggleCourse={course=>setBasket(prev=>prev.some(item=>item.id===course.id)?prev.filter(item=>item.id!==course.id):[...prev,course])} onBack={()=>navigateStep(1)} onShowBasket={()=>navigateStep(3)}/>;
 else if(step===3)practiceScreen=<CourseBasketScreen basket={basket} onRemoveCourse={courseId=>setBasket(prev=>prev.filter(course=>course.id!==courseId))} onShowCourses={()=>navigateStep(2)}/>;
 else if(step===4)practiceScreen=<CoursePracticeModeScreen mode={mode} onModeChange={setMode} practiceMethod={practiceMethod} onPracticeMethodChange={setPracticeMethod} onBack={()=>navigateStep(1)} onStart={start}/>;
 else if(step===5&&queue>0)practiceScreen=<CoursePracticeQueueScreen mode={mode} queue={queue}/>;
 else if(step===5&&result)practiceScreen=<CoursePracticeBasketResultScreen basket={resultCourses} applicationResults={applicationResults} elapsedSeconds={resultElapsed} mode={mode} onReset={reset} onHome={()=>navigate('/')}/>;
 else if(step===5&&activeLiveTab==='history')practiceScreen=<CourseRegistrationHistoryScreen courses={registeredCourses} time={time} onRemove={courseId=>setRegisteredCourses(previous=>previous.filter(course=>course.id!==courseId))} onBack={()=>navigateStep(4)} activeTab={activeLiveTab} onTabChange={setActiveLiveTab}/>;
 else if(step===5&&activeLiveTab==='basket')practiceScreen=<CoursePracticeBasketScreen basket={basket} time={time} applicationResults={applicationResults} onApply={applyCourse} onBack={()=>navigateStep(4)} activeTab={activeLiveTab} onTabChange={setActiveLiveTab}/>;
 else if(step===5&&activeLiveTab==='courses')practiceScreen=<CoursePracticeDirectEntryScreen query={manual} time={time} applicationResults={applicationResults} onQueryChange={setManual} onApply={applyCourse} onFinish={()=>finishPractice()} onBack={()=>navigateStep(4)} activeTab={activeLiveTab} onTabChange={setActiveLiveTab}/>;
 return <>
  {practiceScreen}
  {step===0?<BottomNav inCoursePractice/>:null}
  {step===5&&alert&&!result?<CoursePracticeAlert course={alert.course} status={alert.status} onConfirm={confirmAlert}/>:null}
 </>;
}
function normalizeCourseCode(code:string){return code.replace(/[^a-zA-Z0-9]/g,'').toUpperCase()}
function getCourseRegistrationCode(course:Course){return course.registrationCode??course.id}
const coursePracticeWeekdays=[['월','mon'],['화','tue'],['수','wed'],['목','thu'],['금','fri']] as const;
function localizedCourseDay(day:string,t:TFunction):string{
 const key=coursePracticeWeekdays.find(([label])=>label===day)?.[1];
 return key?t(`coursePractice.live.result.days.${key}`):day;
}
function localizedCoursePeriod(period:string,t:TFunction):string{
 const range=period.match(/^(\d+)\s*-\s*(\d+)(?:교시)?$/);
 return range?t('coursePractice.live.period',{start:Number(range[1]),end:Number(range[2])}):period;
}
function localizedCourseDetails(course:Course,t:TFunction):string{
 return t('coursePractice.live.courseDetails',{day:localizedCourseDay(course.day,t),period:localizedCoursePeriod(course.period,t),credits:course.credits});
}
type CoursePracticeTab='basket'|'courses'|'history';
function CoursePracticeTabs({activeTab,onTabChange,variant='legacy'}:{activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void;variant?:'legacy'|'v5'}){
 const {t}=useTranslation();
 const tabs:[CoursePracticeTab,string][]=[
  ['basket','coursePractice.live.tabs.basket'],
  ['courses','coursePractice.live.tabs.courses'],
  ['history','coursePractice.live.tabs.history']
 ];
 return <nav className={`cr02-app-tabs${variant==='v5'?' cr05-v5-tabs':''}`} aria-label={t('coursePractice.live.tabsLabel')}>
  {tabs.map(([key,label])=><button type="button" className={activeTab===key?'active':''} aria-current={activeTab===key?'page':undefined} key={key} onClick={()=>onTabChange(key)}><span className="cr05-live-tab-copy">{t(label)}</span></button>)}
 </nav>;
}
function CoursePracticeHeader({time,onBack}:{time:number;onBack:()=>void}){
 const {t}=useTranslation();
 return <header className="cr02-school-header">
  <div className="cr02-status-bar" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
  </div>
  <div className="cr02-title-row">
   <button type="button" className="cr02-back" aria-label={t('courseSearch.back')} onClick={onBack}><img src={cr02SearchBackIcon} alt=""/></button>
   <strong>{t('courseMain.header')}</strong>
   <span className="cr02-practice-badge">{formatPracticeTime(time)}</span>
  </div>
 </header>;
}
function CoursePracticeCourseRow({code,name,details,status,buttonLabel,disabled,onApply}:{code:string;name:string;details:string;status?:CourseApplicationOutcome['status'];buttonLabel:string;disabled:boolean;onApply:()=>void}){
 return <Fragment>
  <article className="cr03-course-row">
   <div className="cr03-course-copy">
    <p className="cr03-course-title"><span className="cr03-course-code">[{code}]</span>{' '}{name}</p>
    <div className="cr03-course-details">{details}</div>
   </div>
   <button type="button" className={`cr03-remove cr05-apply-button${status?` ${status}`:''}`} disabled={disabled} onClick={onApply}>{buttonLabel}</button>
  </article>
  <div className="cr03-course-separator"/>
 </Fragment>;
}
function CoursePracticeDirectEntryScreen({query,time,applicationResults,onQueryChange,onApply,onFinish,onBack,activeTab,onTabChange}:{query:string;time:number;applicationResults:Record<string,CourseApplicationOutcome>;onQueryChange:(query:string)=>void;onApply:(course:Course)=>void;onFinish:()=>void;onBack:()=>void;activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void}){
 const {t}=useTranslation();
 const normalizedQuery=normalizeCourseCode(query.trim());
 const course=normalizedQuery?sampleCourses.find(item=>[item.registrationCode,item.id].some(code=>code!==undefined&&normalizeCourseCode(code)===normalizedQuery)):undefined;
 const outcome=course?applicationResults[course.id]:undefined;
 const tabs:[CourseSearchTab,string][]=[
  ['area','courseSearch.tabs.area'],
  ['offered','courseSearch.tabs.offeredShort'],
  ['retake','courseSearch.tabs.retake']
 ];
 return <main className="cr02-search-screen cr05-application-screen cr05-direct-entry-screen">
  <CoursePracticeHeader time={time} onBack={onBack}/>
  <div className="cr02-toolbar cr05-direct-toolbar">
   <div className="cr02-filter-tabs" role="tablist">
    {tabs.map(([key,label])=><button type="button" role="tab" aria-selected={key==='offered'} disabled className={`cr05-direct-tab${key==='offered'?' active':''}`} key={key}>{t(label)}</button>)}
   </div>
   <label className="cr02-search-field">
    <img src={cr02SearchIcon} alt=""/>
    <input type="text" aria-label={t('coursePractice.live.direct.searchPlaceholder')} autoComplete="off" value={query} placeholder={t('coursePractice.live.direct.searchPlaceholderShort')} onChange={event=>onQueryChange(event.target.value)}/>
   </label>
  </div>
  <div className="cr02-results cr05-direct-results">
   {course?<section className="cr02-course-group" aria-label={getCourseInitial(course.name)}>
    <div className="cr02-group-heading"><span>{getCourseInitial(course.name)}</span></div>
    <div className="cr02-group-rule"/>
     <CoursePracticeCourseRow
      code={course.registrationCode??course.id}
      name={course.name}
      details={`${localizedCourseDetails(course,t)}${outcome?.status==='failure'&&outcome.reason?` · ${t(`coursePractice.live.reasons.${outcome.reason}`)}`:''}`}
      status={outcome?.status}
      buttonLabel={t(outcome?`coursePractice.live.${outcome.status}Button`:'coursePractice.live.applyButton')}
      disabled={Boolean(outcome)||time===0}
      onApply={()=>onApply(course)}
     />
   </section>:query.trim()?<p className="cr05-direct-empty" role="status">{t('coursePractice.live.direct.noResults')}</p>:null}
   <div className="cr02-initial-index" aria-hidden="true">{courseIndexItems.map((item,index)=><span className={item==='•'?'separator':''} key={`${item}-${index}`}>{item}</span>)}</div>
  </div>
  <button type="button" className="cr05-direct-finish" onClick={onFinish} disabled={time===0}>{t('coursePractice.live.finishPractice')}</button>
  <CoursePracticeTabs activeTab={activeTab} onTabChange={onTabChange}/>
 </main>;
}
function CoursePracticeBasketScreen({basket,time,applicationResults,onApply,onBack,activeTab,onTabChange}:{basket:Course[];time:number;applicationResults:Record<string,CourseApplicationOutcome>;onApply:(course:Course)=>void;onBack:()=>void;activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void}){
 const {t}=useTranslation();
 return <main className="cr02-search-screen cr03-basket-screen cr05-application-screen">
  <CoursePracticeHeader time={time} onBack={onBack}/>
  {basket.length>0&&<>
   <div className="cr03-summary">{t('coursePractice.live.summary',{count:basket.length})}</div>
   <div className="cr03-summary-separator"/>
  </>}
  <div className={`cr02-results cr03-results${basket.length===0?' is-empty':''}`}>
   {basket.length>0?basket.map(course=>{
    const outcome=applicationResults[course.id];
    const statusKey=outcome?.status==='success'?'coursePractice.live.registeredButton':outcome?.status==='failure'?'coursePractice.live.failureButton':'coursePractice.live.applyButton';
    return <Fragment key={course.id}>
     <CoursePracticeCourseRow
      code={course.id}
      name={course.name}
      details={localizedCourseDetails(course,t)}
      status={outcome?.status}
      buttonLabel={t(statusKey)}
      disabled={Boolean(outcome)||time===0}
      onApply={()=>onApply(course)}
     />
    </Fragment>;
   }):<div className="cr03-empty-state"><p>{t('coursePractice.live.empty')}</p></div>}
  </div>
  <CoursePracticeTabs activeTab={activeTab} onTabChange={onTabChange}/>
 </main>;
}
function CourseRegistrationHistoryScreen({courses,time,onRemove,onBack,activeTab,onTabChange}:{courses:Course[];time:number;onRemove:(courseId:string)=>void;onBack:()=>void;activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void}){
 const {t}=useTranslation();
 const totalCredits=courses.reduce((total,course)=>total+course.credits,0);
 return <main className="cr05-v5-screen cr05-history-screen">
  <header className="cr05-v5-header">
   <button type="button" className="cr05-v5-back" aria-label={t('courseSearch.back')} onClick={onBack}>‹</button>
   <strong>{t('courseMain.header')}</strong>
   <span className="cr05-v5-timer">{formatPracticeTime(time)}</span>
  </header>
  <div className="cr05-v5-summary">{t('coursePractice.live.history.summary',{count:courses.length,credits:totalCredits})}</div>
  <div className="cr05-v5-history-list">
   {courses.map(course=><Fragment key={course.id}>
    <article className="cr05-history-row">
     <div className="cr05-history-copy">
      <p><strong>[{getCourseRegistrationCode(course)}]</strong> {course.name}</p>
      <span>{localizedCourseDetails(course,t)}</span>
     </div>
     <button type="button" className="cr05-history-remove" aria-label={`${t('coursePractice.live.history.remove')} ${course.name}`} onClick={()=>onRemove(course.id)}>{t('coursePractice.live.history.remove')}</button>
    </article>
    <div className="cr05-v5-divider"/>
   </Fragment>)}
  </div>
  <CoursePracticeTabs activeTab={activeTab} onTabChange={onTabChange} variant="v5"/>
 </main>;
}
function CoursePracticeAlert({course,status,onConfirm}:{course:Course;status:CourseApplicationOutcome['status'];onConfirm:()=>void}){
 const {t}=useTranslation();
 const messageKey=status==='success'?'coursePractice.live.alerts.success':'coursePractice.live.alerts.capacityFailure';
 return <div className="cr05-alert-backdrop">
  <section className="cr05-alert-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cr05-alert-title" aria-describedby="cr05-alert-message">
   <div className="cr05-alert-content">
    <h2 id="cr05-alert-title">{t('courseMain.header')}</h2>
    <p id="cr05-alert-message">{t(messageKey,{courseCode:getCourseRegistrationCode(course),courseName:course.name})}</p>
   </div>
   <div className="cr05-alert-divider"/>
   <button type="button" autoFocus onClick={onConfirm}>{t('courseMain.confirm')}</button>
  </section>
 </div>;
}
function CoursePracticeBasketResultScreen({basket,applicationResults,elapsedSeconds,mode,onReset,onHome}:{basket:Course[];applicationResults:Record<string,CourseApplicationOutcome>;elapsedSeconds:number;mode:'normal'|'hard';onReset:()=>void;onHome:()=>void}){
 const {t}=useTranslation();
 const successCourses=basket.filter(course=>applicationResults[course.id]?.status==='success');
 const failedCourses=basket.filter(course=>applicationResults[course.id]?.status==='failure');
 const successCount=successCourses.length;
 const failureCount=failedCourses.length;
 const isSuccess=failureCount===0;
 const now=new Date();
 const dateLabel=`${now.getFullYear()}.${String(now.getMonth()+1).padStart(2,'0')}.${String(now.getDate()).padStart(2,'0')}`;
 const [copyMessage,setCopyMessage]=useState('');
 const copyCodes=async()=>{
  try{
   await navigator.clipboard.writeText(basket.map(course=>course.id).join(' '));
   setCopyMessage(t('coursePractice.live.result.copySuccess'));
  }catch{
   setCopyMessage(t('coursePractice.live.result.copyFailure'));
  }
 };
 return <main className="cr05-result-screen">
  <header className={`cr05-result-hero${isSuccess?' cr05-result-hero-success':' cr05-result-hero-failure'}`}>
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span>
   </div>
   <button className="cr05-result-back" type="button" aria-label={t('coursePractice.live.result.back')} onClick={onReset}><ChevronLeft size={24}/></button>
   <div className="cr05-result-hero-copy">
    <div>
     <p>{dateLabel} · {t(`coursePractice.mode.${mode==='normal'?'normalBadge':'hardBadge'}`)}</p>
     <h1>{isSuccess?t('coursePractice.live.result.allSuccess'):t('coursePractice.live.result.failureTitle',{count:failureCount})}</h1>
    </div>
    <span className="cr05-result-mascot">
     <img src={isSuccess?qa03MascotJump:qa01MascotSad} alt=""/>
    </span>
   </div>
  </header>
  <div className="cr05-result-content">
   <div className="cr05-result-stats">
    <CoursePracticeResultStat tone="success" label={t('coursePractice.live.result.successLabelCompact')} value={t('coursePractice.live.result.courseCount',{count:successCount})}/>
    <CoursePracticeResultStat tone="failure" label={t('coursePractice.live.result.failureLabelCompact')} value={t('coursePractice.live.result.courseCount',{count:failureCount})}/>
    <CoursePracticeResultStat tone="elapsed" label={t('coursePractice.live.result.elapsedLabelCompact')} value={formatPracticeTime(elapsedSeconds)}/>
    <CoursePracticeResultStat tone="difficulty" label={t('coursePractice.live.result.difficultyLabelCompact')} value={t(`coursePractice.mode.${mode==='normal'?'normalBadge':'hardBadge'}`)}/>
   </div>
   {isSuccess?<CoursePracticeTimetable courses={successCourses}/>:<section className="cr05-result-tips">
    <article className="cr05-result-tip">
     <h2>{t('coursePractice.live.result.tipOneLabel')}</h2>
     <p className="cr05-result-tip-title">{t('coursePractice.live.result.tipOne')}</p>
     <ul className="cr05-result-failure-list">
      {failedCourses.map(course=><li key={course.id}>{t('coursePractice.live.result.failureDetail',{courseName:course.name,courseCode:course.id,reason:t(`coursePractice.live.reasons.${applicationResults[course.id]?.reason??'timeout'}`)})}</li>)}
     </ul>
    </article>
    <article className="cr05-result-tip">
     <h2>{t('coursePractice.live.result.tipTwoLabel')}</h2>
     <p className="cr05-result-tip-title">{t('coursePractice.live.result.tipTwo')}</p>
     <div className="cr05-result-code-row">
      <p>{basket.map(course=>course.id).join(' · ')}</p>
      <button type="button" onClick={copyCodes}>{t('coursePractice.live.result.copy')}</button>
     </div>
     {copyMessage&&<p className="cr05-result-copy-message" role="status">{copyMessage}</p>}
    </article>
   </section>}
  </div>
  <footer className={`cr05-result-actions${isSuccess?' cr05-result-actions-success':''}`}>
   {isSuccess&&<button type="button" className="cr05-result-home" onClick={onHome}>{t('coursePractice.live.result.home')}</button>}
   <button type="button" className="cr05-result-retry" onClick={onReset}>{t('coursePractice.live.result.restart')}</button>
  </footer>
  <span className="cr05-result-home-indicator" aria-hidden="true"/>
 </main>;
}
function CoursePracticeResultStat({tone,label,value}:{tone:'success'|'failure'|'elapsed'|'difficulty';label:string;value:string}){
 return <div className={`cr05-result-stat cr05-result-stat-${tone}`}>
  <span className="cr05-result-stat-label">{label}</span>
  <strong>{value}</strong>
 </div>;
}
function getCoursePeriodRange(period:string){
 const match=period.match(/(\d+)\s*-\s*(\d+)/);
 if(!match)return null;
 const start=Number(match[1]);
 const end=Number(match[2]);
 if(start<1||end>6||end<start)return null;
 return {start,span:end-start+1};
}
function CoursePracticeTimetable({courses}:{courses:Course[]}){
 const {t}=useTranslation();
 return <section className="cr05-result-schedule" aria-label={t('coursePractice.live.result.scheduleTitle')}>
  <span className="cr05-result-schedule-spacer" aria-hidden="true"/>
  <h2>{t('coursePractice.live.result.scheduleTitle')}</h2>
  <div className="cr05-result-timetable">
   {coursePracticeWeekdays.map(([day,key])=><div className="cr05-result-day" key={day}>
    <span className="cr05-result-weekday">{t(`coursePractice.live.result.days.${key}`)}</span>
    <div className="cr05-result-day-slots">
     {Array.from({length:6},(_,index)=><span className="cr05-result-slot" style={{gridRow:index+1}} key={`slot-${day}-${index}`} aria-hidden="true"/>)}
     {courses.filter(course=>course.day===day).map(course=>{
      const range=getCoursePeriodRange(course.period);
      return range?<span className="cr05-result-course-block" style={{gridRow:`${range.start} / span ${range.span}`}} key={course.id} aria-label={`${course.name}, ${t(`coursePractice.live.result.days.${key}`)}, ${localizedCoursePeriod(course.period,t)}`}>{course.name}</span>:null;
     })}
    </div>
   </div>)}
  </div>
 </section>;
}
function CoursePracticeQueueScreen({mode,queue}:{mode:'normal'|'hard';queue:number}){
 const {t}=useTranslation();
 const initialQueue=mode==='normal'?40:250;
 const decreasePerSecond=mode==='normal'?10:25;
 const etaSeconds=Math.ceil(queue/decreasePerSecond);
 const progress=Math.min(100,Math.round(39+61*(1-queue/initialQueue)));
 const eta=`${String(Math.floor(etaSeconds/60)).padStart(2,'0')}:${String(etaSeconds%60).padStart(2,'0')}`;
 return <main className="cr05-queue-screen">
  <div className="cr05-status" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span>
  </div>
  <section className="cr05-queue-content">
   <div className="cr05-top-space" aria-hidden="true"/>
   <div className="cr05-queue-body">
    <span className={`cr05-mode-badge ${mode}`}>{t(`coursePractice.mode.${mode==='normal'?'normalBadge':'hardBadge'}`)}</span>
    <h1>{t('coursePractice.queue.title')}</h1>
    <p className="cr05-description">{t('coursePractice.queue.description')}</p>
    <div className="cr05-mascot-space" aria-hidden="true"/>
    <img className="cr05-mascot" src={qa01MascotStudy} alt=""/>
    <div className="cr05-card-space" aria-hidden="true"/>
    <section className="cr05-queue-card" aria-label={t('coursePractice.queue.progressLabel',{percent:progress})}>
     <div className="cr05-queue-row">
      <div className="cr05-queue-copy">
       <span>{t('coursePractice.queue.positionLabel')}</span>
       <strong>{t('coursePractice.queue.ahead',{count:queue})}</strong>
      </div>
      <span className="cr05-eta">{t('coursePractice.queue.opening',{time:eta})}</span>
     </div>
     <div className="cr05-progress-track" role="progressbar" aria-label={t('coursePractice.queue.progressLabel',{percent:progress})} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
      <span style={{width:`${progress}%`}}/>
     </div>
    </section>
   </div>
  </section>
  <div className="cr05-home-indicator" aria-hidden="true"/>
 </main>;
}
function CoursePracticeModeScreen({mode,onModeChange,practiceMethod,onPracticeMethodChange,onBack,onStart}:{mode:'normal'|'hard';onModeChange:(mode:'normal'|'hard')=>void;practiceMethod:'basket'|'courses';onPracticeMethodChange:(method:'basket'|'courses')=>void;onBack:()=>void;onStart:()=>void}){
 const {t}=useTranslation();
 const methods:[typeof practiceMethod,string,string][]=[
  ['basket','coursePractice.mode.basket','coursePractice.mode.basketDescription'],
  ['courses','coursePractice.mode.courses','coursePractice.mode.coursesDescription']
 ];
 const difficulties:[typeof mode,string,string][]=[
  ['normal','coursePractice.mode.normalBadge','coursePractice.mode.normalQueue'],
  ['hard','coursePractice.mode.hardBadgeShort','coursePractice.mode.hardQueue']
 ];
 return <main className="cr04-page">
  <div className="on01-status" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span>
  </div>
  <div className="cr04-content">
   <header className="cr04-topbar">
    <button type="button" className="cr04-back" aria-label={t('courseSearch.back')} onClick={onBack}><img src={on02BackIcon} alt=""/></button>
    <span aria-hidden="true"/>
   </header>
   <section className="cr04-heading">
    <h1>{t('coursePractice.mode.title')}</h1>
    <p>{t('coursePractice.mode.description')}</p>
   </section>
   <div className="cr04-method-list" role="radiogroup" aria-label={t('coursePractice.mode.methodLabel')}>
    {methods.map(([id,title,description])=><button type="button" role="radio" aria-checked={practiceMethod===id} className={`cr04-method-option${practiceMethod===id?' selected':''}`} key={id} onClick={()=>onPracticeMethodChange(id)}>
     <span className="cr04-method-copy"><strong>{t(title)}</strong><span>{t(description)}</span></span>
     <span className="cr04-method-check"><img src={checkIcon} alt=""/></span>
    </button>)}
   </div>
   <div className="cr04-space-18" aria-hidden="true"/>
   <section className="cr04-difficulty-heading">
    <h2>{t('coursePractice.mode.difficulty')}</h2>
    <p>{t('coursePractice.mode.difficultyDescription')}</p>
   </section>
   <div className="cr04-space-10" aria-hidden="true"/>
   <div className="cr04-difficulty-panel" role="radiogroup" aria-label={t('coursePractice.mode.difficultyLabel')}>
    <div className="cr04-difficulty-options">
     {difficulties.map(([id,badge,queue])=><button type="button" role="radio" aria-checked={mode===id} className={`cr04-difficulty-option${mode===id?' selected':''}`} key={id} onClick={()=>onModeChange(id)}>
      <span className="cr04-difficulty-row">
       <span className={`cr04-difficulty-badge ${id}`}>{t(badge)}</span>
       <span className="cr04-difficulty-check"><img src={on02CheckIcon} alt=""/></span>
      </span>
      <span className="cr04-difficulty-queue">{t(queue)}</span>
     </button>)}
    </div>
   </div>
  </div>
  <button type="button" className="cr04-start" onClick={onStart}>{t('coursePractice.mode.start')}</button>
  <div className="cr04-home-indicator" aria-hidden="true"/>
 </main>;
}
const courseRegistrationMock={semesterYear:2026,studentNumber:'20260000',studentName:'Nguyen An'};
function CourseRegistrationMenu({message,onMessage,onDismissMessage,onShowCourses,onStartPractice,onBack}:{message:'notice'|'lookup'|null;onMessage:(message:'notice'|'lookup')=>void;onDismissMessage:()=>void;onShowCourses:()=>void;onStartPractice:()=>void;onBack:()=>void}){
 const {t}=useTranslation();
 const menuItems=[
  {id:'notice',icon:crMainBellIcon,title:'courseMain.noticeTitle',description:'courseMain.noticeDescription',onClick:()=>onMessage('notice')},
  {id:'lookup',icon:crMainLookupIcon,title:'courseMain.lookupTitle',description:'courseMain.lookupDescription',onClick:()=>onMessage('lookup')},
  {id:'basket',icon:crMainCartIcon,title:'courseMain.basketTitle',description:'courseMain.basketDescription',onClick:onShowCourses},
  {id:'registration',icon:crMainRegisterIcon,title:'courseMain.registrationTitle',description:'courseMain.registrationDescription',onClick:onStartPractice}
 ] as const;
 return <main className="cr02-search-screen cr-main-screen">
  <header className="cr02-school-header cr-main-header">
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
   </div>
   <div className="cr-main-title-row">
     <button type="button" className="cr-main-back" aria-label={t('courseSearch.back')} onClick={onBack}><ChevronLeft size={24} aria-hidden="true"/></button>
    <strong>{t('courseMain.header')}</strong>
    <span className="cr-main-settings" aria-hidden="true"><img src={crMainGearIcon} alt=""/></span>
   </div>
  </header>
  <div className="cr-main-content">
   <section className="cr-main-student" aria-label={t('courseMain.studentInfo')}>
    <strong className="cr-main-semester">{t('courseMain.semester',{year:courseRegistrationMock.semesterYear})}</strong>
    <p className="cr-main-student-copy">{`${courseRegistrationMock.studentNumber}  ${courseRegistrationMock.studentName}`}</p>
    <p className="cr-main-student-copy">{`${t('courseMain.department')}  ${t('courseMain.exchangeStudent')}`}</p>
   </section>
   <nav className="cr-main-menu" aria-label={t('courseMain.menuLabel')}>
    {menuItems.map(({id,icon,title,description,onClick})=><div className="cr-main-menu-entry" key={id}>
     <button type="button" className="cr-main-menu-item" data-menu-id={id} onClick={onClick}>
     <span className="cr-main-menu-icon"><img src={icon} alt=""/></span>
     <span className="cr-main-menu-copy"><strong>{t(title)}</strong><small>{t(description)}</small></span>
     <span className="cr-main-menu-chevron"><img src={crMainChevronRightIcon} alt=""/></span>
     </button>
     <span className="cr-main-menu-divider" aria-hidden="true"/>
    </div>)}
   </nav>
  </div>
  {message&&<div className="cr-main-modal-shade">
   <section className="cr-main-modal" role="dialog" aria-modal="true" aria-labelledby="cr-main-modal-title">
    <h2 id="cr-main-modal-title">{t(`courseMain.${message}Title`)}</h2>
    <p>{t(`courseMain.${message}Message`)}</p>
    <button type="button" onClick={onDismissMessage}>{t('courseMain.confirm')}</button>
   </section>
  </div>}
 </main>;
}
function CoursePracticeIntro({onStart}:{onStart:()=>void}){
 const {t}=useTranslation();
 const steps=[
  {key:'search',icon:cr01StepSearchIcon},
  {key:'basket',icon:cr01StepCartIcon},
  {key:'practice',icon:cr01StepClockIcon}
 ] as const;
 return <main className="cr01-page">
  <div className="cr01-status-bar" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="cr01-status-icons"><span className="cr01-signal"><i/><i/><i/><i/></span><span className="cr01-battery"><i/></span></span>
  </div>
  <header className="cr01-header">
   <strong>{t('coursePractice.header')}</strong>
   <span className="cr01-dday">{t('coursePractice.dday')}</span>
  </header>
  <section className="cr01-intro">
   <h1><span>{t('home.banner.titleFirst')}</span><span>{t('home.banner.titleSecond')}</span></h1>
   <p>{t('coursePractice.description')}</p>
  </section>
  <h2 className="cr01-sequence-title">{t('coursePractice.sequence')}</h2>
  <div className="cr01-steps" aria-label={t('coursePractice.sequence')}>
   {steps.map(({key,icon})=><div className="cr01-step-row" key={key}>
    <span className="cr01-step-icon"><img src={icon} alt=""/></span>
    <span className="cr01-step-copy">
     <strong>{t(`coursePractice.steps.${key}.title`)}</strong>
     <span>{t(`coursePractice.steps.${key}.description`)}</span>
    </span>
    <span className="cr01-step-label">{t(`coursePractice.steps.${key}.label`)}</span>
   </div>)}
  </div>
  <p className="cr01-tip">
   <span>{t('coursePractice.tipFirst')}</span>
   <span><strong>{t('coursePractice.tipStrong')}</strong>{t('coursePractice.tipEnd')}</span>
  </p>
  <button type="button" className="cr01-start-button" onClick={onStart}>{t('coursePractice.start')}</button>
 </main>;
}
type CourseSearchTab='area'|'offered'|'retake';
const courseInitials=['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const courseIndexItems=['#','ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ','A','•','F','•','K','•','P','•','U','•','Z'];
function getCourseInitial(name:string){
 const code=name.trim().charCodeAt(0);
 return code>=0xac00&&code<=0xd7a3?courseInitials[Math.floor((code-0xac00)/588)]: '#';
}
function CourseSearchScreen({search,onSearchChange,basket,onToggleCourse,onBack,onShowBasket}:{search:string;onSearchChange:(value:string)=>void;basket:Course[];onToggleCourse:(course:Course)=>void;onBack:()=>void;onShowBasket:()=>void}){
 const {t}=useTranslation();
 const [activeTab,setActiveTab]=useState<CourseSearchTab>('offered');
 const [activeArea,setActiveArea]=useState<'all'|'전공'|'교양'>('all');
 const query=search.trim().toLocaleLowerCase();
 const courses=sampleCourses
  .filter(()=>activeTab!=='retake')
  .filter(course=>activeTab!=='area'||activeArea==='all'||course.category===activeArea)
  .filter(course=>course.name.toLocaleLowerCase().includes(query)||course.id.toLocaleLowerCase().includes(query))
  .sort((a,b)=>a.name.localeCompare(b.name,'ko'));
 const groups=courses.reduce<Array<{initial:string;courses:Course[]}>>((items,course)=>{
  const initial=getCourseInitial(course.name);
  const group=items.find(item=>item.initial===initial);
  if(group)group.courses.push(course);
  else items.push({initial,courses:[course]});
  return items;
 },[]);
 const tabs:[CourseSearchTab,string][]=[
  ['area','courseSearch.tabs.area'],
  ['offered','courseSearch.tabs.offeredShort'],
  ['retake','courseSearch.tabs.retake']
 ];
 const empty=courses.length===0;
 const backIcon=empty?cr02EmptyBackIcon:cr02SearchBackIcon;
 const searchIcon=empty?cr02EmptySearchIcon:cr02SearchIcon;
 const areaOptions:[typeof activeArea,string][]=[
  ['all','courseSearch.categories.all'],
  ['전공','courseSearch.categories.major'],
  ['교양','courseSearch.categories.general']
 ];
 return <main className="cr02-search-screen cr02-course-search-screen">
  <header className="cr02-school-header">
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
   </div>
   <div className="cr02-title-row cr02-title-row--no-badge">
    <button type="button" className="cr02-back" aria-label={t('courseSearch.back')} onClick={onBack}><img src={backIcon} alt=""/></button>
    <strong>{t('courseSearch.header')}</strong>
   </div>
  </header>
  <div className="cr02-toolbar">
   <div className="cr02-filter-tabs" role="tablist">
    {tabs.map(([key,label])=><button type="button" role="tab" aria-selected={activeTab===key} className={activeTab===key?'active':''} key={key} onClick={()=>setActiveTab(key)}>{t(label)}</button>)}
   </div>
   <label className="cr02-search-field">
    <img src={searchIcon} alt=""/>
    <input type="text" aria-label={t('courseSearch.searchPlaceholder')} placeholder={t('courseSearch.searchPlaceholderShort')} value={search} onChange={event=>onSearchChange(event.target.value)}/>
   </label>
  </div>
  {activeTab==='area'&&<div className="cr02-area-filters" role="group" aria-label={t('courseSearch.categoryFilter')}>
   {areaOptions.map(([value,label])=><button type="button" key={value} className={activeArea===value?'active':''} aria-pressed={activeArea===value} onClick={()=>setActiveArea(value)}>{t(label)}</button>)}
  </div>}
  <div className={`cr02-results${empty?' is-empty':''}`}>
   {empty?<div className="cr02-empty-state">
    <p>{t('courseSearch.empty')}</p>
    <img src={qa01MascotSad} alt=""/>
   </div>:<>
    {groups.map(group=><section className="cr02-course-group" key={group.initial} aria-label={group.initial}>
     <div className="cr02-group-heading"><span>{group.initial}</span></div>
     <div className="cr02-group-rule"/>
     {group.courses.map(course=>{
      const added=basket.some(item=>item.id===course.id);
      return <Fragment key={course.id}>
       <div className="cr02-course-row">
        <p><span>[{course.id}]</span><span>{course.name}</span></p>
        <button type="button" className={added?'added':''} aria-pressed={added} onClick={()=>onToggleCourse(course)}>{t(added?'courseSearch.added':'courseSearch.add')}</button>
       </div>
       <div className="cr02-course-separator"/>
      </Fragment>;
     })}
    </section>)}
    <div className="cr02-initial-index" aria-hidden="true">{courseIndexItems.map((item,index)=><span className={item==='•'?'separator':''} key={`${item}-${index}`}>{item}</span>)}</div>
   </>}
  </div>
  <nav className="cr02-app-tabs" aria-label={t('courseSearch.navigationLabel')}>
   <button type="button" className="active" aria-current="page" disabled><span>{t('courseSearch.footer.offered')}</span><span>{t('courseSearch.footer.search')}</span></button>
   <button type="button" onClick={onShowBasket}><span>{t('courseSearch.footer.basket')}</span><span>{t('courseSearch.footer.basketHistory')}</span></button>
   <button type="button" disabled><span>{t('courseSearch.footer.registration')}</span><span>{t('courseSearch.footer.registrationHistory')}</span></button>
  </nav>
 </main>;
}
function CourseBasketScreen({basket,onRemoveCourse,onShowCourses}:{basket:Course[];onRemoveCourse:(courseId:string)=>void;onShowCourses:()=>void}){
 const {t}=useTranslation();
 const totalCredits=basket.reduce((total,course)=>total+course.credits,0);
 return <main className="cr02-search-screen cr03-basket-screen">
  <header className="cr02-school-header">
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
   </div>
   <div className="cr02-title-row cr02-title-row--no-badge">
    <button type="button" className="cr02-back" aria-label={t('courseSearch.back')} onClick={onShowCourses}><img src={cr02SearchBackIcon} alt=""/></button>
    <strong>{t('courseSearch.header')}</strong>
   </div>
  </header>
  {basket.length>0&&<>
   <div className="cr03-summary" aria-live="polite">{t('courseBasket.summary',{count:basket.length,credits:totalCredits})}</div>
   <div className="cr03-summary-separator"/>
  </>}
  <div className={`cr02-results cr03-results${basket.length===0?' is-empty':''}`}>
   {basket.length>0?basket.map(course=><Fragment key={course.id}>
    <article className="cr03-course-row">
     <div className="cr03-course-copy">
      <p className="cr03-course-title"><span className="cr03-course-code">[{course.id}]</span>{' '}{course.name}</p>
      <div className="cr03-course-details">{localizedCourseDetails(course,t)}</div>
     </div>
     <button type="button" className="cr03-remove" aria-label={`${t('courseBasket.remove')} ${course.name}`} onClick={()=>onRemoveCourse(course.id)}>{t('courseBasket.remove')}</button>
    </article>
    <div className="cr03-course-separator"/>
   </Fragment>):<div className="cr03-empty-state">
    <p>{t('courseSearch.empty')}</p>
   </div>}
  </div>
  <nav className="cr02-app-tabs" aria-label={t('courseSearch.navigationLabel')}>
   <button type="button" onClick={onShowCourses}><span>{t('courseSearch.footer.offered')}</span><span>{t('courseSearch.footer.search')}</span></button>
   <button type="button" className="active" aria-current="page" disabled><span>{t('courseSearch.footer.basket')}</span><span>{t('courseSearch.footer.basketHistory')}</span></button>
   <button type="button" disabled><span>{t('courseSearch.footer.registration')}</span><span>{t('courseSearch.footer.registrationHistory')}</span></button>
  </nav>
 </main>;
}
function LibraryPage(){
 const {t}=useTranslation();
 const rules=['checkIn','seatBreak','returnItems','lateEntry'] as const;
 const places=[{key:'laptop',icon:lb01LaptopIcon},{key:'quietStudy',icon:lb01BookIcon},{key:'groupStudy',icon:lb01UsersIcon},{key:'food',icon:lb01FoodIcon}] as const;
 const hours=[{label:'readingRooms',value:'readingHours'},{label:'materialsLoans',value:'weekdayHours'},{label:'weekends',value:'closed'}] as const;
 return <main className="lb01-page">
  <header className="lb01-header">
   <div className="home-status-bar" aria-hidden="true"><strong>9:41</strong><span className="home-status-icons"><span className="home-signal"><i/><i/><i/><i/></span><span className="home-battery"><i/></span></span></div>
   <div className="lb01-title-row"><h1>{t('library.title')}</h1><Link to="/notifications" state={{notificationFrom:'/library'}} aria-label={t('home.notifications')}><img src={lb01BellIcon} alt=""/></Link></div>
   <div className="lb01-intro">
    <div className="lb01-intro-copy"><h2><span>{t('library.introFirst')}</span><span>{t('library.introSecond')}</span></h2><p>{t('library.branch')}</p></div>
    <div className="lb01-hero-icon"><img src={lb01HeroBookIcon} alt=""/></div>
   </div>
  </header>
  <div className="lb01-content">
   <section className="lb01-section" data-fact-verification={libraryInformationVerification.accessRules}>
    <div className="lb01-section-heading"><h2>{t('library.rulesTitle')}</h2><Link to="/library/rules"><span>{t('library.viewAll')}</span><img src={lb01ChevronIcon} alt=""/></Link></div>
    <div className="lb01-card lb01-rule-card">
     {rules.map((key,index)=><Fragment key={key}><article className="lb01-rule-row"><span className="lb01-rule-number">{index+1}</span><div className="lb01-rule-copy"><h3>{t(`library.rules.${key}.title`)}</h3><p>{t(`library.rules.${key}.description`)}</p></div></article>{index<rules.length-1&&<div className="lb01-divider"/>}</Fragment>)}
    </div>
   </section>
   <section className="lb01-section" data-fact-verification={libraryInformationVerification.operatingHours}>
    <div className="lb01-section-heading"><h2>{t('library.hoursTitle')}</h2></div>
    <div className="lb01-card lb01-hours-card">
     {hours.map((row,index)=><Fragment key={row.label}><div className="lb01-hours-row"><span>{t(`library.hours.${row.label}`)}</span><strong>{t(`library.hours.${row.value}`)}</strong></div>{index<hours.length-1&&<div className="lb01-divider"/>}</Fragment>)}
    </div>
    <p className="lb01-hours-note">{t('library.hours.notice')}</p>
   </section>
   <section className="lb01-section">
    <div className="lb01-section-heading"><h2>{t('library.activitiesTitle')}</h2></div>
    <div className="lb01-card lb01-activities-card">
     {places.map((place,index)=><Fragment key={place.key}><article className="lb01-place-row"><span className="lb01-place-icon"><img src={place.icon} alt=""/></span><div className="lb01-place-copy"><h3>{t(`library.activities.${place.key}.title`)}</h3><p>{t(`library.activities.${place.key}.location`)}</p></div><span className="lb01-place-tag">{t(`library.activities.${place.key}.tag`)}</span></article>{index<places.length-1&&<div className="lb01-divider"/>}</Fragment>)}
    </div>
   </section>
   <Link to="/library/seat-guide" className="lb01-seat-banner"><span><strong>{t('library.seatBanner.title')}</strong><span>{t('library.seatBanner.action')}</span></span><img src={lb01ChevronWhiteIcon} alt=""/></Link>
  </div>
 </main>;
}
function LibraryRulesPage(){
 const {t}=useTranslation();
 const rules=['leaveBelongings','leaveWithoutReturning','lateEntry','weekendBorrowing','eatInWrongPlace','typeInQuietRoom','soloStudyRoomBooking','qrScreenshot'] as const;
 return <main className="lb02-page">
  <div className="on01-status lb02-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="lb02-scroll">
   <header className="lb02-topbar">
    <Link to="/library" className="lb02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link>
    <h1>{t('library.rulesPage.header')}</h1>
    <span className="lb02-topbar-space" aria-hidden="true"/>
   </header>
   <section className="lb02-heading">
    <h2>{t('library.rulesPage.title')}</h2>
    <p>{t('library.rulesPage.description')}</p>
   </section>
   <ol className="lb02-card" data-fact-verification={libraryInformationVerification.accessRules}>
    {rules.map((key,index)=><li className="lb02-rule-row" key={key}>
     <span className="lb02-number" aria-hidden="true">{index+1}</span>
     <div className="lb02-rule-copy">
      <h3>{t(`library.rulesPage.items.${key}.title`)}</h3>
      <p>{t(`library.rulesPage.items.${key}.description`)}</p>
     </div>
    </li>)}
   </ol>
  </div>
  <div className="lb02-home-indicator" aria-hidden="true"/>
 </main>;
}
function LibrarySeatGuidePage(){
 const {t}=useTranslation();
 const steps=[{key:'install',icon:lb03StepPhoneIcon},{key:'selectSeat',icon:lb03StepSeatIcon},{key:'enter',icon:lb03StepEnterIcon},{key:'useAndReturn',icon:cr01StepClockIcon}] as const;
 return <main className="lb03-page">
  <div className="on01-status lb03-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="lb03-scroll">
   <header className="lb03-topbar">
    <Link to="/library" className="lb03-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link>
    <h1>{t('library.seatGuide.header')}</h1>
    <span className="lb03-topbar-space" aria-hidden="true"/>
   </header>
   <section className="lb03-heading">
    <h2><span>{t('library.seatGuide.titleFirst')}</span><span>{t('library.seatGuide.titleSecond')}</span></h2>
    <p>{t('library.seatGuide.description')}</p>
   </section>
   <section className="lb03-steps" aria-labelledby="lb03-steps-title">
    <h3 id="lb03-steps-title">{t('library.seatGuide.stepsTitle')}</h3>
    <div className="lb03-card" data-fact-verification={libraryInformationVerification.accessRules}>
     {steps.map((step,index)=><article className="lb03-step-row" key={step.key}>
      <span className="lb03-step-icon"><img src={step.icon} alt=""/></span>
      <div className="lb03-step-copy">
       <h4>{t(`library.seatGuide.steps.${step.key}.title`)}</h4>
       <p>{t(`library.seatGuide.steps.${step.key}.description`)}</p>
      </div>
      <span className="lb03-step-chip">{t('library.seatGuide.stepLabel',{number:index+1})}</span>
     </article>)}
    </div>
   </section>
   <section className="lb03-note">
    <p>{t('library.seatGuide.noteFirst')}</p>
    <strong>{t('library.seatGuide.noteEmphasis')}</strong>
   </section>
  </div>
  <div className="lb03-home-indicator" aria-hidden="true"/>
 </main>;
}
type MyLoadState<T>={status:'loading';key:string}|{status:'error';key:string}|{status:'ready';key:string;data:T};
function useMyActivity(accessToken:string,language:Language,kind:'questions'|'answers',page:number,onUnauthorized:(reason:'unauthorized')=>void,hasAnswer=false){
 const [revision,setRevision]=useState(0);
 const key=JSON.stringify([accessToken,language,kind,page,hasAnswer,revision]);
 const [state,setState]=useState<MyLoadState<MyActivityResult>>({status:'loading',key});
 useEffect(()=>{
  let active=true;
  setState({status:'loading',key});
  void getMyActivity(accessToken,language,kind,page,hasAnswer).then(data=>{
   if(active)setState({status:'ready',key,data});
  }).catch((error:unknown)=>{
   if(!active)return;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load my activity.',error);
   setState({status:'error',key});
  });
  return ()=>{active=false};
 },[accessToken,language,kind,page,hasAnswer,key,onUnauthorized]);
 return {state:state.key===key?state:{status:'loading',key} as const,retry:()=>setRevision(value=>value+1)};
}
function MyPage({session,accessToken,onProfile,onUnauthorized,onLogout,error}:{session:Session;accessToken:string;onProfile:(user:ApiUser)=>void;onUnauthorized:(reason:'unauthorized')=>void;onLogout:()=>void;error:ApiErrorCode|null}){
 const {t}=useTranslation();
 const [profile,setProfile]=useState<'loading'|'ready'|'error'>('loading');
 const [profileRetry,setProfileRetry]=useState(0);
 useEffect(()=>{
  let active=true;
  setProfile('loading');
  void getCurrentUser(accessToken).then(user=>{
   if(!active)return;
   if(!hasOnboardingDetails(user))throw new ApiError('invalid_response');
   onProfile(user);
   setProfile('ready');
  }).catch((error:unknown)=>{
   if(!active)return;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load profile.',error);
   setProfile('error');
  });
  return ()=>{active=false};
 },[accessToken,onProfile,onUnauthorized,profileRetry]);
 const isLocal=session.role==='local';
 const activity=useMyActivity(accessToken,session.language,isLocal?'answers':'questions',0,onUnauthorized);
 const activityRows=activity.state.status==='ready'?activity.state.data.content.slice(0,2):[];
 const shortcuts:{label:string;icon:string;to?:string;state?:{notificationFrom:string}}[]=[
  {label:t('myPage.shortcuts.questions'),icon:my01ShortcutChatIcon,to:'/my/activity'},
  {label:t('myPage.shortcuts.language'),icon:my01GlobeIcon,to:'/my/language'},
  {label:t('myPage.shortcuts.notifications'),icon:my01BellIcon,to:'/notifications',state:{notificationFrom:'/my'}}
 ];
 return <main className="my-page">
  <div className="my-status-bar" aria-hidden="true">
   <strong>9:41</strong>
   <span className="my-status-icons"><span className="my-signal"><i/><i/><i/><i/></span><span className="my-battery"><i/></span></span>
  </div>
  <span className="my-settings-icon" aria-hidden="true"><img src={my01GearIcon} alt=""/></span>
  <img className="my-mascot" src={qa01MascotStudy} alt=""/>
  <div className="my-page-content">
   <section className="my-profile">
    {profile==='ready'?<><h1 className="my-greeting"><span><strong>{session.name}</strong>{session.language==='ko'?t('myPage.nameSuffix'):''}</span><span>{t('myPage.greetingLine')}</span></h1>
    <div className="my-profile-meta"><span className="my-role-badge">{t(`myPage.roles.${session.role}`)}</span><span className="my-email">{session.email??''}</span></div></>:<p className="my-activity-empty" role={profile==='error'?'alert':'status'}>{t(profile==='error'?'myPage.profileError':'myPage.loading')}{profile==='error'&&<> <button type="button" onClick={()=>setProfileRetry(value=>value+1)}>{t('myPage.retry')}</button></>}</p>}
   </section>
   <div className="my-shortcuts">
    {shortcuts.map(shortcut=>{
     const content=<><span className="my-shortcut-icon"><img src={shortcut.icon} alt=""/></span><span className="my-shortcut-label">{shortcut.label}</span></>;
     return shortcut.to
      ?<Link className="my-shortcut" key={shortcut.label} to={shortcut.to} state={shortcut.state}>{content}</Link>
      :<div className="my-shortcut" key={shortcut.label}>{content}</div>;
    })}
   </div>
   <section className="my-activity-card">
    <div className="my-activity-heading"><h2><span>{t(isLocal?'myPage.activity.answers':'myPage.activity.questions')}</span>{activity.state.status==='ready'&&<strong>{activity.state.data.totalElements}</strong>}</h2><Link to="/my/activity" className="my-view-all">{t('myPage.viewAll')}</Link></div>
    <p className="my-activity-recent">{t('myPage.recentItems')}</p>
    <div className="my-activity-list">
     {activity.state.status==='loading'?<p className="my-activity-empty" role="status">{t('myPage.loading')}</p>:activity.state.status==='error'?<p className="my-activity-empty" role="alert">{t('myPage.activityError')} <button type="button" onClick={activity.retry}>{t('myPage.retry')}</button></p>:activityRows.length?activityRows.map(row=><Link className="my-activity-row" key={row.answerId??row.question.id} to={`/qna/${row.question.id}`}><p>{activityTitle(row)}</p>{row.isAccepted&&<span className="my-accepted-badge">{t(isLocal?'myPage.acceptedAnswer':'myPage.acceptedQuestion')}</span>}</Link>):<p className="my-activity-empty">{t('myPage.emptyActivity')}</p>}
    </div>
   </section>
    <Link to="/my/language" className="my-language-card"><strong>{t('myPage.translationLanguage')}</strong><span>{languageNames[session.language]}<img src={my01ChevronRightIcon} alt=""/></span></Link>
    {error&&<p className="my-logout-error" role="alert">{t(`auth.errors.${error}`)}</p>}
    <button type="button" className="my-logout-button" onClick={onLogout}>{t('myPage.logout')}</button>
  </div>
 </main>;
}
function MyLanguageSettingsPage({language,onLanguageChange,saving,error,accessToken,onUnauthorized}:{language:Language;onLanguageChange:(language:Language)=>Promise<boolean>;saving:boolean;error:string|null;accessToken?:string;onUnauthorized:(reason:'unauthorized')=>void}){
  const {t}=useTranslation();
  const [pickerOpen,setPickerOpen]=useState(false);
  useEffect(()=>{
   if(!pickerOpen)return;
   const closeOnEscape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!saving)setPickerOpen(false)};
   window.addEventListener('keydown',closeOnEscape);
   return()=>window.removeEventListener('keydown',closeOnEscape);
  },[pickerOpen,saving]);
  return <main className="my03-page">
   <div className="my-status-bar" aria-hidden="true">
    <strong>9:41</strong>
    <span className="my-status-icons"><span className="my-signal"><i/><i/><i/><i/></span><span className="my-battery"><i/></span></span>
   </div>
   <div className="my03-scroll">
    <header className="my03-topbar">
     <Link to="/my" className="my03-back" aria-label={t('myPage.backToMy')}><img src={my03BackIcon} alt=""/></Link>
    </header>
    <section className="my03-title"><h1>{t('myPage.settingsTitle')}</h1></section>
    <section className="my03-language-section">
     <button type="button" className="my03-language-row" onClick={()=>setPickerOpen(true)} aria-haspopup="dialog" aria-expanded={pickerOpen} aria-label={`${t('myPage.translationLanguage')}: ${languageNames[language]}`}>
      <strong>{t('myPage.translationLanguage')}</strong>
      <span>{languageNames[language]}</span>
      <img src={my03ChevronRightIcon} alt=""/>
     </button>
     <div className="my03-language-note">
      <p>{t('myPage.translationNoticeFirst')}<br/>{t('myPage.translationNoticeSecond')}</p>
     </div>
    </section>
    <div className="my03-divider" aria-hidden="true"/>
    {import.meta.env.VITE_NOTIFICATION_SETTINGS_ENABLED==='true'&&accessToken&&<NotificationSettings accessToken={accessToken} onUnauthorized={onUnauthorized}/>}
   </div>
   <div className="my03-home-indicator" aria-hidden="true"/>
   {pickerOpen&&<div className="my03-picker-shade" onClick={()=>{if(!saving)setPickerOpen(false)}}>
    <section className="my03-picker" role="dialog" aria-modal="true" aria-labelledby="my03-picker-title" onClick={event=>event.stopPropagation()}>
     <header className="my03-picker-header">
      <h2 id="my03-picker-title">{t('myPage.chooseLanguage')}</h2>
      <button type="button" className="my03-picker-close" disabled={saving} aria-label={t('myPage.closeLanguageSelector')} onClick={()=>setPickerOpen(false)}><X size={20}/></button>
     </header>
     <div className="my03-language-options" role="radiogroup" aria-label={t('myPage.translationLanguage')}>
      {myLanguageOptions.map(option=><button type="button" role="radio" disabled={saving} aria-checked={language===option} className={`my03-language-option${language===option?' selected':''}`} key={option} onClick={()=>{void onLanguageChange(option).then(success=>{if(success)setPickerOpen(false)})}}>
       <span>{languageNames[option]}</span><span className="my03-radio" aria-hidden="true"/>
      </button>)}
     </div>
     {saving&&<p className="my03-save-status" role="status">{t('myPage.savingLanguage')}</p>}
     {error&&<p className="my03-save-status" role="alert">{t(error)}</p>}
    </section>
   </div>}
  </main>;
}
function activityTitle(entry:MyActivityEntry):string{
 const question=entry.question;
 return question.translationStatus==='translated'&&question.translated?question.translated.title:question.original.title;
}
function MyActivityPage({session,accessToken,onUnauthorized}:{session:Session;accessToken:string;onUnauthorized:(reason:'unauthorized')=>void}){
 const {t}=useTranslation();
 const [activeTab,setActiveTab]=useState<'questions'|'answers'>(session.role==='local'?'answers':'questions');
 const [answeredOnly,setAnsweredOnly]=useState(false);
 const [questionPage,setQuestionPage]=useState(0);
 const [answerPage,setAnswerPage]=useState(0);
 const questions=useMyActivity(accessToken,session.language,'questions',questionPage,onUnauthorized,answeredOnly);
 const answers=useMyActivity(accessToken,session.language,'answers',answerPage,onUnauthorized);
 const active=activeTab==='questions'?questions:answers;
 const activePage=activeTab==='questions'?questionPage:answerPage;
 const setPage=activeTab==='questions'?setQuestionPage:setAnswerPage;
 const data=active.state.status==='ready'?active.state.data:null;
 const visibleItems=data?.content??[];
 const showFilter=activeTab==='questions';
 const filterEmpty=activeTab==='questions'&&answeredOnly&&data!==null&&data.totalElements===0;

 return <main className="my02-page">
  <Qa03StatusBar/>
  <div className="my02-scroll">
   <header className="my02-topbar">
    <Link to="/my" className="my02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link>
    <h1>{t('myActivity.title')}</h1>
    <span className="my02-header-placeholder" aria-hidden="true"/>
   </header>
   <div className="my02-tabs" role="tablist" aria-label={t('myActivity.title')}>
    {(['questions','answers'] as const).map(tab=>{const state=tab==='questions'?questions.state:answers.state;return <button type="button" role="tab" aria-selected={activeTab===tab} className={`my02-tab${activeTab===tab?' active':''}`} key={tab} onClick={()=>setActiveTab(tab)}><span>{t(`myActivity.tabs.${tab}`)}</span>{state.status==='ready'&&<strong>{state.data.totalElements}</strong>}</button>})}
   </div>
   {showFilter&&<div className="my02-filter"><button type="button" className="qa01-completed-filter" aria-pressed={answeredOnly} onClick={()=>{setQuestionPage(0);setAnsweredOnly(value=>!value)}}><span className={`qa01-checkbox${answeredOnly?' selected':''}`}><img src={qa01CheckIcon} alt=""/></span><span>{t('myActivity.answeredOnly')}</span></button></div>}
   {active.state.status==='loading'?<p className="my02-filter-empty" role="status">{t('myPage.loading')}</p>:active.state.status==='error'?<p className="my02-filter-empty" role="alert">{t('myPage.activityError')} <button type="button" onClick={active.retry}>{t('myPage.retry')}</button></p>:visibleItems.length>0
    ?<section className="my02-list">{visibleItems.map(entry=><MyActivityQuestionCard key={entry.answerId??entry.question.id} entry={entry} language={session.language}/>)}</section>
    :filterEmpty
     ?<p className="my02-filter-empty">{t('myActivity.emptyFilteredPage')}</p>
     :data&&data.totalElements>0?<p className="my02-filter-empty">{t('myActivity.emptyPage')}</p>:<MyActivityEmpty tab={activeTab}/>}
   {data&&(activePage>0||data.hasNext)&&<div className="qna-pagination"><button type="button" disabled={activePage===0} onClick={()=>setPage(value=>value-1)}>{t('qnaRead.previous')}</button><span>{activePage+1}</span><button type="button" disabled={!data.hasNext} onClick={()=>setPage(value=>value+1)}>{t('qnaRead.next')}</button></div>}
  </div>
  <Qa03HomeIndicator/>
 </main>;
}
function MyActivityQuestionCard({entry,language}:{entry:MyActivityEntry;language:Language}){
 const {t}=useTranslation();
 const question=entry.question;
 const categoryKeys:Record<string,string>={'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'};
 const category=categoryKeys[question.category]?t(categoryKeys[question.category]):question.category;
 const time=getNotificationRelativeTime(question.createdAt);
 const createdAt=time.count===undefined?t(time.key):t(time.key,{count:time.count});

 return <Link to={`/qna/${question.id}`} className="qa01-card my02-card">
  <div className="qa01-card-tags"><span className="qa01-tag">{category}</span>{question.translationStatus==='translated'&&<span className="qa01-translation-tag"><img src={qa01SparkIcon} alt=""/><span>{t('qa01.card.aiTranslation')}</span></span>}{(question.translationStatus==='pending'||question.translationStatus==='failed')&&<span className="translation-pending-tag">{t(question.translationStatus==='pending'?'qa01.card.translationPending':'qnaRead.translationFailed')}</span>}<span className="my02-tag-spacer"/>{entry.isAccepted&&<span className="my02-accepted-tag">{t('myActivity.accepted')}</span>}</div>
  <h2 className="qa01-question-title"><span>{t('myActivity.questionPrefix')}</span> {activityTitle(entry)}</h2>
  <AnswerPreview preview={question.answerPreview} language={language}/>
  <div className="qa01-card-info my02-card-info"><span>{category} · {createdAt} · {t('myActivity.answerCount',{count:question.answerCount})}</span></div>
 </Link>;
}
function MyActivityEmpty({tab}:{tab:'questions'|'answers'}){
 const {t}=useTranslation();
 const isQuestionTab=tab==='questions';
 return <section className="my02-empty-state">
  <img className="my02-empty-mascot" src={qa01MascotSad} alt=""/>
  <div className="my02-empty-spacer" aria-hidden="true"/>
  <h2>{t(isQuestionTab?'myActivity.emptyQuestionsTitle':'myActivity.emptyAnswersTitle')}</h2>
  <p>{t(isQuestionTab?'myActivity.emptyQuestionsDescription':'myActivity.emptyAnswersDescription')}</p>
  <div className="my02-empty-spacer" aria-hidden="true"/>
  <Link to={isQuestionTab?'/qna/new':'/qna'} className="my02-empty-action">{t(isQuestionTab?'myActivity.askQuestion':'myActivity.browseQuestions')}</Link>
 </section>;
}
export default App;
