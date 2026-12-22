import type {FormEvent} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import chatbotAvatar from './assets/figma/cb01-ai-profile.png';
import backIcon from './assets/figma/cb01-back.svg';
import libraryArrowIcon from './assets/figma/cb02-library-arrow.svg';
import sendIcon from './assets/figma/cb01-send.svg';
import type {ChatbotLanguage} from './api';
import './cb01.css';

type Props={
 value:string;
 userName:string;
 language:ChatbotLanguage|null;
 sending:boolean;
 onSelectLanguage:(language:ChatbotLanguage)=>void;
 onChange:(value:string)=>void;
 onSubmit:(question:string)=>void;
};

const suggestionKeys=[
 'chatbot.suggestions.libraryLaptop',
 'chatbot.suggestions.librarySeatReservation',
 'chatbot.suggestions.readingRoomClosing'
] as const;

export default function ChatbotStartPage({value,userName,language,sending,onSelectLanguage,onChange,onSubmit}:Props){
 const {t}=useTranslation();
 const location=useLocation();
 const navigate=useNavigate();
 const handleSubmit=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const question=value.trim();
  if(question&&!sending)onSubmit(question);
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
  <section className="cb01-conversation cb01-start-conversation" aria-label={t('chatbot.title')}>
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
   {!language?<div className="cb01-suggestions">
    <div className="cb01-suggestion-box">
     <p id="cb01-language-label">{t('chatbot.languageSupport')}</p>
     <div className="cb01-language-options" role="group" aria-labelledby="cb01-language-label">
      <button type="button" className="cb01-suggestion" lang="ko" onClick={()=>onSelectLanguage('ko')}>한국어</button>
      <button type="button" className="cb01-suggestion" lang="en" onClick={()=>onSelectLanguage('en')}>English</button>
     </div>
    </div>
   </div>:<div className="cb01-suggestions">
    <div className="cb01-suggestion-box">
     <p>{t('chatbot.suggestionHeading')}</p>
     <div className="cb01-suggestion-list">
      {suggestionKeys.map(key=><button type="button" className="cb01-suggestion" key={key} disabled={sending} onClick={()=>onSubmit(t(key,{lng:language}))}>
       <span className="cb01-suggestion-label">{t(key,{lng:language})}</span>
       <img className="cb01-suggestion-arrow" src={libraryArrowIcon} alt=""/>
      </button>)}
     </div>
    </div>
   </div>}
   <p className="cb01-notice">{t('chatbot.notice')}</p>
  </section>
  {language&&<form className="cb01-composer" onSubmit={handleSubmit} aria-busy={sending}>
   <input
    aria-label={t('chatbot.inputLabel')}
    autoComplete="off"
    className="cb01-input"
    disabled={sending}
    maxLength={300}
    onChange={event=>onChange(event.target.value)}
    placeholder={t('chatbot.placeholder')}
    value={value}
   />
   <button type="submit" className="cb01-send" aria-label={t('chatbot.send')} disabled={sending}>
    <img src={sendIcon} alt=""/>
   </button>
  </form>}
  <div className="cb01-home-indicator" aria-hidden="true"/>
 </main>;
}
