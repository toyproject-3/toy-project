import type {FormEvent} from 'react';
import {useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import chatbotAvatar from './assets/figma/cb01-ai-profile.png';
import backIcon from './assets/figma/cb01-back.svg';
import libraryArrowIcon from './assets/figma/cb02-library-arrow.svg';
import retryIcon from './assets/figma/cb02-retry.svg';
import sendIcon from './assets/figma/cb01-send.svg';
import type {ChatbotMessage} from './chatbot';
import type {Role} from './data';
import './cb01.css';
import './cb02.css';

type Props={
 messages:ChatbotMessage[];
 role:Role;
 value:string;
 sending:boolean;
 onChange:(value:string)=>void;
 onSubmit:(question:string)=>void;
 onRetry:(messageId:number)=>void;
 onAskInQna:(question:string,choice?:'keep'|'replace')=>boolean;
};

const sourcePages:Record<string,{path:string;label:string}>={
 library_rules:{path:'/library/rules',label:'chatbot.viewLibraryRules'},
 library_hours:{path:'/library',label:'library.hoursTitle'},
 library_seat_guide:{path:'/library/seat-guide',label:'library.seatGuide.header'},
 course_practice:{path:'/course',label:'coursePractice.header'}
};

export default function ChatbotConversationPage({messages,role,value,sending,onChange,onSubmit,onRetry,onAskInQna}:Props){
 const {t}=useTranslation();
 const location=useLocation();
 const navigate=useNavigate();
 const conversation=useRef<HTMLElement>(null);
 const [draftConflict,setDraftConflict]=useState<number|null>(null);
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
         ?<><p role="status">{t(role==='local'?'chatbot.unanswerableLocal':'chatbot.unanswerable')}</p><button type="button" className="cb02-library-link" disabled={sending} onClick={()=>{if(onAskInQna(message.requestText??''))setDraftConflict(message.id)}}>{t(role==='local'?'chatbot.browseQna':'chatbot.askInQna')}<img src={libraryArrowIcon} alt=""/></button>
          {draftConflict===message.id&&<div className="cb02-draft-choice" role="group" aria-label={t('chatbot.draftConflict')}>
           <p>{t('chatbot.draftConflict')}</p>
           <div className="cb02-draft-actions">
            <button type="button" className="cb02-library-link" autoFocus onClick={()=>{onAskInQna(message.requestText??'','keep');setDraftConflict(null)}}>{t('chatbot.keepDraft')}</button>
            <button type="button" className="cb02-library-link" onClick={()=>{onAskInQna(message.requestText??'','replace');setDraftConflict(null)}}>{t('chatbot.replaceDraft')}</button>
           </div>
          </div>}
         </>
         :message.status==='error'
          ?<><p role="alert">{t('chatbot.responseError')}</p><button type="button" className="cb02-library-link" disabled={sending} onClick={()=>onRetry(message.id)}><img src={retryIcon} alt=""/>{t('chatbot.retry')}</button></>
          :<><p>{message.text}</p>{Boolean(message.sources?.length)&&<><strong className="cb02-source-label">{t('chatbot.sourceLabel')}</strong>{message.sources?.map((source,index)=>{
           const page=source.type==='app_page'&&Object.hasOwn(sourcePages,source.page)?sourcePages[source.page]:undefined;
           return page?<Link key={`${source.type}:${source.page}:${index}`} className="cb02-library-link" to={page.path}>{t(page.label)}<img src={libraryArrowIcon} alt=""/></Link>:<span key={`${source.type}:${source.page}:${index}`} className="cb02-source-label">{source.page}</span>;
          })}</>}</>}
       </div>
      </div>
     </div>)}
  </section>
  <p className="cb01-notice cb02-notice">{t('chatbot.notice')}</p>
  <form className="cb01-composer" onSubmit={handleSubmit} aria-busy={sending}>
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
  </form>
  <div className="cb01-home-indicator" aria-hidden="true"/>
 </main>;
}
