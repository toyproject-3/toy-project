import {useEffect,useState,type FormEvent} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ChevronRight,Info,X} from 'lucide-react';
import Qa02ActionMenu from './Qa02ActionMenu';
import type {Answer,Language,Question} from './data';
import {answerCopyForLanguage,commentCopyForLanguage,hasAnswerTranslationForLanguage,hasQuestionTranslationForLanguage,questionCopyForLanguage} from './qnaTranslations';
import on02BackIcon from './assets/figma/on02-back.svg';
import qa01HeartIcon from './assets/figma/qa01-heart.svg';
import qa01CheckIcon from './assets/figma/qa01-check.svg';
import qa01SparkIcon from './assets/figma/qa01-spark.svg';
import qa02CommentIcon from './assets/figma/qa02-comment.svg';
import qa02ShareIcon from './assets/figma/qa02-share.svg';
import qa02ThumbIcon from './assets/figma/qa02-thumb.svg';

type ForeignComment={id:string;author:string;name:string;original:string;translated:string};

type Props={
 questions:Question[];
 language:Language;
 onAdopt:(questionId:number,answerId:number)=>void;
 onLike:(questionId:number,answerId?:number)=>void;
 user:string;
 isSameUser:(first:string,second:string,ownerId?:string)=>boolean;
 onDeleteQuestion:(questionId:number)=>boolean;
 onDeleteAnswer:(questionId:number,answerId:number)=>boolean;
};

const answerTimes:Record<number,{unit:'hoursAgo'|'minutesAgo';count:number}>={11:{unit:'hoursAgo',count:1},12:{unit:'minutesAgo',count:30},21:{unit:'hoursAgo',count:1}};

function initialComments(questionId:number,language:Language,studentName:string):ForeignComment[]{
 return questionId===1?[{
  id:'mock-comment-1',
  author:'박',
  name:studentName,
  original:'저도 궁금했어요!',
  translated:commentCopyForLanguage(language)
 }]:[];
}

function translatedAnswerText(answer:Answer,language:Language,showOriginal:boolean,cultureTipExpanded:boolean,onCultureTipToggle:()=>void){
 const text=showOriginal?answer.text:answerCopyForLanguage(answer,language);
 if(showOriginal||language!=='en'||answer.id!==11)return text;
 const term='add/drop period';
 const index=text.indexOf(term);
 if(index<0)return text;
 return <>{text.slice(0,index)}<button type="button" className="qa02-glossary-term" aria-expanded={cultureTipExpanded} onClick={onCultureTipToggle}>{term}</button>{text.slice(index+term.length)}</>;
}

