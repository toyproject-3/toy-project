import {Fragment,useEffect,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,useLocation,useNavigate,useParams} from 'react-router-dom';
import {X} from 'lucide-react';
import {acceptQuestionAnswer,ApiError,createAnswerComment,deleteQnaContent,getQuestionDetail,getQuestions,setLike,updateAnswer,type QuestionPage,type QuestionSummary,type TranslationNote,type TranslationStatus} from './api';
import type {Language,Role} from './data';
import {AnswerEditor} from './StudentAnswerPage';
import Qa01QuestionCard from './Qa01QuestionCard';
import Qa02ActionMenu from './Qa02ActionMenu';
import AnswerComments,{answerCommentErrorKey,AnswerCommentDock,type ServerCommentState} from './AnswerComments';
import {publicAuthorName} from './qnaAuthors';
import backIcon from './assets/figma/on02-back.svg';
import bellIcon from './assets/figma/qa01-bell.svg';
import checkIcon from './assets/figma/qa01-check.svg';
import editIcon from './assets/figma/qa01-edit.svg';
import heartIcon from './assets/figma/qa01-heart.svg';
import mascot from './assets/figma/qa01-mascot-study.png';
import sadMascot from './assets/figma/qa01-mascot-sad.png';
import searchIcon from './assets/figma/qa01-search.svg';
import sparkIcon from './assets/figma/qa01-spark.svg';
import shareIcon from './assets/figma/qa02-share.svg';
import thumbIcon from './assets/figma/qa02-thumb.svg';

type Props={accessToken:string;language:Language;role:Role;onUnauthorized:(reason:'unauthorized')=>void};
type LoadError='network'|'forbidden'|'notFound'|'server'|'generic';
type LoadState<T>={status:'loading'}|{status:'error';notFound?:boolean;reason?:LoadError}|{status:'ready';data:T};

function loadError(error:unknown):LoadError{
 if(error instanceof ApiError){
  if(error.code==='network')return 'network';
  if(error.status===403)return 'forbidden';
  if(error.status===404)return 'notFound';
  if(error.status!==undefined&&error.status>=500)return 'server';
 }
 return 'generic';
}
export function qnaMutationError(error:unknown):string{
 if(error instanceof ApiError){
  if(error.status===403)return 'qnaEdit.forbidden';
  if(error.status===409)return 'qnaEdit.conflict';
  if(error.status===404)return 'qnaEdit.notFound';
  if(error.status===400)return 'qnaEdit.invalid';
  if(error.code==='network')return 'qnaEdit.network';
 }
 return 'qnaEdit.unknown';
}
function inFlightRequest<T>(requests:Map<string,Promise<T>>,key:string,request:()=>Promise<T>):Promise<T>{
 const existing=requests.get(key);
 if(existing)return existing;
 const promise=request();
 requests.set(key,promise);
 const clear=()=>{if(requests.get(key)===promise)requests.delete(key)};
 void promise.then(clear,clear);
 return promise;
}

