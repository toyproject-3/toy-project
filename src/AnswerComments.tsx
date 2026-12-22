import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {X} from 'lucide-react';
import {ApiError,getAnswerComments,type AnswerComment} from './api';
import type {Language,Role} from './data';
import {commentCopyForLanguage} from './qnaTranslations';
import {publicAuthorName} from './qnaAuthors';
import commentIcon from './assets/figma/qa02-comment.svg';
import sparkIcon from './assets/figma/qa01-spark.svg';
import sendIcon from './assets/figma/qa02-send.svg';

export type ServerCommentState={draft:string;submission:{kind:'posting'}|{kind:'confirmed';id:number;comment:AnswerComment}|{kind:'unknown'}|null};
type Source={kind:'server';accessToken:string;onUnauthorized:(reason:'unauthorized')=>void;state:ServerCommentState;onStateChange:(update:(state:ServerCommentState)=>ServerCommentState)=>void}|{kind:'mock';user:string;role:Role;initial:AnswerComment[]};
type Props={answerId:number;count:number;language:Language;showOriginal:boolean;allowLocalToggle?:boolean;open:boolean;onSelect:()=>void;source:Source;children:ReactNode};
type CommentDockProps={answerNumber:number;draft:string;busy?:boolean;disabled?:boolean;error?:string|null;status?:string|null;onChange:(value:string)=>void;onSubmit:()=>void|Promise<void>;onClose:()=>void};

export function mockAnswerComments(questionId:number,answerId:number,language:Language):AnswerComment[]{
 if(questionId!==1||answerId!==11)return [];
 return [{id:1,answerId,author:{id:1,name:'박OO',role:'local'},sourceLanguage:'ko',original:{body:'저도 궁금했어요!'},translated:language==='ko'?null:{body:commentCopyForLanguage(language)},translationStatus:language==='ko'?'same-language':'translated',createdAt:new Date().toISOString()}];
}
export function answerCommentErrorKey(error:unknown):string{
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

function useKeyboardInset():number{
 const [inset,setInset]=useState(0);
 useEffect(()=>{
  const viewport=window.visualViewport;
  if(!viewport)return;
  const update=()=>setInset(Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop));
  update();
  viewport.addEventListener('resize',update);
  viewport.addEventListener('scroll',update);
  return ()=>{
   viewport.removeEventListener('resize',update);
   viewport.removeEventListener('scroll',update);
  };
 },[]);
 return inset;
}

export function AnswerCommentDock({answerNumber,draft,busy=false,disabled=false,error=null,status=null,onChange,onSubmit,onClose}:CommentDockProps){
 const {t}=useTranslation();
 const input=useRef<HTMLInputElement>(null);
 const keyboardInset=useKeyboardInset();
 useEffect(()=>{input.current?.focus()},[answerNumber]);
 const submit=(event:FormEvent<HTMLFormElement>)=>{event.preventDefault();void onSubmit()};
 const unavailable=busy||disabled;
 return <div className="qa02-answer-dock qa02-comment-dock" style={keyboardInset>0?{bottom:keyboardInset}:undefined}>
  <div className="qa02-comment-mode">
   <div className="qa02-comment-mode-copy">
    <strong>{t('qa02.commentWrite')}</strong>
    <span>{error?t(`qa02.comments.${error}`):status||t('qa02.commentTarget',{answer:answerNumber})}</span>
   </div>
   <button type="button" className="qa02-comment-close" aria-label={t('qa02.closeComments')} onClick={onClose}><X size={18}/></button>
  </div>
  <form className="qa02-comment-dock-form" onSubmit={submit}>
   <input ref={input} value={draft} maxLength={300} disabled={unavailable} onChange={event=>onChange(event.target.value)} placeholder={t('qa02.commentInput')} aria-label={t('qa02.commentInput')}/>
   <button type="submit" aria-label={t('qa02.commentSubmit')} disabled={!draft.trim()||unavailable}><img src={sendIcon} alt=""/></button>
  </form>
 </div>;
}

export default function AnswerComments({answerId,count,language,showOriginal,allowLocalToggle=false,open,onSelect,source,children}:Props){
 const {t}=useTranslation();
 const [comments,setComments]=useState<AnswerComment[]|null>(source.kind==='mock'?source.initial:null);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const [revision,setRevision]=useState(0);
 const [unknownChecked,setUnknownChecked]=useState(false);
 const [commentOriginal,setCommentOriginal]=useState(false);
 const token=source.kind==='server'?source.accessToken:null;
 const onUnauthorized=source.kind==='server'?source.onUnauthorized:undefined;
 const onStateChange=source.kind==='server'?source.onStateChange:undefined;
 const submission=source.kind==='server'?source.state.submission:null;
 const submissionKind=submission?.kind;
 const postedId=submission?.kind==='confirmed'?submission.id:null;
 const postedComment=submission?.kind==='confirmed'?submission.comment:null;
 const syncKey=submissionKind==='unknown'?'unknown':postedId!==null?`confirmed:${postedId}`:'';
 useEffect(()=>{
  if(source.kind==='mock')setComments(source.initial);
 },[source]);
 useEffect(()=>{
  if(!postedComment)return;
  setComments(current=>{
   const previous=current??[];
   return previous.some(comment=>comment.id===postedComment.id)?previous:[...previous,postedComment];
  });
 },[postedComment]);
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
   setError(answerCommentErrorKey(failure));
  }).finally(()=>{if(active)setLoading(false)});
  return ()=>{active=false;if(timer)clearTimeout(timer)};
 },[open,token,answerId,language,revision,syncKey,onUnauthorized]);
 const displayedCount=comments?.length??count;
 return <>
  <div className="qa02-answer-bottom">{children}<button type="button" className={`qa02-comments-toggle${open?' active':''}`} aria-expanded={open} onClick={onSelect}><img src={commentIcon} alt=""/>{t('qa02.commentCount',{count:displayedCount})}</button></div>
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
  </div>}
 </>;
}
