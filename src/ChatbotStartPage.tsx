import type {FormEvent} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import chatbotAvatar from './assets/figma/cb01-ai-profile.png';
import backIcon from './assets/figma/cb01-back.svg';
import sendIcon from './assets/figma/cb01-send.svg';
import './cb01.css';

type Props={
 value:string;
 userName:string;
 sending:boolean;
 onChange:(value:string)=>void;
 onSubmit:(question:string)=>void;
};

const suggestionKeys=[
 'chatbot.suggestions.libraryLaptop',
 'chatbot.suggestions.courseChange',
 'chatbot.suggestions.registrationCard'
] as const;

export default function ChatbotStartPage({value,userName,sending,onChange,onSubmit}:Props){
 const {t}=useTranslation();
 const location=useLocation();
 const navigate=useNavigate();
 const handleSubmit=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const question=value.trim();
  if(question)onSubmit(question);
 };
 const handleBack=()=>location.key==='default'?navigate('/'):navigate(-1);
 return <main className="cb01-page">
  <div className="cb01-status" aria-hidden="true">
   <strong>9:41</strong>
   <span className="cb01-status-icons">
    <span className="cb01-signal"><i/><i/><i/><i/></span>
    <span className="cb01-battery"><i/></span>
   </span>
  </div>
  <header className="cb01-header">
   <button type="button" className="cb01-back" aria-label={t('chatbot.back')} onClick={handleBack}><img src={backIcon} alt=""/></button>
   <strong>{t('chatbot.title')}</strong>
   <span className="cb01-header-spacer" aria-hidden="true"/>
  </header>
  <section className="cb01-conversation" aria-label={t('chatbot.title')}>
   <div className="cb01-message-row">
    <img className="cb01-avatar" src={chatbotAvatar} alt=""/>
    <div className="cb01-message-content">
     <strong className="cb01-name">{t('chatbot.title')}</strong>
     <div className="cb01-welcome">
      <p>{t('chatbot.welcomeFirst',{name:userName})}</p>
      <p>{t('chatbot.welcomeSecond')}</p>
     </div>
    </div>
   </div>
   <div className="cb01-suggestions">
    <p>{t('chatbot.suggestionHeading')}</p>
    {suggestionKeys.map(key=><button type="button" className="cb01-suggestion" key={key} onClick={()=>onChange(t(key))}>{t(key)}</button>)}
   </div>
   <p className="cb01-notice">{t('chatbot.notice')}</p>
  </section>
  <form className="cb01-composer" onSubmit={handleSubmit} aria-busy={sending}>
   <input
    aria-label={t('chatbot.inputLabel')}
    autoComplete="off"
    className="cb01-input"
    disabled={sending}
    onChange={event=>onChange(event.target.value)}
    placeholder={t('chatbot.placeholder')}
    value={value}
   />
   <button type="submit" className="cb01-send" aria-label={t('chatbot.send')} disabled={sending}>
    <img src={sendIcon} alt=""/>
   </button>
  </form>
  <div className="cb01-home-indicator" aria-hidden="true"/>
 </main>;
}