function relativeTime(createdAt:string):{key:string;count?:number}{
 const seconds=Math.max(0,Math.floor((Date.now()-Date.parse(createdAt))/1000));
 if(seconds<60)return {key:'qa01.time.justNow'};
 if(seconds<3600)return {key:'qa01.time.minutesAgo',count:Math.floor(seconds/60)};
 if(seconds<86400)return {key:'qa01.time.hoursAgo',count:Math.floor(seconds/3600)};
 return {key:'qa01.time.daysAgo',count:Math.floor(seconds/86400)};
}
function categoryKey(category:string):string|undefined{
 return ({'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'} as Record<string,string>)[category];
}
function TranslationBadge({status}:{status:TranslationStatus}){
 const {t}=useTranslation();
 if(status==='translated')return <span className="qa01-translation-tag"><img src={sparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>;
 if(status==='pending'||status==='failed')return <span className="translation-pending-tag">{t(status==='pending'?'qa01.card.translationPending':'qnaRead.translationFailed')}</span>;
 return null;
}
function QuestionCard({question,role,language}:{question:QuestionSummary;role:Role;language:Language}){
 const {t}=useTranslation();
 const time=relativeTime(question.createdAt);
 const category=categoryKey(question.category);
 return <Qa01QuestionCard to={`/qna/${question.id}`} role={role} category={category?t(category):question.category} badge={<TranslationBadge status={question.translationStatus}/>} title={question.translationStatus==='translated'&&question.translated?question.translated.title:question.original.title} preview={{kind:'server',data:question.answerPreview,language}} author={publicAuthorName(question.author)} time={t(time.key,{count:time.count})} answerCount={question.answerCount} likeCount={question.likeCount}/>;
}

export function ServerQuestionList({accessToken,language,role,onUnauthorized,search=false}:Props&{search?:boolean}){
 const {t}=useTranslation();
 const location=useLocation();
 const [category,setCategory]=useState('전체');
 const [hasAnswer,setHasAnswer]=useState(false);
 const [draft,setDraft]=useState('');
 const [query,setQuery]=useState('');
 const [page,setPage]=useState(0);
 const [state,setState]=useState<LoadState<QuestionPage>>({status:'loading'});
 const [retryVersion,setRetryVersion]=useState(0);
 const retryPending=useRef(false);
 const requests=useRef(new Map<string,Promise<QuestionPage>>());
 const requestKeyRef=useRef('');
 const key=JSON.stringify([language,category,hasAnswer,query,page]);
 const [loadedKey,setLoadedKey]=useState('');
 useEffect(()=>{
  const timer=window.setTimeout(()=>{setQuery(draft.trim());setPage(0)},300);
  return ()=>window.clearTimeout(timer);
 },[draft]);
 useEffect(()=>{
  let active=true;
  setState({status:'loading'});
  setLoadedKey(key);
  const requestKey=JSON.stringify([accessToken,key]);
  if(requestKeyRef.current!==requestKey){requests.current.clear();requestKeyRef.current=requestKey}
  void inFlightRequest(requests.current,requestKey,()=>getQuestions(accessToken,language,{page,category:category==='전체'?undefined:category,hasAnswer,q:query||undefined})).then(data=>{
   if(active){retryPending.current=false;setState({status:'ready',data})}
  }).catch((error:unknown)=>{
   if(!active)return;
   retryPending.current=false;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load questions.',error);
   setState({status:'error',reason:loadError(error)});
  });
  return ()=>{active=false};
 },[accessToken,language,category,hasAnswer,query,page,key,onUnauthorized,retryVersion]);
 const retry=()=>{
  if(retryPending.current)return;
  retryPending.current=true;
  setState({status:'loading'});
  setRetryVersion(value=>value+1);
 };
 const current=loadedKey===key?state:{status:'loading'} as const;
 const copy=role==='local'?'qa01.student':'qa01.foreign';
 const categories=[{value:'전체',key:'qa01.categories.all'},{value:'학사',key:'qa01.categories.academic'},{value:'생활',key:'qa01.categories.life'},{value:'수강신청',key:'qa01.categories.courseRegistration'}];
 const clearSearch=()=>{setDraft('');setQuery('');setPage(0)};
 return <main className={`qa01-page${search?' qa01-search-page':''}`}>
  <header className="qa01-header">
   <div className="home-status-bar" aria-hidden="true"><strong>9:41</strong><span className="home-status-icons"><span className="home-signal"><i/><i/><i/><i/></span><span className="home-battery"><i/></span></span></div>
   <div className="qa01-heading-row"><strong>{t('qa01.brand')}</strong><Link to="/notifications" state={{notificationFrom:`${location.pathname}${location.search}`}} aria-label={t('home.notifications')}><img src={bellIcon} alt=""/></Link></div>
   <div className="qa01-intro"><div className="qa01-intro-copy"><h1>{t(`${copy}.titleFirst`)}<br/>{t(`${copy}.titleSecond`)}</h1><p>{t(`${copy}.description`)}</p></div><div className="qa01-mascot-circle"><img src={mascot} alt={t('common.mascotAlt')}/></div></div>
  </header>
  <div className="qa01-search-row"><form className="qa01-search qa01-search-form" role="search" onSubmit={event=>event.preventDefault()}><input className="qa01-search-input" type="search" autoFocus={search} value={draft} placeholder={t('qa01.search.placeholder')} aria-label={t('qa01.search.accessibilityLabel')} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Escape'&&draft){event.preventDefault();clearSearch()}}}/>{draft?<button className="qa01-search-clear" type="button" aria-label={t('qa01.search.clear')} onClick={clearSearch}><X size={18}/></button>:<span className="qa01-search-submit" aria-hidden="true"><img src={searchIcon} alt=""/></span>}</form></div>
  <section className={`qa01-list${search?' qa01-search-list':''}`}>
   <div className="qa01-categories" role="tablist" aria-label={t('qa01.filter.accessibilityLabel')}>{categories.map(item=><button type="button" role="tab" aria-selected={category===item.value} className={`qa01-category${category===item.value?' selected':''}`} key={item.value} onClick={()=>{setCategory(item.value);setPage(0)}}>{t(item.key)}</button>)}</div>
   <div className="qa01-filter-row"><span className="qa01-count">{current.status==='ready'?t('qa01.filter.questionCount',{count:current.data.totalElements}):null}</span><button type="button" className="qa01-completed-filter" aria-pressed={hasAnswer} onClick={()=>{setHasAnswer(!hasAnswer);setPage(0)}}><span className={`qa01-checkbox${hasAnswer?' selected':''}`}><img src={checkIcon} alt=""/></span>{t('qa01.filter.answeredOnly')}</button></div>
   {current.status==='loading'?<p className="qa01-empty" role="status">{t('qnaRead.loading')}</p>:current.status==='error'?<div className="qa01-empty"><span className="qa02-like-error" role="alert">{t(`qnaRead.loadErrors.${current.reason??'generic'}`)} <button type="button" onClick={retry}>{t('qnaRead.retry')}</button></span></div>:<>{query&&<p className="qa01-search-count">{t('qa01.search.resultCount',{term:query,count:current.data.totalElements})}</p>}
    {current.data.content.length?<div className="qa01-cards">{current.data.content.map(question=><QuestionCard key={question.id} question={question} role={role} language={language}/>)}</div>:query?<div className="qa01-search-empty"><img className="qa01-search-empty-mascot" src={sadMascot} alt=""/><h2>{t('qa01.search.noResults')}</h2><p>{t('qa01.search.noResultsDescription')}</p></div>:role==='exchange'&&category==='전체'&&!hasAnswer?<div className="qa01-empty-state"><img className="qa01-empty-mascot" src={sadMascot} alt=""/><div className="qa01-empty-spacer" aria-hidden="true"/><h2>{t('qa01.empty.title')}</h2><p>{t('qa01.empty.description')}</p></div>:<p className="qa01-empty">{t(hasAnswer?'qa01.empty.completed':'qa01.empty.category')}</p>}
    {(page>0||current.data.hasNext)&&<div className="qna-pagination"><button type="button" disabled={page===0} onClick={()=>setPage(value=>value-1)}>{t('qnaRead.previous')}</button><span>{page+1}</span><button type="button" disabled={!current.data.hasNext} onClick={()=>setPage(value=>value+1)}>{t('qnaRead.next')}</button></div>}
   </>}
  </section>
  {role==='exchange'&&<Link to="/qna/new" className="qa01-ask-button"><img src={editIcon} alt=""/><span>{t('qa01.empty.askButton')}</span></Link>}
 </main>;
}

function TranslationToggle({original,onChange}:{original:boolean;onChange:(value:boolean)=>void}){
 const {t}=useTranslation();
 return <div className="qa02-translation-toggle" role="group" aria-label={t('qa02.translationToggleLabel')}><button type="button" className={original?'selected':''} aria-pressed={original} onClick={()=>onChange(true)}>{t('qa02.original')}</button><button type="button" className={!original?'selected':''} aria-pressed={!original} onClick={()=>onChange(false)}>{t('qa02.translation')}</button></div>;
}
function AnnotatedText({content,notes,kind}:{content:string;notes:TranslationNote[];kind:'title'|'question'|'answer'}){
 const [selected,setSelected]=useState<string|null>(null);
 const matches=notes.map((note,index)=>({note,index,position:note.term?content.indexOf(note.term):-1})).filter(item=>item.position>=0).sort((a,b)=>a.position-b.position);
 const parts:React.ReactNode[]=[];
 let offset=0;
 for(const match of matches){
  if(match.position<offset)continue;
  const key=String(match.index);
  parts.push(<Fragment key={key}>{content.slice(offset,match.position)}<button type="button" className="qa02-glossary-term" aria-expanded={selected===key} onClick={()=>setSelected(selected===key?null:key)}>{match.note.term}</button></Fragment>);
  offset=match.position+match.note.term.length;
 }
 parts.push(content.slice(offset));
 const selectedNote:TranslationNote|undefined=selected===null?undefined:notes[Number(selected)];
 return <>{kind==='title'?<h1><span>Q.</span> {parts}</h1>:<p className={kind==='question'?'qa02-question-body':'qa02-answer-text'}>{parts}</p>}{selectedNote&&<div className="qa02-cultural-tip"><strong>{selectedNote.original}</strong><p>{selectedNote.explanation}</p></div>}</>;
}
export function ServerQuestionDetail({accessToken,language,role,onUnauthorized,userId,commentDrafts,draftScope,onCommentDraftChange}:Props&{userId?:string|number;commentDrafts:Record<string,ServerCommentState>;draftScope:string;onCommentDraftChange:(answerId:number,update:(state:ServerCommentState)=>ServerCommentState)=>void}){
 const {t}=useTranslation();
 const navigate=useNavigate();
 const {id}=useParams();
 const questionId=Number(id);
 const [state,setState]=useState<LoadState<Awaited<ReturnType<typeof getQuestionDetail>>>>({status:'loading'});
 const [questionOriginal,setQuestionOriginal]=useState(false);
 const [answersOriginal,setAnswersOriginal]=useState(false);
 const [likeBusy,setLikeBusy]=useState(false);
 const [likeError,setLikeError]=useState<{message:string;target:'question'|'answer';id:number}|null>(null);
 const [needsLikeSync,setNeedsLikeSync]=useState(false);
 const [selectedAnswerId,setSelectedAnswerId]=useState<number|null>(null);
 const [acceptPendingId,setAcceptPendingId]=useState<number|null>(null);
 const [acceptOutcome,setAcceptOutcome]=useState<'confirmed'|'unknown'|'conflict'|null>(null);
 const [acceptError,setAcceptError]=useState<string|null>(null);
 const [acceptBusy,setAcceptBusy]=useState(false);
 const [translationError,setTranslationError]=useState<LoadError|null>(null);
 const [translationRefreshing,setTranslationRefreshing]=useState(false);
 const [shareStatus,setShareStatus]=useState<'shared'|'copied'|'error'|null>(null);
 const [deleteFailure,setDeleteFailure]=useState<{target:'question'|'answer';id:number;message:string;blocked:boolean}|null>(null);
 const [openCommentAnswerId,setOpenCommentAnswerId]=useState<number|null>(null);
 const [commentTargetId,setCommentTargetId]=useState<number|null>(null);
 const [commentErrors,setCommentErrors]=useState<Record<number,string>>({});
 const deleteFailureRef=useRef<typeof deleteFailure>(null);
 const shareBusyRef=useRef(false);
 const retryDetail=useRef<()=>void>(()=>{});
 const requests=useRef(new Map<string,ReturnType<typeof getQuestionDetail>>());
 const likeBusyRef=useRef(false);
 const likeEpoch=useRef(0);
 const likeContext=useRef(0);
 const commentPosting=useRef(new Set<number>());
 useEffect(()=>{
  if(shareStatus!=='shared'&&shareStatus!=='copied')return;
  const timer=window.setTimeout(()=>setShareStatus(null),2600);
  return ()=>window.clearTimeout(timer);
 },[shareStatus]);
 useEffect(()=>{
  let active=true;
  let inFlight=false;
  let hasData=false;
  let timer:ReturnType<typeof setTimeout>|undefined;
  likeContext.current+=1;
  likeEpoch.current+=1;
  likeBusyRef.current=false;
  setLikeBusy(false);
  setNeedsLikeSync(false);
  setLikeError(null);
  setSelectedAnswerId(null);
  setAcceptPendingId(null);
  setAcceptOutcome(null);
  setAcceptError(null);
  setAcceptBusy(false);
  setTranslationError(null);
  setTranslationRefreshing(false);
  deleteFailureRef.current=null;
  setDeleteFailure(null);
  setOpenCommentAnswerId(null);
  setCommentTargetId(null);
  setCommentErrors({});
  setState({status:'loading'});
  setQuestionOriginal(false);
  setAnswersOriginal(false);
  if(!Number.isSafeInteger(questionId)||questionId<=0){setState({status:'error',reason:'notFound'});return ()=>{active=false;likeContext.current+=1}}
  const load=()=>{
   if(!active||inFlight)return;
   if(timer){clearTimeout(timer);timer=undefined}
   if(likeBusyRef.current){timer=setTimeout(load,3000);return}
   inFlight=true;
   if(hasData)setTranslationRefreshing(true);
   else setState({status:'loading'});
   const epoch=likeEpoch.current;
   void inFlightRequest(requests.current,JSON.stringify([accessToken,language,questionId]),()=>getQuestionDetail(accessToken,language,questionId)).then(data=>{
    if(!active)return;
    if(likeBusyRef.current||epoch!==likeEpoch.current){timer=setTimeout(load,3000);return}
    hasData=true;
    setState({status:'ready',data});
    const failure=deleteFailureRef.current;
    const stillExists=failure?.blocked&&(failure.target==='question'||data.answers.some(answer=>answer.id===failure.id));
    const resolvedFailure=stillExists&&failure?{...failure,message:'qnaEdit.unknown',blocked:false}:null;
    deleteFailureRef.current=resolvedFailure;
    setDeleteFailure(resolvedFailure);
    setTranslationError(null);
    if(data.question.translationStatus==='pending'||data.answers.some(answer=>answer.translationStatus==='pending'))timer=setTimeout(load,3000);
   }).catch((error:unknown)=>{
    if(!active)return;
    if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
    if(likeBusyRef.current||epoch!==likeEpoch.current){timer=setTimeout(load,3000);return}
    if(error instanceof ApiError&&error.status===404&&deleteFailureRef.current?.target==='question'&&deleteFailureRef.current.blocked){
     navigate('/qna',{replace:true});
     return;
    }
    console.error('Unable to load question detail.',error);
    if(hasData)setTranslationError(loadError(error));
    else setState({status:'error',reason:loadError(error)});
   }).finally(()=>{
    inFlight=false;
    if(active)setTranslationRefreshing(false);
   });
  };
  retryDetail.current=load;
  load();
  return ()=>{active=false;retryDetail.current=()=>{};likeContext.current+=1;if(timer)clearTimeout(timer)};
 },[accessToken,language,questionId,onUnauthorized,navigate]);
 const toggleLike=async(target:'question'|'answer',targetId:number,liked:boolean)=>{
  if(likeBusyRef.current||needsLikeSync)return;
  likeBusyRef.current=true;
  likeEpoch.current+=1;
  setLikeBusy(true);
  setLikeError(null);
  const context=likeContext.current;
  try{
   const result=await setLike(accessToken,target,targetId,!liked);
   if(context!==likeContext.current)return;
   setState(current=>current.status!=='ready'?current:{status:'ready',data:{
    ...current.data,
    question:target==='question'?{...current.data.question,...result}:current.data.question,
    answers:target==='answer'?current.data.answers.map(answer=>answer.id===targetId?{...answer,...result}:answer):current.data.answers
   }});
  }catch(error){
   if(context!==likeContext.current)return;
   console.error('Unable to update like.',error);
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   let message:string;
   if(error instanceof ApiError&&(error.status===409||error.serverCode==='LIKE_NOT_FOUND')){setNeedsLikeSync(true);message='qnaRead.likes.stale'}
   else if(error instanceof ApiError&&error.status===404){setNeedsLikeSync(true);message='qnaRead.likes.notFound'}
   else if(error instanceof ApiError&&error.status===403)message='qnaRead.likes.forbidden';
   else if(error instanceof ApiError&&error.status===400)message='qnaRead.likes.error';
   else{setNeedsLikeSync(true);message='qnaRead.likes.unknown'}
   setLikeError({message,target,id:targetId});
  }finally{
   if(context===likeContext.current){
    likeEpoch.current+=1;
    likeBusyRef.current=false;
    setLikeBusy(false);
   }
  }
 };
 const syncLikes=async()=>{
  if(likeBusyRef.current)return;
  likeBusyRef.current=true;
  likeEpoch.current+=1;
  setLikeBusy(true);
  const context=likeContext.current;
  try{
   const data=await getQuestionDetail(accessToken,language,questionId);
   if(context!==likeContext.current)return;
   setState({status:'ready',data});
   setNeedsLikeSync(false);
   setLikeError(null);
  }catch(error){
   if(context!==likeContext.current)return;
   console.error('Unable to refresh likes.',error);
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   setLikeError(current=>current?{...current,message:'qnaRead.likes.refreshFailed'}:current);
  }finally{
   if(context===likeContext.current){
    likeEpoch.current+=1;
    likeBusyRef.current=false;
    setLikeBusy(false);
   }
  }
 };
 const renderLikeError=(target:'question'|'answer',id:number)=>likeError?.target===target&&likeError.id===id&&<p className="qa02-like-error" role="alert">{t(likeError.message)} {needsLikeSync&&<button type="button" disabled={likeBusy} onClick={()=>void syncLikes()}>{t('qnaRead.likes.refresh')}</button>}</p>;
 const question=state.status==='ready'?state.data.question:null;
 const deleteContent=async(target:'question'|'answer',targetId:number):Promise<boolean>=>{
  if(likeBusyRef.current||deleteFailure?.blocked)return false;
  likeBusyRef.current=true;
  likeEpoch.current+=1;
  setLikeBusy(true);
  deleteFailureRef.current=null;
  setDeleteFailure(null);
  const context=likeContext.current;
  let deleted=false;
  let shouldRefresh=false;
  try{
   await deleteQnaContent(accessToken,target,targetId);
   if(context!==likeContext.current)return false;
   deleted=true;
   if(target==='question')navigate('/qna',{replace:true});
   else setState(current=>current.status!=='ready'?current:{status:'ready',data:{
    ...current.data,
    question:{...current.data.question,answerCount:Math.max(0,current.data.question.answerCount-1)},
    answers:current.data.answers.filter(answer=>answer.id!==targetId)
   }});
   return true;
  }catch(error){
   if(context!==likeContext.current)return false;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return false}
   console.error('Unable to delete content.',error);
   const uncertain=!(error instanceof ApiError)||error.code==='network'||error.code==='invalid_response'||error.status===undefined||error.status>=500||error.status===404;
   const failure={target,id:targetId,message:uncertain?'qnaEdit.deleteUnknown':qnaMutationError(error),blocked:uncertain};
   deleteFailureRef.current=failure;
   setDeleteFailure(failure);
   shouldRefresh=uncertain;
   return false;
  }finally{
   if(context===likeContext.current){
    likeEpoch.current+=1;
    likeBusyRef.current=false;
    setLikeBusy(false);
    if(shouldRefresh||(deleted&&target==='answer'))retryDetail.current();
   }
  }
 };
 const canAccept=role==='exchange'&&question!==null&&userId!==undefined&&String(userId)===String(question.author.id);
 const submitComment=async(answerId:number)=>{
  const stateKey=`${draftScope}:${answerId}`;
  const commentState=commentDrafts[stateKey]??{draft:'',submission:null};
  const body=commentState.draft.trim();
  if(!body||commentState.submission||commentPosting.current.has(answerId))return;
  commentPosting.current.add(answerId);
  setCommentErrors(current=>{const next={...current};delete next[answerId];return next});
  onCommentDraftChange(answerId,current=>({...current,submission:{kind:'posting'}}));
  try{
   const created=await createAnswerComment(accessToken,answerId,body);
   onCommentDraftChange(answerId,current=>current.submission?.kind==='posting'?{draft:'',submission:{kind:'confirmed',id:created.id,comment:created}}:current);
  }catch(error){
   if(error instanceof ApiError&&error.code==='unauthorized'){
    onCommentDraftChange(answerId,current=>current.submission?.kind==='posting'?{...current,submission:null}:current);
    onUnauthorized('unauthorized');
    return;
   }
   console.error('Unable to post answer comment.',error);
   if(!(error instanceof ApiError)||error.code==='network'||error.code==='invalid_response'||error.status===undefined||error.status>=500){
    onCommentDraftChange(answerId,current=>current.submission?.kind==='posting'?{...current,submission:{kind:'unknown'}}:current);
   }else{
    onCommentDraftChange(answerId,current=>current.submission?.kind==='posting'?{...current,submission:null}:current);
    setCommentErrors(current=>({...current,[answerId]:answerCommentErrorKey(error)}));
   }
  }finally{
   commentPosting.current.delete(answerId);
  }
 };
 const selectedAnswer=state.status==='ready'?state.data.answers.find(answer=>answer.id===selectedAnswerId):undefined;
 const submitAcceptance=async()=>{
  if(likeBusyRef.current||!question||!canAccept||!selectedAnswer||(!acceptOutcome&&question.acceptedAnswerId!==null))return;
  likeBusyRef.current=true;
  likeEpoch.current+=1;
  setLikeBusy(true);
  setAcceptBusy(true);
  setAcceptError(null);
  const context=likeContext.current;
  let outcome=acceptOutcome;
  try{
   if(!outcome){
    setAcceptPendingId(selectedAnswer.id);
    try{
     await acceptQuestionAnswer(accessToken,question.id,selectedAnswer.id);
     outcome='confirmed';
    }catch(error){
     if(context!==likeContext.current)return;
     console.error('Unable to accept answer.',error);
     if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
     if(error instanceof ApiError&&error.status===403){setAcceptError('qnaRead.accept.forbidden');return}
     if(error instanceof ApiError&&error.status===400){setAcceptError('qnaRead.accept.invalid');return}
     outcome=error instanceof ApiError&&error.status===409?'conflict':'unknown';
     setAcceptOutcome(outcome);
     if(outcome==='unknown'){setAcceptError(error instanceof ApiError&&error.status===404?'qnaRead.accept.notFound':'qnaRead.accept.unknown');return}
    }
    setAcceptOutcome(outcome);
   }
   try{
    const data=await getQuestionDetail(accessToken,language,question.id);
    if(context!==likeContext.current)return;
    setState({status:'ready',data});
    if(data.question.acceptedAnswerId!==null){
     setAcceptOutcome(null);
     if(outcome==='confirmed'&&data.question.acceptedAnswerId===selectedAnswer.id){
      setSelectedAnswerId(null);
     }else setAcceptError('qnaRead.accept.already');
    }else if(outcome==='unknown'){
     setAcceptOutcome(null);
     setAcceptError('qnaRead.accept.retry');
    }else setAcceptError('qnaRead.accept.syncPending');
   }catch(error){
    if(context!==likeContext.current)return;
    console.error('Unable to refresh accepted answer.',error);
    if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
    setAcceptError('qnaRead.accept.refreshFailed');
   }
  }finally{
   if(context===likeContext.current){
    likeEpoch.current+=1;
    likeBusyRef.current=false;
    setLikeBusy(false);
    setAcceptBusy(false);
   }
  }
 };
 const questionCopy=question&&!questionOriginal&&question.translationStatus==='translated'&&question.translated?question.translated:question?.original;
 const category=question?categoryKey(question.category):undefined;
 const shareQuestion=async()=>{
  if(!question||shareBusyRef.current)return;
  shareBusyRef.current=true;
  setShareStatus(null);
  try{
   const url=new URL(`/qna/${question.id}`,window.location.origin).href;
   if(typeof navigator.share==='function'){
    await navigator.share({url});
    setShareStatus('shared');
   }else if(navigator.clipboard?.writeText){
    await navigator.clipboard.writeText(url);
    setShareStatus('copied');
   }else throw new Error('Sharing and clipboard APIs are unavailable.');
  }catch(error){
   if(error instanceof Error&&error.name==='AbortError')return;
   console.error('Unable to share question.',error);
   setShareStatus('error');
  }finally{
   shareBusyRef.current=false;
  }
 };
 return <main className={role==='local'?'qa02-student-page':'qa02-exchange-page'}>
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa02-student-scroll"><header className="qa02-topbar"><Link to="/qna" className="qa02-back" aria-label={t('qa02.back')}><img src={backIcon} alt=""/></Link><strong>{question?(category?t(category):question.category):t('qa02.detailTitle')}</strong>{question?<div className="qa02-topbar-actions"><button type="button" className="qa02-share" aria-label={t('qa02.share')} onClick={()=>void shareQuestion()}><img src={shareIcon} alt=""/></button>{question.isMine===true&&<Qa02ActionMenu target="question" unavailable={question.answerCount>0||likeBusy||Boolean(deleteFailure?.blocked)} restrictionMessage={deleteFailure?.blocked?'qnaEdit.deleteUnknown':'qnaEdit.questionRestricted'} deleteError={deleteFailure?.target==='question'?deleteFailure.message:undefined} deleteBlocked={deleteFailure?.blocked} onRefresh={()=>retryDetail.current()} onEdit={()=>{navigate(`/qna/${question.id}/edit`);return true}} onConfirmDelete={()=>deleteContent('question',question.id)}/>}</div>:<span className="qa02-share-space"/>}</header>
   {deleteFailure?.blocked&&<p className="qa02-not-found"><span className="qa02-like-error" role="alert">{t('qnaEdit.deleteUnknown')} <button type="button" disabled={translationRefreshing} onClick={()=>retryDetail.current()}>{t('qnaEdit.refresh')}</button></span></p>}
   {shareStatus==='error'&&<p className="qa02-not-found"><span className="qa02-like-error" role="alert">{t('qa02.shareFailed')}</span></p>}
   {state.status==='loading'?<p className="qa02-not-found" role="status">{t('qnaRead.loading')}</p>:state.status==='error'?<p className="qa02-not-found"><span className="qa02-like-error" role="alert">{t(`qnaRead.loadErrors.${state.reason??'generic'}`)} {Number.isSafeInteger(questionId)&&questionId>0&&<button type="button" onClick={()=>retryDetail.current()}>{t('qnaRead.retry')}</button>}</span></p>:question&&questionCopy&&<>
    <section className="qa02-question">
     <div className="qa02-question-tags"><TranslationBadge status={question.translationStatus}/>{question.translationStatus==='translated'&&question.translated&&<TranslationToggle original={questionOriginal} onChange={setQuestionOriginal}/>}</div>
     <AnnotatedText content={questionCopy.title} notes={questionCopy===question.translated?question.translated.notes:[]} kind="title"/><AnnotatedText content={questionCopy.body} notes={questionCopy===question.translated?question.translated.notes:[]} kind="question"/>
     <div className="qa02-reactions"><span className="qa02-question-meta">{publicAuthorName(question.author)} · {t(relativeTime(question.createdAt).key,{count:relativeTime(question.createdAt).count})}</span><button type="button" className={`qa02-reaction qa02-reaction-button${question.likedByMe?' qa02-like-active':''}`} aria-pressed={question.likedByMe} aria-label={t('qnaRead.likes.question',{count:question.likeCount})} disabled={likeBusy||needsLikeSync} onClick={()=>void toggleLike('question',question.id,question.likedByMe)}><img src={thumbIcon} alt=""/>{t('qa01.card.likes',{count:question.likeCount})}</button></div>
     {renderLikeError('question',question.id)}
    </section>
    {translationError&&<p className="qa02-not-found"><span className="qa02-like-error" role="alert">{t('qnaRead.translationRefreshError')} {t(`qnaRead.loadErrors.${translationError}`)} <button type="button" disabled={translationRefreshing||likeBusy} onClick={()=>retryDetail.current()}>{t('qnaRead.retry')}</button></span></p>}
    <div className="qa02-section-divider"/><section className="qa02-answers">
     <div className="qa02-answer-heading"><h2>{t('qa02.answerLabel')} <span>{state.data.answers.length}</span></h2>{state.data.answers.some(answer=>answer.translationStatus==='translated'&&answer.translated)&&<TranslationToggle original={answersOriginal} onChange={setAnswersOriginal}/>}</div>
     {state.data.answers.length===0&&<p className="qa02-answer-empty">{role==='local'?t('qa02.noAnswers.local'):<>{t('qa02.noAnswers.exchange.empty')}<br/>{t('qa02.noAnswers.exchange.restricted')}</>}</p>}
     {state.data.answers.map(answer=>{const time=relativeTime(answer.createdAt);return <article className={`qa02-answer-card qa02-server-answer-card${role==='exchange'?' qa02-exchange-answer-card':''}${answer.isAccepted?' accepted':''}`} key={answer.id}>
      {answer.isAccepted&&<span className="qa02-accepted-label"><img src={checkIcon} alt=""/>{t('qa02.adoptedBadge')}</span>}
      <div className="qa02-answer-author qa02-server-answer-author"><span className="qa02-answer-avatar">{Array.from(publicAuthorName(answer.author))[0]}</span><div><strong>{t(answer.author.role==='local'?'qa02.studentAuthor':'qa02.exchangeAuthor',{name:publicAuthorName(answer.author)})}</strong><span>{t(time.key,{count:time.count})}</span></div>{canAccept&&question.acceptedAnswerId===null&&!answer.isAccepted&&<button type="button" className="qa02-adopt-button" disabled={likeBusy||Boolean(acceptOutcome&&acceptPendingId!==answer.id)} onClick={()=>{setSelectedAnswerId(answer.id);if(!acceptOutcome)setAcceptError(null)}}>{t(acceptOutcome&&acceptPendingId===answer.id?'qnaRead.accept.refresh':'qa02.adopt')}</button>}{userId!==undefined&&String(userId)===String(answer.author.id)&&<Qa02ActionMenu target="answer" unavailable={answer.isAccepted||likeBusy||Boolean(deleteFailure?.blocked)} restrictionMessage={deleteFailure?.blocked?'qnaEdit.deleteUnknown':'qnaEdit.answerRestricted'} deleteError={deleteFailure?.target==='answer'&&deleteFailure.id===answer.id?deleteFailure.message:undefined} deleteBlocked={deleteFailure?.blocked} onRefresh={()=>retryDetail.current()} onEdit={()=>{navigate(`/qna/${question.id}/answer/${answer.id}/edit`);return true}} onConfirmDelete={()=>deleteContent('answer',answer.id)}/>}</div>
      <AnnotatedText content={!answersOriginal&&answer.translationStatus==='translated'&&answer.translated?answer.translated.body:answer.original.body} notes={!answersOriginal&&answer.translationStatus==='translated'&&answer.translated?answer.translated.notes:[]} kind="answer"/><AnswerComments key={`${questionId}-${answer.id}-${language}`} answerId={answer.id} count={answer.commentCount} language={language} showOriginal={answersOriginal} allowLocalToggle={!state.data.answers.some(item=>item.translationStatus==='translated'&&item.translated)} open={openCommentAnswerId===answer.id} onSelect={()=>{setOpenCommentAnswerId(answer.id);setCommentTargetId(answer.id);setCommentErrors(current=>{const next={...current};delete next[answer.id];return next})}} source={{kind:'server',accessToken,onUnauthorized,state:commentDrafts[`${draftScope}:${answer.id}`]??{draft:'',submission:null},onStateChange:update=>onCommentDraftChange(answer.id,update)}}><TranslationBadge status={answer.translationStatus}/><button type="button" className={`qa02-answer-reaction qa02-server-answer-reaction qa02-reaction-button${answer.likedByMe?' qa02-like-active':''}`} aria-pressed={answer.likedByMe} aria-label={t('qnaRead.likes.answer',{count:answer.likeCount})} disabled={likeBusy||needsLikeSync} onClick={()=>void toggleLike('answer',answer.id,answer.likedByMe)}><img src={heartIcon} alt=""/>{answer.likeCount}</button></AnswerComments>
      {renderLikeError('answer',answer.id)}
     </article>})}
    </section>
   </>}
  </div>
  {state.status==='ready'&&commentTargetId!==null&&state.data.answers.some(answer=>answer.id===commentTargetId)?<AnswerCommentDock
   answerNumber={state.data.answers.findIndex(answer=>answer.id===commentTargetId)+1}
   draft={(commentDrafts[`${draftScope}:${commentTargetId}`]??{draft:'',submission:null}).draft}
   busy={commentPosting.current.has(commentTargetId)||Boolean(commentDrafts[`${draftScope}:${commentTargetId}`]?.submission)}
   disabled={commentDrafts[`${draftScope}:${commentTargetId}`]?.submission?.kind==='unknown'}
   error={commentErrors[commentTargetId]??null}
   status={(commentDrafts[`${draftScope}:${commentTargetId}`]?.submission?.kind==='unknown')?t('qa02.comments.unknown'):null}
   onChange={value=>{setCommentErrors(current=>{const next={...current};delete next[commentTargetId];return next});onCommentDraftChange(commentTargetId,current=>({...current,draft:value}))}}
   onSubmit={()=>submitComment(commentTargetId)}
   onClose={()=>setCommentTargetId(null)}
  />:role==='local'&&state.status==='ready'&&<div className="qa02-answer-dock"><Link to={`/qna/${questionId}/answer`} className="qa02-answer-placeholder">{t('qa02.answerInput')}</Link></div>}
  {shareStatus&&shareStatus!=='error'&&<p className="qa02-delete-success" role="status">{t(shareStatus==='copied'?'qa02.shareCopied':'qa02.shareOpened')}</p>}
  <div className="qa02-home-indicator" aria-hidden="true"/>
  {selectedAnswer&&<div className="qa02-adopt-backdrop">
   <section className="qa02-adopt-dialog" role="dialog" aria-modal="true" aria-labelledby="qa02-adopt-title">
    <h2 id="qa02-adopt-title">{t('qa02.adoption.title')}</h2>
    <p className="qa02-adopt-description">{t('qa02.adoption.descriptionFirst')}<br/>{t('qa02.adoption.descriptionSecond')}</p>
    <p className="qa02-adopt-note">{t('qa02.adoption.note')}</p>
    <div className="qa02-adopt-preview">
     <strong>{t('qa02.adoption.answerBy',{name:publicAuthorName(selectedAnswer.author)})}</strong>
     <p>{!answersOriginal&&selectedAnswer.translationStatus==='translated'&&selectedAnswer.translated?selectedAnswer.translated.body:selectedAnswer.original.body}</p>
    </div>
    {acceptError&&<p className="qa02-like-error" role="alert">{t(acceptError)}</p>}
    {acceptBusy&&<p className="qa02-like-error" role="status">{t('qnaRead.accept.loading')}</p>}
    <div className="qa02-adopt-actions">
     <button type="button" className="qa02-adopt-cancel" disabled={acceptBusy} onClick={()=>setSelectedAnswerId(null)}>{t('qa02.cancel')}</button>
     <button type="button" className="qa02-adopt-confirm" disabled={likeBusy||(!acceptOutcome&&question?.acceptedAnswerId!==null)} onClick={()=>void submitAcceptance()}>{t(acceptOutcome?'qnaRead.accept.refresh':'qa02.adopt')}</button>
    </div>
   </section>
  </div>}
 </main>;
}