export default function ForeignQnaDetail({questions,language,onAdopt,onLike,user,isSameUser,onDeleteQuestion,onDeleteAnswer}:Props){
 const {t}=useTranslation();
 const {id}=useParams();
 const navigate=useNavigate();
 const question=questions.find(item=>item.id===Number(id));
 const [showQuestionOriginal,setShowQuestionOriginal]=useState(false);
 const [showRepliesOriginal,setShowRepliesOriginal]=useState(false);
 const [cultureTipExpanded,setCultureTipExpanded]=useState(false);
 const [draft,setDraft]=useState('');
 const [comments,setComments]=useState<ForeignComment[]>(()=>initialComments(Number(id),language,t('qa02.studentAuthor',{name:'박OO'})));
 const [confirm,setConfirm]=useState<number|null>(null);

 useEffect(()=>{
  setShowQuestionOriginal(false);
  setShowRepliesOriginal(false);
  setCultureTipExpanded(false);
  setDraft('');
  setComments(initialComments(Number(id),language,t('qa02.studentAuthor',{name:'박OO'})));
  setConfirm(null);
 },[id,language]);

 if(!question)return <main className="qa02-exchange-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa02-student-scroll"><header className="qa02-topbar"><Link to="/qna" className="qa02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link><strong>{t('qa02.detailTitle')}</strong><span className="qa02-share-space"/></header><p className="qa02-not-found">{t('qa02.questionNotFound')}</p></div>
  <div className="qa02-home-indicator" aria-hidden="true"/>
 </main>;

 const questionCopy=questionCopyForLanguage(question,language);
 const questionPending=question.translationStatus==='pending'&&question.sourceLanguage!==language;
 const showQuestionTranslationControls=hasQuestionTranslationForLanguage(question,language);
 const questionUsesOriginal=showQuestionOriginal||!showQuestionTranslationControls;
 const showRepliesTranslationControls=question.answers.some(answer=>hasAnswerTranslationForLanguage(answer,language))
  ||comments.some(comment=>comment.translated!==comment.original);
 const hasAcceptedAnswer=question.acceptedId!==undefined;
 const sortedAnswers=[...question.answers].sort((a,b)=>Number(b.id===question.acceptedId)-Number(a.id===question.acceptedId));
 const categoryKeys:Record<string,string>={'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'};
 const category=categoryKeys[question.category]?t(categoryKeys[question.category]):question.category;
 const timeParts=question.createdAt.match(/^(\d+)(분|시간|일) 전$/);
 const createdAt=timeParts?t(`qa01.time.${timeParts[2]==='분'?'minutesAgo':timeParts[2]==='시간'?'hoursAgo':'daysAgo'}`,{count:Number(timeParts[1])}):question.createdAt==='어제'?t('qa01.time.yesterday'):question.createdAt==='방금 전'?t('qa01.time.justNow'):question.createdAt;
 const selectedAnswer=question.answers.find(answer=>answer.id===confirm);
 const canAdopt=isSameUser(question.author,user,question.authorId);
 const canEditQuestion=isSameUser(question.author,user,question.authorId)&&!hasAcceptedAnswer;
 const submitComment=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const text=draft.trim();
  if(!text)return;
  setComments(previous=>[...previous,{id:`comment-${Date.now()}`,author:user.slice(0,1),name:t('qa02.exchangeAuthor',{name:user}),original:text,translated:text}]);
  setDraft('');
 };
 const confirmAdoption=()=>{
  if(confirm===null)return;
  onAdopt(question.id,confirm);
  setConfirm(null);
 };

 return <main className="qa02-exchange-page">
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
    {questionPending?<div className="qa02-question-tags"><span className="translation-pending-tag">{t('qa01.card.translationPending')}</span></div>:showQuestionTranslationControls&&<div className="qa02-question-tags">
     <span className="qa02-translation-tag"><img src={qa01SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>
     <div className="qa02-translation-toggle" role="group" aria-label={t('qa02.translationToggleLabel')}>
      <button type="button" className={showQuestionOriginal?'selected':''} aria-pressed={showQuestionOriginal} onClick={()=>{setShowQuestionOriginal(true);setCultureTipExpanded(false)}}>{t('qa02.original')}</button>
      <button type="button" className={!showQuestionOriginal?'selected':''} aria-pressed={!showQuestionOriginal} onClick={()=>{setShowQuestionOriginal(false);setCultureTipExpanded(false)}}>{t('qa02.translation')}</button>
     </div>
    </div>}
    <h1><span>Q.</span> {questionUsesOriginal?question.title:questionCopy.title}</h1>
    <p className="qa02-question-body">{questionUsesOriginal?question.body:questionCopy.body}</p>
    <div className="qa02-reactions">
     <span className="qa02-question-meta">{question.author} · {createdAt}</span>
     <button type="button" className="qa02-reaction qa02-reaction-button" aria-label={t('qa01.card.likes',{count:question.likes})} onClick={()=>onLike(question.id)}><img src={qa02ThumbIcon} alt=""/>{t('qa01.card.likes',{count:question.likes})}</button>
     <span className="qa02-reaction-gap"/>
     <span className="qa02-reaction"><img src={qa02CommentIcon} alt=""/>{t('qa02.commentCount',{count:comments.length})}</span>
    </div>
    {comments.map(comment=><div className="qa02-comment-card" key={comment.id}>
     <span className="qa02-comment-avatar">{comment.author}</span>
     <div className="qa02-comment-copy">
      <strong>{comment.name}</strong>
      <p>{showRepliesOriginal?comment.original:comment.translated}</p>
      <span className="qa02-translation-tag"><img src={qa01SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>
     </div>
    </div>)}
   </section>
   <div className="qa02-section-divider"/>
   <section className="qa02-answers">
    <div className="qa02-answer-heading">
     <h2>{t('qa02.answerLabel')} <span>{question.answers.length}</span></h2>
     {showRepliesTranslationControls&&<div className="qa02-translation-toggle" role="group" aria-label={t('qa02.translationToggleLabel')}>
      <button type="button" className={showRepliesOriginal?'selected':''} aria-pressed={showRepliesOriginal} onClick={()=>{setShowRepliesOriginal(true);setCultureTipExpanded(false)}}>{t('qa02.original')}</button>
      <button type="button" className={!showRepliesOriginal?'selected':''} aria-pressed={!showRepliesOriginal} onClick={()=>{setShowRepliesOriginal(false);setCultureTipExpanded(false)}}>{t('qa02.translation')}</button>
     </div>}
    </div>
    {sortedAnswers.map(answer=>{
     const accepted=answer.id===question.acceptedId;
     const canEditAnswer=isSameUser(answer.author,user,answer.authorId)&&!accepted;
     const translatedText=translatedAnswerText(answer,language,showRepliesOriginal,cultureTipExpanded,()=>setCultureTipExpanded(expanded=>!expanded));
     return <article className={`qa02-answer-card qa02-exchange-answer-card${accepted?' accepted':''}`} key={answer.id}>
      {accepted&&<span className="qa02-accepted-label"><img src={qa01CheckIcon} alt=""/>{t('qa02.adoptedBadge')}</span>}
      <div className="qa02-answer-author qa02-exchange-answer-author">
       <span className="qa02-answer-avatar">{answer.author.slice(0,1)}</span>
       <div><strong>{t('qa02.studentAuthor',{name:`${answer.author.slice(0,1)}OO`})}</strong><span>{answerTimes[answer.id]?t(`qa01.time.${answerTimes[answer.id].unit}`,{count:answerTimes[answer.id].count}):t('qa01.time.justNow')}</span></div>
       {canAdopt&&question.acceptedId===undefined&&!accepted&&<button type="button" className="qa02-adopt-button" onClick={()=>setConfirm(answer.id)}>{t('qa02.adopt')}</button>}
       {canEditAnswer&&<Qa02ActionMenu target="answer" onEdit={()=>{navigate(`/qna/mock/${question.id}/answer/${answer.id}/edit`);return true}} onConfirmDelete={()=>onDeleteAnswer(question.id,answer.id)}/>}
      </div>
      <p className="qa02-answer-text">{translatedText}</p>
      {cultureTipExpanded&&!showRepliesOriginal&&question.id===1&&answer.id===11&&<div className="qa02-cultural-tip">
       <div className="qa02-cultural-tip-heading"><Info size={16}/><strong>{t('qa02.culture.title')}</strong><button type="button" aria-label={t('qa02.culture.close')} onClick={()=>setCultureTipExpanded(false)}><X size={14}/></button></div>
       <p>{t('qa02.culture.description')}</p>
      </div>}
      <div className="qa02-answer-bottom">
       {answer.translationStatus==='pending'&&answer.sourceLanguage!==language?<span className="translation-pending-tag">{t('qa01.card.translationPending')}</span>:hasAnswerTranslationForLanguage(answer,language)&&<span className="qa02-translation-tag"><img src={qa01SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>}
       <button type="button" className="qa02-answer-reaction qa02-reaction-button" aria-label={t('qa01.card.likes',{count:answer.likes})} onClick={()=>onLike(question.id,answer.id)}><img src={qa01HeartIcon} alt=""/><span>{answer.likes}</span></button>
      </div>
     </article>;
    })}
   </section>
  </div>
  <form className="qa02-answer-dock qa02-exchange-comment-dock" onSubmit={submitComment}>
   <input className="qa02-exchange-comment-input" value={draft} onChange={event=>setDraft(event.target.value)} placeholder={t('qa02.commentInput')} aria-label={t('qa02.commentInput')}/>
   <button type="submit" className="qa02-exchange-comment-submit" aria-label={t('qa02.commentSubmit')} disabled={!draft.trim()}><ChevronRight size={24}/></button>
  </form>
  <div className="qa02-home-indicator" aria-hidden="true"/>
  {selectedAnswer&&<div className="qa02-adopt-backdrop">
   <section className="qa02-adopt-dialog" role="dialog" aria-modal="true" aria-labelledby="qa02-adopt-title">
    <h2 id="qa02-adopt-title">{t('qa02.adoption.title')}</h2>
    <p className="qa02-adopt-description">{t('qa02.adoption.descriptionFirst')}<br/>{t('qa02.adoption.descriptionSecond')}</p>
    <p className="qa02-adopt-note">{t('qa02.adoption.note')}</p>
    <div className="qa02-adopt-preview">
     <strong>{t('qa02.adoption.answerBy',{name:`${selectedAnswer.author.slice(0,1)}OO`})}</strong>
     <p>{answerCopyForLanguage(selectedAnswer,language)}</p>
    </div>
    <div className="qa02-adopt-actions">
     <button type="button" className="qa02-adopt-cancel" onClick={()=>setConfirm(null)}>{t('qa02.cancel')}</button>
     <button type="button" className="qa02-adopt-confirm" onClick={confirmAdoption}>{t('qa02.adopt')}</button>
    </div>
   </section>
  </div>}
 </main>;
}
