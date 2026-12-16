import {Fragment,useEffect,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ApiError,getQuestionDetail,getQuestions,type QuestionPage,type QuestionSummary,type TranslationNote,type TranslationStatus} from './api';
import type {Language,Role} from './data';
import {AnswerEditor} from './StudentAnswerPage';
import Qa02ActionMenu from './Qa02ActionMenu';
import backIcon from './assets/figma/on02-back.svg';
import bellIcon from './assets/figma/qa01-bell.svg';
import checkIcon from './assets/figma/qa01-check.svg';
import commentIcon from './assets/figma/qa01-comment.svg';
import editIcon from './assets/figma/qa01-edit.svg';
import heartIcon from './assets/figma/qa01-heart.svg';
import mascot from './assets/figma/qa01-mascot-study.png';
import sadMascot from './assets/figma/qa01-mascot-sad.png';
import searchIcon from './assets/figma/qa01-search.svg';
import sparkIcon from './assets/figma/qa01-spark.svg';
import thumbIcon from './assets/figma/qa02-thumb.svg';

type Props={accessToken:string;language:Language;role:Role;onUnauthorized:(reason:'unauthorized')=>void};
type LoadState<T>={status:'loading'}|{status:'error';notFound?:boolean}|{status:'ready';data:T};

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
function QuestionCard({question,role}:{question:QuestionSummary;role:Role}){
 const {t}=useTranslation();
 const time=relativeTime(question.createdAt);
 const category=categoryKey(question.category);
 return <Link to={`/qna/${question.id}`} className={`qa01-card${role==='local'?' qa01-card-student':''}`}>
  <div className="qa01-card-tags"><span className="qa01-tag">{category?t(category):question.category}</span><TranslationBadge status={question.translationStatus}/></div>
  <h2 className="qa01-question-title"><span>Q.</span> {question.translationStatus==='translated'&&question.translated?question.translated.title:question.original.title}</h2>
  {question.answerCount===0&&<div className="qa01-answer-preview unanswered"><p>{t('qa01.card.noAnswer')}</p></div>}
  <div className="qa01-card-info"><span className="qa01-author-time">{question.author.name} · {t(time.key,{count:time.count})}</span><span className="qa01-stat" aria-label={t('qa01.card.answers',{count:question.answerCount})}><img src={commentIcon} alt=""/>{question.answerCount}</span><span className="qa01-stat-gap"/><span className="qa01-stat" aria-label={t('qa01.card.likes',{count:question.likeCount})}><img src={heartIcon} alt=""/>{question.likeCount}</span></div>
 </Link>;
}

