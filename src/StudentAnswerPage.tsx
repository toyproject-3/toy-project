import {useEffect,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,Navigate,useNavigate,useParams} from 'react-router-dom';
import {type Language,type Question,languageNames} from './data';
import on02BackIcon from './assets/figma/on02-back.svg';
import qa01SparkIcon from './assets/figma/qa01-spark.svg';

type Props={
 questions:Question[];
 onAnswer:(questionId:number,text:string)=>void;
 onUpdateAnswer?:(questionId:number,answerId:number,text:string)=>boolean;
 user?:string;
 isSameUser?:(first:string,second:string,ownerId?:string)=>boolean;
 language:Language;
};

type AnswerEditorProps={
 question:{author:string;title:string;body:string};
 backTo:string;
 answer:string;
 onChange:(value:string)=>void;
 onSubmit:()=>void;
 language:Language;
 isEditing?:boolean;
 pending?:boolean;
 server?:boolean;
 translationStatus?:'pending'|'failed';
 error?:string;
};

export function AnswerEditor({question,backTo,answer,onChange,onSubmit,language,isEditing=false,pending=false,server=false,translationStatus,error}:AnswerEditorProps){
 const {t}=useTranslation();
 const valid=answer.trim().length>=10&&(!server||answer.length<=1000);
 return <main className="qa04-student-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa04-student-scroll">
   <header className="qa04-topbar">
    <Link to={backTo} className="qa04-back" aria-label={t('qa02.back')} aria-disabled={pending&&isEditing} onClick={event=>{if(pending&&isEditing)event.preventDefault()}}><img src={on02BackIcon} alt=""/></Link>
    <strong>{t(isEditing?'qa04.editTitle':'qa04.title')}</strong>
    <span className="qa04-topbar-space"/>
   </header>
   <div className="qa04-content">
    <article className="qa04-question-card">
     <span>{t('qa04.questionBy',{name:question.author})}</span>
     <strong>Q. {question.title}</strong>
     <p>{question.body}</p>
    </article>
    {translationStatus&&<span className="translation-pending-tag" role="status">{t(translationStatus==='pending'?'qa01.card.translationPending':'qnaRead.translationFailed')}</span>}
    <section className="qa04-answer-editor">
     <label htmlFor="qa04-answer">{t('qa04.answerLabel')}</label>
     <textarea id="qa04-answer" value={answer} maxLength={server?1000:undefined} disabled={pending} onChange={event=>onChange(event.target.value)} placeholder={t('qa04.answerPlaceholder')}/>
     <span className="qa04-answer-count">{t(server?'qa04.characterCountWithMax':'qa04.characterCount',{count:answer.length,min:10,max:1000})}</span>
    </section>
    <div className="qa04-translation-note"><img src={qa01SparkIcon} alt=""/><span>{t(server?'qa04.serverTranslationNote':isEditing?'qa04.editTranslationNote':'qa04.translationNote',{language:languageNames[language]})}</span></div>
    {error&&<p className="qa04-edit-error" role="alert">{t(error)}</p>}
   </div>
  </div>
  <button type="button" className="qa04-submit" disabled={!valid||pending} onClick={onSubmit}>{t(pending?(isEditing?'qnaEdit.saving':'qa04.submitting'):isEditing?'qa04.saveChanges':'qa04.submit')}</button>
  <div className="qa04-home-indicator" aria-hidden="true"/>
 </main>;
}

export default function StudentAnswerPage({questions,onAnswer,onUpdateAnswer,user,isSameUser,language}:Props){
 const {t}=useTranslation();
 const {id,answerId}=useParams();
 const navigate=useNavigate();
 const [answer,setAnswer]=useState('');
 const [editError,setEditError]=useState(false);
 const question=questions.find(item=>item.id===Number(id));
 const editingAnswer=answerId===undefined?undefined:question?.answers.find(item=>item.id===Number(answerId));
 const isEditing=answerId!==undefined;

 useEffect(()=>{
  setAnswer(editingAnswer?.text??'');
  setEditError(false);
 },[id,answerId]);

 if(isEditing&&(!question||!editingAnswer||!user||!isSameUser?.(editingAnswer.author,user,editingAnswer.authorId)||question.acceptedId===editingAnswer.id)){
  return <Navigate to={question?`/qna/mock/${question.id}`:'/qna'} replace/>;
 }

 if(!question)return <main className="qa04-student-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa04-student-scroll">
   <header className="qa04-topbar"><Link to="/qna" className="qa04-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link><strong>{t('qa04.title')}</strong><span className="qa04-topbar-space"/></header>
   <p className="qa04-not-found">{t('qa02.questionNotFound')}</p>
  </div>
  <div className="qa04-home-indicator" aria-hidden="true"/>
 </main>;

 const submit=()=>{
  if(answer.trim().length<10)return;
  if(isEditing){
   if(!editingAnswer||!onUpdateAnswer?.(question.id,editingAnswer.id,answer.trim())){setEditError(true);return}
  }else onAnswer(question.id,answer.trim());
  navigate(`/qna/mock/${question.id}`);
 };

 return <AnswerEditor
  question={{author:question.author,title:question.translationStale||question.translationStatus==='pending'?question.title:question.translation,body:question.translationStale||question.translationStatus==='pending'?question.body:question.bodyTranslation}}
  backTo={`/qna/mock/${question.id}`} answer={answer} onChange={setAnswer} onSubmit={submit}
  language={language} isEditing={isEditing} error={editError?'qa04.editUnavailable':undefined}
 />;
}
