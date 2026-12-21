import {createPortal} from 'react-dom';
import {useCallback,useEffect,useId,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {useLocation,useNavigate} from 'react-router-dom';
import {X} from 'lucide-react';
import checkIcon from './assets/figma/check.svg';
import chevronRightIcon from './assets/figma/my01-chevron-right.svg';
import rowChevronRightIcon from './assets/figma/my03-chevron-right.svg';
import {languageNames,type Language} from './data';
import './myLanguagePicker.css';

const languageOptions:readonly Language[]=['ko','en','zh','mn'];
const historyStateKey='sungshinLanguageSheet';

type Props={
 appearance:'card'|'row';
 language:Language;
 onLanguageChange:(language:Language)=>Promise<boolean>;
 saving:boolean;
 error:string|null;
};

export default function MyLanguagePicker({appearance,language,onLanguageChange,saving,error}:Props){
 const {t}=useTranslation();
 const location=useLocation();
 const navigate=useNavigate();
 const open=location.state?.[historyStateKey]===true;
 const [attemptedEntry,setAttemptedEntry]=useState<string|null>(null);
 const triggerRef=useRef<HTMLButtonElement>(null);
 const dialogRef=useRef<HTMLElement>(null);
 const wasOpenRef=useRef(false);
 const id=useId();
 const titleId=`my-language-title-${id}`;

 // Keep the URL unchanged and let Back/Forward restore the sheet with the page.
 const openSheet=()=>{
  if(open||saving)return;
  setAttemptedEntry(null);
  navigate(location.pathname+location.search+location.hash,{
   state:{...location.state,[historyStateKey]:true}
  });
 };
 const closeSheet=useCallback(()=>{
  // A pending save may finish after the user has already gone back.
  if(!saving&&window.history.state?.key===location.key)navigate(-1);
 },[saving,location.key,navigate]);

 useEffect(()=>{
  if(!open){
   if(wasOpenRef.current)triggerRef.current?.focus();
   wasOpenRef.current=false;
   return;
  }
  wasOpenRef.current=true;
  const root=document.getElementById('root');
  const previousInert=root?.inert;
  if(root)root.inert=true;
  const previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const frame=window.requestAnimationFrame(()=>{
   dialogRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
  });
  const handleKeyDown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){
    if(!saving){event.preventDefault();closeSheet()}
    return;
   }
   if(event.key!=='Tab')return;
   const buttons=dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
   if(!buttons?.length)return;
   const first=buttons[0];
   const last=buttons[buttons.length-1];
   if(event.shiftKey&&document.activeElement===first){
    event.preventDefault();
    last.focus();
   }else if(!event.shiftKey&&document.activeElement===last){
    event.preventDefault();
    first.focus();
   }
  };
  document.addEventListener('keydown',handleKeyDown);
  return ()=>{
   window.cancelAnimationFrame(frame);
   document.removeEventListener('keydown',handleKeyDown);
   if(root)root.inert=previousInert??false;
   document.body.style.overflow=previousOverflow;
  };
 },[closeSheet,open,saving]);

 const selectLanguage=async(option:Language)=>{
  if(saving)return;
  setAttemptedEntry(location.key);
  if(await onLanguageChange(option))closeSheet();
 };
 const sheet=open?createPortal(
  <div className="my-language-overlay" onClick={closeSheet}>
   <div className="my-language-screen">
    <section
     ref={dialogRef}
     className="my-language-sheet"
     role="dialog"
     aria-modal="true"
     aria-labelledby={titleId}
     aria-busy={saving}
     onClick={event=>event.stopPropagation()}
    >
     <span className="my-language-handle" aria-hidden="true"/>
     <header className="my-language-sheet-header">
      <h2 id={titleId}>{t('myPage.chooseLanguage')}</h2>
      <button type="button" className="my-language-close" disabled={saving} aria-label={t('myPage.closeLanguageSelector')} onClick={closeSheet}><X size={20}/></button>
     </header>
     <div className="my-language-options" role="radiogroup" aria-label={t('myPage.translationLanguage')}>
      {languageOptions.map(option=>{
       const selected=language===option;
       return <button type="button" role="radio" disabled={saving} aria-checked={selected} className={`my-language-option${selected?' selected':''}`} key={option} onClick={()=>void selectLanguage(option)}>
        <span lang={option}>{languageNames[option]}</span>
        <span className={`my-language-check${selected?' selected':''}`} aria-hidden="true">{selected&&<img src={checkIcon} alt=""/>}</span>
       </button>;
      })}
     </div>
     {saving&&<p className="my-language-status" role="status">{t('myPage.savingLanguage')}</p>}
     {error&&attemptedEntry===location.key&&<p className="my-language-status error" role="alert">{t(error)}</p>}
    </section>
   </div>
  </div>,
  document.body
 ):null;

 return <>
  <button
   ref={triggerRef}
   type="button"
   className={appearance==='card'?'my-language-card':'my03-language-row'}
   disabled={saving}
   aria-haspopup="dialog"
   aria-expanded={open}
   aria-label={`${t('myPage.translationLanguage')}: ${languageNames[language]}`}
   onClick={openSheet}
  >
   <strong>{t('myPage.translationLanguage')}</strong>
   <span>{languageNames[language]}</span>
   <img src={appearance==='card'?chevronRightIcon:rowChevronRightIcon} alt=""/>
  </button>
  {sheet}
 </>;
}
