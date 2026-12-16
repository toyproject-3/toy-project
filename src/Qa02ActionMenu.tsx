import {createPortal} from 'react-dom';
import {useEffect,useId,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import qa02MoreIcon from './assets/figma/qa02-more.svg';

type Target='question'|'answer';
type Mode='closed'|'menu'|'confirm';
type Props={target:Target;onEdit:()=>boolean;onConfirmDelete:()=>boolean;unavailable?:boolean};

export default function Qa02ActionMenu({target,onEdit,onConfirmDelete,unavailable=false}:Props){
 const {t}=useTranslation();
 const [mode,setMode]=useState<Mode>('closed');
 const [actionError,setActionError]=useState<'editUnavailable'|'deleteUnavailable'|null>(null);
 const triggerRef=useRef<HTMLButtonElement>(null);
 const dialogRef=useRef<HTMLElement|null>(null);
 const wasOpenRef=useRef(false);
 const id=useId();
 const menuTitleId=`qa02-action-menu-${id}`;
 const confirmTitleId=`qa02-action-confirm-title-${id}`;
 const confirmDescriptionId=`qa02-action-confirm-description-${id}`;

 useEffect(()=>{
  if(mode==='closed'){
   if(wasOpenRef.current){
    triggerRef.current?.focus();
    wasOpenRef.current=false;
   }
   return;
  }
  wasOpenRef.current=true;
  const handleKeyDown=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){
    event.preventDefault();
    setMode('closed');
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
  dialogRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  return ()=>document.removeEventListener('keydown',handleKeyDown);
 },[mode]);

 const close=()=>{setActionError(null);setMode('closed')};
 const edit=()=>{
  if(!unavailable&&onEdit()){close();return}
  setActionError('editUnavailable');
 };
 const confirmDelete=()=>{
  if(!unavailable&&onConfirmDelete()){close();return}
  setActionError('deleteUnavailable');
 };
 const overlay=mode==='closed'?null:createPortal(
  <div className="qa02-action-overlay" onClick={close}>
   <div className="qa02-action-screen">
    {mode==='menu'?<section
     ref={dialogRef}
     className="qa02-action-sheet"
     role="dialog"
     aria-modal="true"
     aria-labelledby={menuTitleId}
     onClick={event=>event.stopPropagation()}
    >
     <h2 className="qa02-action-sr-only" id={menuTitleId}>{t('qa02.actions.menuTitle')}</h2>
     <span className="qa02-action-handle" aria-hidden="true"/>
     <span className="qa02-action-spacer" aria-hidden="true"/>
     <button type="button" className="qa02-action-menu-item" onClick={edit}>{t('qa02.actions.edit')}</button>
     <button type="button" className="qa02-action-menu-item delete" onClick={()=>{if(unavailable)setActionError('deleteUnavailable');else{setActionError(null);setMode('confirm')}}}>{t('qa02.actions.delete')}</button>
     {actionError&&<p className="qa02-action-error" role="alert">{t(`qa02.actions.${actionError}`)}</p>}
    </section>:<section
     ref={dialogRef}
     className="qa02-action-confirm"
     role="dialog"
     aria-modal="true"
     aria-labelledby={confirmTitleId}
     aria-describedby={confirmDescriptionId}
     onClick={event=>event.stopPropagation()}
    >
     <h2 id={confirmTitleId}>{t(`qa02.actions.${target}DeleteTitle`)}</h2>
     <p id={confirmDescriptionId}>{t('qa02.actions.deleteWarning')}</p>
     {actionError&&<p className="qa02-action-error" role="alert">{t(`qa02.actions.${actionError}`)}</p>}
     <div className="qa02-action-confirm-buttons">
      <button type="button" className="cancel" onClick={close}>{t('qa02.cancel')}</button>
      <button type="button" className="delete" onClick={confirmDelete}>{t('qa02.actions.confirmDelete')}</button>
     </div>
    </section>}
   </div>
  </div>,
  document.body
 );

 return <>
  <button
   ref={triggerRef}
   type="button"
   className="qa02-action-trigger"
   aria-label={t('qa02.actions.moreOptions')}
   aria-haspopup="dialog"
   aria-expanded={mode!=='closed'}
   onClick={()=>setMode('menu')}
  ><img src={qa02MoreIcon} alt=""/></button>
  {overlay}
 </>;
}
