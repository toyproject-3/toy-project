import type {FormEvent} from 'react';
import {useEffect,useRef} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import chatbotAvatar from './assets/figma/cb01-ai-profile.png';
import backIcon from './assets/figma/cb01-back.svg';
import libraryArrowIcon from './assets/figma/cb02-library-arrow.svg';
import sendIcon from './assets/figma/cb01-send.svg';
import type {ChatbotMessage} from './chatbotMock';
import './cb01.css';
import './cb02.css';

type Props={
 messages:ChatbotMessage[];
 value:string;
 sending:boolean;
 onChange:(value:string)=>void;
 onSubmit:(question:string)=>void;
 onRetry:(messageId:number)=>void;
 onAskInQna:(question:string)=>void;
};

export default function ChatbotConversationPage({messages,value,sending,onChange,onSubmit,onRetry,onAskInQna}:Props){
 const {t}=useTranslation();
 const location=useLocation();
 const navigate=useNavigate();
 const conversation=useRef<HTMLElement>(null);
 useEffect(()=>{
  const element=conversation.current;
  if(element)element.scrollTo({top:element.scrollHeight,behavior:'smooth'});
 },[messages,sending]);
 const handleSubmit=(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  const question=value.trim();
  if(question&&!sending)onSubmit(question);
 };
 const handleBack=()=>location.key==='default'?navigate('/chatbot'):navigate(-1);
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
  <section ref={conversation} className="cb01-conversation cb02-messages" aria-label={t('chatbot.title')} role="log" aria-live="polite">
   {messages.map(message=>message.role==='user'
    ?<div className="cb02-user-row" key={message.id}><div className="cb02-user-bubble">{message.text}</div></div>
    :<div className="cb02-ai-row" key={message.id}>
      <img className="cb01-avatar" src={chatbotAvatar} alt=""/>
      <div className="cb01-message-content">
       <strong className="cb01-name">{t('chatbot.title')}</strong>
       <div className="cb02-ai-bubble">
        {message.status==='unanswerable'
         ?<><p role="status">{t('chatbot.unanswerable')}</p><button type="button" className="cb02-library-link" disabled={sending} onClick={()=>onAskInQna(message.requestText??'')}>{t('chatbot.askInQna')}<img src={libraryArrowIcon} alt=""/></button></>
         :message.status==='error'
          ?<><p role="alert">{t('chatbot.responseError')}</p><button type="button" className="cb02-library-link" disabled={sending} onClick={()=>onRetry(message.id)}>{t('chatbot.retry')}<img src={libraryArrowIcon} alt=""/></button></>
          :<>{message.isMockResponse&&<strong className="cb02-mock-label">{t('chatbot.mockLabel')}</strong>}<p>{message.text}</p>{message.showLibraryRulesLink&&<><strong className="cb02-source-label">{t('chatbot.sourceLabel')}</strong><Link className="cb02-library-link" to="/library/rules">{t('chatbot.viewLibraryRules')}<img src={libraryArrowIcon} alt=""/></Link></>}</>}
       </div>
      </div>
     </div>)}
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
