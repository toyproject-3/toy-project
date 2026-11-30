import {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {type Language,type Question,languageNames} from './data';
import on02BackIcon from './assets/figma/on02-back.svg';
import qa01SparkIcon from './assets/figma/qa01-spark.svg';

type Props={
 questions:Question[];
 onAnswer:(questionId:number,text:string)=>void;
 language:Language;
};

export default function StudentAnswerPage({questions,onAnswer,language}:Props){
 const {t}=useTranslation();
 const {id}=useParams();
 const navigate=useNavigate();
 const [answer,setAnswer]=useState('');
 const question=questions.find(item=>item.id===Number(id));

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
  onAnswer(question.id,answer.trim());
  navigate(`/qna/${question.id}`);
 };

 return <main className="qa04-student-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa04-student-scroll">
   <header className="qa04-topbar">
    <Link to={`/qna/${question.id}`} className="qa04-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link>
    <strong>{t('qa04.title')}</strong>
    <span className="qa04-topbar-space"/>
   </header>
   <div className="qa04-content">
    <article className="qa04-question-card">
     <span>{t('qa04.questionBy',{name:question.author})}</span>
     <strong>Q. {question.translation}</strong>
     <p>{question.bodyTranslation}</p>
    </article>
    <section className="qa04-answer-editor">
     <label htmlFor="qa04-answer">{t('qa04.answerLabel')}</label>
     <textarea id="qa04-answer" value={answer} onChange={event=>setAnswer(event.target.value)} placeholder={t('qa04.answerPlaceholder')}/>
     <span className="qa04-answer-count">{t('qa04.characterCount',{count:answer.length,min:10})}</span>
    </section>
    <div className="qa04-translation-note"><img src={qa01SparkIcon} alt=""/><span>{t('qa04.translationNote',{language:languageNames[language]})}</span></div>
   </div>
  </div>
  <button type="button" className="qa04-submit" disabled={answer.trim().length<10} onClick={submit}>{t('qa04.submit')}</button>
  <div className="qa04-home-indicator" aria-hidden="true"/>
 </main>;
}