export function ServerAnswerPage({accessToken,language,onUnauthorized,drafts,draftScope,onDraftChange,onSubmit,submitting}:Omit<Props,'role'>&{
 drafts:Record<string,string>;draftScope:string;onDraftChange:(questionId:number,value:string)=>void;onSubmit:(questionId:number,body:string)=>Promise<void>;submitting:boolean;
}){
 const {t}=useTranslation();
 const {id}=useParams();
 const navigate=useNavigate();
 const questionId=Number(id);
 const [state,setState]=useState<LoadState<Awaited<ReturnType<typeof getQuestionDetail>>>>({status:'loading'});
 const [error,setError]=useState<string|null>(null);
 const mounted=useRef(false);
 const started=useRef(false);
 const draft=drafts[`${draftScope}:${questionId}`]??'';
 useEffect(()=>{
  mounted.current=true;
  let active=true;
  let timer:ReturnType<typeof setTimeout>|undefined;
  setState({status:'loading'});
  setError(null);
  if(!Number.isSafeInteger(questionId)||questionId<=0){setState({status:'error',notFound:true});return ()=>{active=false;mounted.current=false}}
  const load=()=>{
   void getQuestionDetail(accessToken,language,questionId).then(data=>{
    if(!active)return;
    setState({status:'ready',data});
    if(data.question.translationStatus==='pending')timer=setTimeout(load,3000);
   }).catch((loadError:unknown)=>{
    if(!active)return;
    if(loadError instanceof ApiError&&loadError.code==='unauthorized'){onUnauthorized('unauthorized');return}
    console.error('Unable to load question for answering.',loadError);
    setState({status:'error',notFound:loadError instanceof ApiError&&loadError.status===404});
   });
  };
  load();
  return ()=>{active=false;mounted.current=false;if(timer)clearTimeout(timer)};
 },[accessToken,language,questionId,onUnauthorized]);
 const submit=async()=>{
  if(started.current||submitting||draft.trim().length<10||draft.length>1000)return;
  started.current=true;
  setError(null);
  try{
   await onSubmit(questionId,draft.trim());
   if(mounted.current)navigate(`/qna/${questionId}`,{replace:true});
  }catch(submitError){
   console.error('Unable to submit answer.',submitError);
   if(!mounted.current)return;
   if(submitError instanceof ApiError&&submitError.code==='unauthorized'){onUnauthorized('unauthorized');return}
   if(submitError instanceof ApiError&&submitError.serverCode==='CONTENT_BLOCKED')setError('qa04.errors.blocked');
   else if(submitError instanceof ApiError&&submitError.status===400)setError('qa04.errors.invalid');
   else if(submitError instanceof ApiError&&submitError.status===403)setError('qa04.errors.forbidden');
   else if(submitError instanceof ApiError&&submitError.status===404)setError('qa04.errors.notFound');
   else setError('qa04.errors.unknown');
  }finally{
   started.current=false;
  }
 };
 if(state.status!=='ready')return <main className="qa04-student-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa04-student-scroll"><header className="qa04-topbar"><Link to="/qna" className="qa04-back" aria-label={t('qa02.back')}><img src={backIcon} alt=""/></Link><strong>{t('qa04.title')}</strong><span className="qa04-topbar-space"/></header>
   <p className="qa04-not-found" role={state.status==='loading'?'status':'alert'}>{t(state.status==='loading'?'qnaRead.loading':state.notFound?'qa02.questionNotFound':'qnaRead.error')}</p>
  </div><div className="qa04-home-indicator" aria-hidden="true"/>
 </main>;
 const question=state.data.question;
 const copy=question.translationStatus==='translated'&&question.translated?question.translated:question.original;
 const translationStatus=question.translationStatus==='pending'||question.translationStatus==='failed'?question.translationStatus:undefined;
 return <AnswerEditor question={{author:publicAuthorName(question.author),title:copy.title,body:copy.body}} backTo={`/qna/${questionId}`} answer={draft} onChange={value=>onDraftChange(questionId,value)} onSubmit={()=>void submit()} language={language} server pending={submitting} translationStatus={translationStatus} error={error??undefined}/>;
}

