import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {ApiError,createAnswerComment,getAnswerComments,type AnswerComment} from './api';
import type {Language,Role} from './data';
import {commentCopyForLanguage} from './qnaTranslations';
import {publicAuthorName} from './qnaAuthors';
import commentIcon from './assets/figma/qa02-comment.svg';
import sparkIcon from './assets/figma/qa01-spark.svg';
import sendIcon from './assets/figma/qa02-send.svg';

export type ServerCommentState={draft:string;submission:{kind:'posting'}|{kind:'confirmed';id:number}|{kind:'unknown'}|null};
type Source={kind:'server';accessToken:string;onUnauthorized:(reason:'unauthorized')=>void;state:ServerCommentState;onStateChange:(update:(state:ServerCommentState)=>ServerCommentState)=>void}|{kind:'mock';user:string;role:Role;initial:AnswerComment[]};
type Props={answerId:number;count:number;language:Language;showOriginal:boolean;allowLocalToggle?:boolean;source:Source;children:ReactNode};

export function mockAnswerComments(questionId:number,answerId:number,language:Language):AnswerComment[]{
 if(questionId!==1||answerId!==11)return [];
 return [{id:1,answerId,author:{id:1,name:'박OO',role:'local'},sourceLanguage:'ko',original:{body:'저도 궁금했어요!'},translated:language==='ko'?null:{body:commentCopyForLanguage(language)},translationStatus:language==='ko'?'same-language':'translated',createdAt:new Date().toISOString()}];
}
function errorKey(error:unknown):string{
 if(error instanceof ApiError){
  if(error.code==='network')return 'network';
  if(error.status===400)return 'invalid';
  if(error.status===403)return 'forbidden';
  if(error.status===404)return 'notFound';
 }
 return 'generic';
}
function relativeTime(createdAt:string):{key:string;count?:number}{
 const seconds=Math.max(0,Math.floor((Date.now()-Date.parse(createdAt))/1000));
 if(seconds<60)return {key:'qa01.time.justNow'};
 if(seconds<3600)return {key:'qa01.time.minutesAgo',count:Math.floor(seconds/60)};
 if(seconds<86400)return {key:'qa01.time.hoursAgo',count:Math.floor(seconds/3600)};
 return {key:'qa01.time.daysAgo',count:Math.floor(seconds/86400)};
}