export function ServerQuestionList({accessToken,language,role,onUnauthorized,search=false}:Props&{search?:boolean}){
 const {t}=useTranslation();
 const navigate=useNavigate();
 const [category,setCategory]=useState('전체');
 const [answered,setAnswered]=useState(false);
 const [draft,setDraft]=useState('');
 const [query,setQuery]=useState('');
 const [page,setPage]=useState(0);
 const [state,setState]=useState<LoadState<QuestionPage>>({status:'loading'});
 const key=JSON.stringify([language,category,answered,query,page,search]);
 const [loadedKey,setLoadedKey]=useState('');
 useEffect(()=>{
  let active=true;
  if(search&&!query){setLoadedKey(key);setState({status:'ready',data:{content:[],page:0,size:20,totalElements:0,hasNext:false}});return ()=>{active=false}}
  setState({status:'loading'});
  setLoadedKey(key);
  void getQuestions(accessToken,language,{page,category:category==='전체'?undefined:category,answered,q:query||undefined}).then(data=>{
   if(active)setState({status:'ready',data});
  }).catch((error:unknown)=>{
   if(!active)return;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load questions.',error);
   setState({status:'error'});
  });
  return ()=>{active=false};
 },[accessToken,language,category,answered,query,page,search,key,onUnauthorized]);
 const current=loadedKey===key?state:{status:'loading'} as const;
 const copy=role==='local'?'qa01.student':'qa01.foreign';
 const categories=[{value:'전체',key:'qa01.categories.all'},{value:'학사',key:'qa01.categories.academic'},{value:'생활',key:'qa01.categories.life'},{value:'수강신청',key:'qa01.categories.courseRegistration'}];
 return <main className={`qa01-page${search?' qa01-search-page':''}`}>
  <header className="qa01-header">
   <div className="home-status-bar" aria-hidden="true"><strong>9:41</strong><span className="home-status-icons"><span className="home-signal"><i/><i/><i/><i/></span><span className="home-battery"><i/></span></span></div>
   <div className="qa01-heading-row"><strong>{t('qa01.brand')}</strong><Link to="/notifications" aria-label={t('home.notifications')}><img src={bellIcon} alt=""/></Link></div>
   <div className="qa01-intro"><div className="qa01-intro-copy"><h1>{t(`${copy}.titleFirst`)}<br/>{t(`${copy}.titleSecond`)}</h1><p>{t(`${copy}.description`)}</p></div><div className="qa01-mascot-circle"><img src={mascot} alt={t('common.mascotAlt')}/></div></div>
  </header>
  <div className="qa01-search-row">{search?<form className="qa01-search qa01-search-form" role="search" onSubmit={event=>{event.preventDefault();setPage(0);setQuery(draft.trim())}}><input className="qa01-search-input" autoFocus value={draft} placeholder={t('qa01.search.placeholder')} aria-label={t('qa01.search.accessibilityLabel')} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Escape')navigate('/qna')}}/><button className="qa01-search-submit" type="submit" aria-label={t('qa01.search.submit')}><img src={searchIcon} alt=""/></button></form>:<Link to="/qna/search" className="qa01-search"><span>{t('qa01.search.placeholder')}</span><img src={searchIcon} alt=""/></Link>}</div>
  <section className={`qa01-list${search?' qa01-search-list':''}`}>
   {!search&&<><div className="qa01-categories" role="tablist" aria-label={t('qa01.filter.accessibilityLabel')}>{categories.map(item=><button type="button" role="tab" aria-selected={category===item.value} className={`qa01-category${category===item.value?' selected':''}`} key={item.value} onClick={()=>{setCategory(item.value);setPage(0)}}>{t(item.key)}</button>)}</div>
    <div className="qa01-filter-row"><span className="qa01-count">{current.status==='ready'?t('qa01.filter.questionCount',{count:current.data.totalElements}):null}</span><button type="button" className="qa01-completed-filter" aria-pressed={answered} onClick={()=>{setAnswered(!answered);setPage(0)}}><span className={`qa01-checkbox${answered?' selected':''}`}><img src={checkIcon} alt=""/></span>{t('qa01.filter.answeredOnly')}</button></div></>}
   {search&&!query?<p className="qa01-search-prompt">{t('qa01.search.prompt')}</p>:current.status==='loading'?<p className="qa01-empty" role="status">{t('qnaRead.loading')}</p>:current.status==='error'?<p className="qa01-empty" role="alert">{t('qnaRead.error')}</p>:<>{search&&<p className="qa01-search-count">{t('qa01.search.resultCount',{term:query,count:current.data.totalElements})}</p>}
    {current.data.content.length?<div className="qa01-cards">{current.data.content.map(question=><QuestionCard key={question.id} question={question} role={role}/>)}</div>:search?<div className="qa01-search-empty"><img className="qa01-search-empty-mascot" src={sadMascot} alt=""/><h2>{t('qa01.search.noResults')}</h2><p>{t('qa01.search.noResultsDescription')}</p></div>:role==='exchange'&&category==='전체'&&!answered?<div className="qa01-empty-state"><img className="qa01-empty-mascot" src={sadMascot} alt=""/><div className="qa01-empty-spacer" aria-hidden="true"/><h2>{t('qa01.empty.title')}</h2><p>{t('qa01.empty.description')}</p></div>:<p className="qa01-empty">{t(answered?'qa01.empty.completed':'qa01.empty.category')}</p>}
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
export function ServerQuestionDetail({accessToken,language,role,onUnauthorized,userId}:Props&{userId?:string|number}){
 const {t}=useTranslation();
 const {id}=useParams();
 const questionId=Number(id);
 const [state,setState]=useState<LoadState<Awaited<ReturnType<typeof getQuestionDetail>>>>({status:'loading'});
 const [questionOriginal,setQuestionOriginal]=useState(false);
 const [answersOriginal,setAnswersOriginal]=useState(false);
 useEffect(()=>{
  let active=true;
  let timer:ReturnType<typeof setTimeout>|undefined;
  setState({status:'loading'});
  setQuestionOriginal(false);
  setAnswersOriginal(false);
  if(!Number.isSafeInteger(questionId)||questionId<=0){setState({status:'error',notFound:true});return ()=>{active=false}}
  const load=()=>{
   void getQuestionDetail(accessToken,language,questionId).then(data=>{
    if(!active)return;
    setState({status:'ready',data});
    if(data.question.translationStatus==='pending'||data.answers.some(answer=>answer.translationStatus==='pending'))timer=setTimeout(load,3000);
   }).catch((error:unknown)=>{
    if(!active)return;
    if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
    console.error('Unable to load question detail.',error);
    setState({status:'error',notFound:error instanceof ApiError&&error.status===404});
   });
  };
  load();
  return ()=>{active=false;if(timer)clearTimeout(timer)};
 },[accessToken,language,questionId,onUnauthorized]);
 const question=state.status==='ready'?state.data.question:null;
 const questionCopy=question&&!questionOriginal&&question.translationStatus==='translated'&&question.translated?question.translated:question?.original;
 const category=question?categoryKey(question.category):undefined;
 return <main className={role==='local'?'qa02-student-page':'qa02-exchange-page'}>
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa02-student-scroll"><header className="qa02-topbar"><Link to="/qna" className="qa02-back" aria-label={t('qa02.back')}><img src={backIcon} alt=""/></Link><strong>{question?(category?t(category):question.category):t('qa02.detailTitle')}</strong>{question?.isMine&&question.acceptedAnswerId===null?<Qa02ActionMenu target="question" unavailable onEdit={()=>false} onConfirmDelete={()=>false}/>:<span className="qa02-share-space"/>}</header>
   {state.status==='loading'?<p className="qa02-not-found" role="status">{t('qnaRead.loading')}</p>:state.status==='error'?<p className="qa02-not-found" role="alert">{t(state.notFound?'qa02.questionNotFound':'qnaRead.error')}</p>:question&&questionCopy&&<>
    <section className="qa02-question">
     <div className="qa02-question-tags"><TranslationBadge status={question.translationStatus}/>{question.translationStatus==='translated'&&question.translated&&<TranslationToggle original={questionOriginal} onChange={setQuestionOriginal}/>}</div>
     <AnnotatedText content={questionCopy.title} notes={questionCopy===question.translated?question.translated.notes:[]} kind="title"/><AnnotatedText content={questionCopy.body} notes={questionCopy===question.translated?question.translated.notes:[]} kind="question"/>
     <div className="qa02-reactions"><span className="qa02-question-meta">{question.author.name} · {t(relativeTime(question.createdAt).key,{count:relativeTime(question.createdAt).count})}</span><span className="qa02-reaction"><img src={thumbIcon} alt=""/>{t('qa01.card.likes',{count:question.likeCount})}</span></div>
    </section>
    <div className="qa02-section-divider"/><section className="qa02-answers">
     <div className="qa02-answer-heading"><h2>{t('qa02.answerLabel')} <span>{state.data.answers.length}</span></h2>{state.data.answers.some(answer=>answer.translationStatus==='translated'&&answer.translated)&&<TranslationToggle original={answersOriginal} onChange={setAnswersOriginal}/>}</div>
     {state.data.answers.map(answer=>{const time=relativeTime(answer.createdAt);return <article className={`qa02-answer-card${role==='exchange'?' qa02-exchange-answer-card':''}${answer.isAccepted?' accepted':''}`} key={answer.id}>
      {answer.isAccepted&&<span className="qa02-accepted-label"><img src={checkIcon} alt=""/>{t('qa02.adoptedBadge')}</span>}
      <div className="qa02-answer-author qa02-server-answer-author"><span className="qa02-answer-avatar">{answer.author.name.slice(0,1)}</span><div><strong>{t(answer.author.role==='local'?'qa02.studentAuthor':'qa02.exchangeAuthor',{name:answer.author.name})}</strong><span>{t(time.key,{count:time.count})}</span></div>{userId!==undefined&&String(userId)===String(answer.author.id)&&!answer.isAccepted&&<Qa02ActionMenu target="answer" unavailable onEdit={()=>false} onConfirmDelete={()=>false}/>}</div>
      <AnnotatedText content={!answersOriginal&&answer.translationStatus==='translated'&&answer.translated?answer.translated.body:answer.original.body} notes={!answersOriginal&&answer.translationStatus==='translated'&&answer.translated?answer.translated.notes:[]} kind="answer"/><div className="qa02-answer-bottom"><TranslationBadge status={answer.translationStatus}/><span className="qa02-answer-reaction qa02-server-answer-reaction" aria-label={t('qa01.card.likes',{count:answer.likeCount})}><img src={heartIcon} alt=""/>{answer.likeCount}</span></div>
     </article>})}
    </section>
   </>}
  </div>
  {role==='local'&&state.status==='ready'&&<div className="qa02-answer-dock"><Link to={`/qna/${questionId}/answer`} className="qa02-answer-placeholder">{t('qa02.answerInput')}</Link></div>}
  <div className="qa02-home-indicator" aria-hidden="true"/>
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
 return <AnswerEditor question={{author:question.author.name,title:copy.title,body:copy.body}} backTo={`/qna/${questionId}`} answer={draft} onChange={value=>onDraftChange(questionId,value)} onSubmit={()=>void submit()} language={language} server pending={submitting} translationStatus={translationStatus} error={error??undefined}/>;
}