export function ServerAnswerEditPage({accessToken,language,onUnauthorized,userId,draft,onDraftInit,onDraftChange,onSaved}:Omit<Props,'role'>&{
 userId?:string|number;draft?:string;onDraftInit:(value:string)=>void;onDraftChange:(value:string)=>void;onSaved:()=>void;
}){
 const {t}=useTranslation();
 const {id,answerId:answerParam}=useParams();
 const questionId=Number(id),answerId=Number(answerParam);
 const navigate=useNavigate();
 const [state,setState]=useState<LoadState<Awaited<ReturnType<typeof getQuestionDetail>>>>({status:'loading'});
 const [error,setError]=useState<string|null>(null);
 const [pending,setPending]=useState(false);
 const [reload,setReload]=useState(0);
 const busy=useRef(false);
 const mounted=useRef(false);
 const initDraft=useRef(onDraftInit);
 initDraft.current=onDraftInit;
 useEffect(()=>{
  let active=true;
  mounted.current=true;
  setState({status:'loading'});
  if(!Number.isSafeInteger(questionId)||questionId<=0||!Number.isSafeInteger(answerId)||answerId<=0){
   setState({status:'error',notFound:true});
   return ()=>{active=false;mounted.current=false};
  }
  void getQuestionDetail(accessToken,language,questionId).then(data=>{
   if(!active)return;
   const answer=data.answers.find(item=>item.id===answerId);
   if(!answer){setState({status:'error',notFound:true});return}
   if(userId===undefined||String(userId)!==String(answer.author.id)||answer.isAccepted){setState({status:'error',reason:'forbidden'});return}
   initDraft.current(answer.original.body);
   setState({status:'ready',data});
  }).catch((loadFailure:unknown)=>{
   if(!active)return;
   if(loadFailure instanceof ApiError&&loadFailure.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load answer for editing.',loadFailure);
   setState({status:'error',reason:loadError(loadFailure)});
  });
  return ()=>{active=false;mounted.current=false};
 },[accessToken,language,questionId,answerId,userId,onUnauthorized,reload]);
 const submit=async()=>{
  if(busy.current||draft===undefined||draft.trim().length<10||draft.length>1000)return;
  busy.current=true;
  setPending(true);
  setError(null);
  try{
   await updateAnswer(accessToken,questionId,answerId,draft.trim());
   if(!mounted.current)return;
   onSaved();
   navigate(`/qna/${questionId}`,{replace:true});
  }catch(failure){
   if(!mounted.current)return;
   if(failure instanceof ApiError&&failure.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to update answer.',failure);
   setError(qnaMutationError(failure));
  }finally{
   busy.current=false;
   if(mounted.current)setPending(false);
  }
 };
 if(state.status!=='ready'||draft===undefined)return <main className="qa04-student-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa04-student-scroll"><header className="qa04-topbar"><Link to={`/qna/${questionId}`} className="qa04-back" aria-label={t('qa02.back')}><img src={backIcon} alt=""/></Link><strong>{t('qa04.editTitle')}</strong><span className="qa04-topbar-space"/></header>
   <p className="qa04-not-found" role={state.status==='error'?'alert':'status'}>{t(state.status==='error'?(state.notFound?'qnaEdit.notFound':state.reason==='forbidden'?'qnaEdit.unavailable':'qnaRead.error'):'qnaRead.loading')} {state.status==='error'&&<button type="button" onClick={()=>setReload(value=>value+1)}>{t('qnaRead.retry')}</button>}</p>
  </div><div className="qa04-home-indicator" aria-hidden="true"/>
 </main>;
 const question=state.data.question;
 const copy=question.translationStatus==='translated'&&question.translated?question.translated:question.original;
 return <AnswerEditor question={{author:publicAuthorName(question.author),title:copy.title,body:copy.body}} backTo={`/qna/${questionId}`} answer={draft} onChange={onDraftChange} onSubmit={()=>void submit()} language={language} server isEditing pending={pending} error={error??undefined}/>;
}