export default function AnswerComments({answerId,count,language,showOriginal,allowLocalToggle=false,source,children}:Props){
 const {t}=useTranslation();
 const [open,setOpen]=useState(false);
 const [comments,setComments]=useState<AnswerComment[]|null>(source.kind==='mock'?source.initial:null);
 const [mockDraft,setMockDraft]=useState('');
 const [loading,setLoading]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const [revision,setRevision]=useState(0);
 const [unknownChecked,setUnknownChecked]=useState(false);
 const [commentOriginal,setCommentOriginal]=useState(false);
 const busyRef=useRef(false);
 const mounted=useRef(true);
 const token=source.kind==='server'?source.accessToken:null;
 const onUnauthorized=source.kind==='server'?source.onUnauthorized:undefined;
 const onStateChange=source.kind==='server'?source.onStateChange:undefined;
 const draft=source.kind==='server'?source.state.draft:mockDraft;
 const submission=source.kind==='server'?source.state.submission:null;
 const submissionKind=submission?.kind;
 const postedId=submission?.kind==='confirmed'?submission.id:null;
 const syncKey=submissionKind==='unknown'?'unknown':postedId!==null?`confirmed:${postedId}`:'';
 useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false}},[]);
 useEffect(()=>{
  if(!open||!token)return;
  let active=true;
  let timer:ReturnType<typeof setTimeout>|undefined;
  setLoading(true);
  setError(null);
  void getAnswerComments(token,answerId,language).then(result=>{
   if(!active)return;
   setComments(result);
   if(postedId!==null){
    if(result.some(comment=>comment.id===postedId))onStateChange?.(current=>current.submission?.kind==='confirmed'&&current.submission.id===postedId?{...current,submission:null}:current);
    else setError('refresh');
   }
   if(submissionKind==='unknown')setUnknownChecked(true);
   if(result.some(comment=>comment.translationStatus==='pending'&&comment.sourceLanguage!==language))timer=setTimeout(()=>setRevision(value=>value+1),3000);
  }).catch((failure:unknown)=>{
   if(!active)return;
   if(failure instanceof ApiError&&failure.code==='unauthorized'){onUnauthorized?.('unauthorized');return}
   console.error('Unable to load answer comments.',failure);
   setError(errorKey(failure));
  }).finally(()=>{if(active)setLoading(false)});
  return ()=>{active=false;if(timer)clearTimeout(timer)};
 },[open,token,answerId,language,revision,syncKey,onUnauthorized]);
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const body=draft.trim();
  if(!body||busyRef.current||loading||submission)return;
  if(source.kind==='mock'){
   setComments(current=>[...(current??[]),{id:Date.now(),answerId,author:{id:1,name:source.user,role:source.role},sourceLanguage:language,original:{body},translated:null,translationStatus:'same-language',createdAt:new Date().toISOString()}]);
   setMockDraft('');
   return;
  }
  busyRef.current=true;
  setBusy(true);
  setError(null);
  setUnknownChecked(false);
  source.onStateChange(current=>({...current,submission:{kind:'posting'}}));
  try{
   const created=await createAnswerComment(source.accessToken,answerId,body);
   source.onStateChange(current=>current.submission?.kind==='posting'?{draft:'',submission:{kind:'confirmed',id:created.id}}:current);
  }catch(failure){
   if(failure instanceof ApiError&&failure.code==='unauthorized'){
    source.onStateChange(current=>current.submission?.kind==='posting'?{...current,submission:null}:current);
    if(mounted.current)source.onUnauthorized('unauthorized');
    return;
   }
   console.error('Unable to post answer comment.',failure);
   if(!(failure instanceof ApiError)||failure.code==='network'||failure.code==='invalid_response'||(failure.status!==undefined&&failure.status>=500)){
    source.onStateChange(current=>current.submission?.kind==='posting'?{...current,submission:{kind:'unknown'}}:current);
   }else{
    source.onStateChange(current=>current.submission?.kind==='posting'?{...current,submission:null}:current);
    if(mounted.current)setError(errorKey(failure));
   }
  }finally{
   busyRef.current=false;
   if(mounted.current)setBusy(false);
  }
 };
 const displayedCount=comments?.length??count;
 return <>
  <div className="qa02-answer-bottom">{children}<button type="button" className={`qa02-comments-toggle${open?' active':''}`} aria-expanded={open} onClick={()=>setOpen(value=>!value)}><img src={commentIcon} alt=""/>{t('qa02.commentCount',{count:displayedCount})}</button></div>
  {open&&<div className="qa02-comments">
   {loading&&<p className="qa02-comment-status" role="status">{t('qa02.comments.loading')}</p>}
   {comments?.map(comment=>{
    const translated=comment.sourceLanguage!==language&&comment.translationStatus==='translated'&&comment.translated;
    const time=relativeTime(comment.createdAt);
    const name=publicAuthorName(comment.author);
    return <div className="qa02-comment-card" key={comment.id}><span className="qa02-comment-avatar">{Array.from(name)[0]}</span><div className="qa02-comment-copy"><strong>{comment.author.role==='local'?t('qa02.studentAuthor',{name}):name} · {t(time.key,{count:time.count})}</strong><p>{!showOriginal&&!commentOriginal&&translated?translated.body:comment.original.body}</p>{translated?<><span className="qa02-translation-tag"><img src={sparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>{allowLocalToggle&&<button type="button" className="qa02-comment-language-toggle" onClick={()=>setCommentOriginal(value=>!value)}>{t(commentOriginal?'qa02.translation':'qa02.original')}</button>}</>:comment.sourceLanguage!==language&&(comment.translationStatus==='pending'||comment.translationStatus==='failed')&&<span className="translation-pending-tag">{t(comment.translationStatus==='pending'?'qa01.card.translationPending':'qnaRead.translationFailed')}</span>}</div></div>;
   })}
   {!loading&&comments?.length===0&&(!submission||(submissionKind==='unknown'&&unknownChecked&&!error))&&<p className="qa02-comment-status">{t('qa02.comments.empty')}</p>}
   {error&&<p className="qa02-comment-status qa02-like-error" role="alert">{t(`qa02.comments.${postedId!==null?'postedRefresh':error}`)} {source.kind==='server'&&<button type="button" onClick={()=>setRevision(value=>value+1)} disabled={loading}>{t('qnaRead.retry')}</button>}</p>}
   {submissionKind==='unknown'&&<p className="qa02-comment-status qa02-like-error" role="alert">{t('qa02.comments.unknown')} {source.kind==='server'&&unknownChecked&&!loading&&!error&&<button type="button" onClick={()=>{source.onStateChange(current=>current.submission?.kind==='unknown'?{draft:'',submission:null}:current);setUnknownChecked(false)}}>{t('qa02.comments.startNew')}</button>}</p>}
   <form className="qa02-comment-form" onSubmit={event=>void submit(event)}><input value={draft} maxLength={300} disabled={busy||submissionKind==='posting'||submissionKind==='unknown'} onChange={event=>{const value=event.target.value;if(source.kind==='server')source.onStateChange(current=>({...current,draft:value}));else setMockDraft(value)}} placeholder={t('qa02.commentInput')} aria-label={t('qa02.commentInput')}/><button type="submit" aria-label={t('qa02.commentSubmit')} disabled={!draft.trim()||busy||loading||Boolean(submission)}><img src={sendIcon} alt=""/></button></form>
  </div>}
 </>;
}
