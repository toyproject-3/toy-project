import {useEffect,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {ApiError,getNotificationSettings,updateNotificationSettings,type NotificationSettings as Settings} from './api';

type Props={accessToken:string;onUnauthorized:(reason:'unauthorized')=>void};
type State={status:'loading'}|{status:'error'}|{status:'ready';settings:Settings};
const fields=['answer','commentLike','dday'] as const;

export default function NotificationSettings({accessToken,onUnauthorized}:Props){
 const {t}=useTranslation();
 const [state,setState]=useState<State>({status:'loading'});
 const [reload,setReload]=useState(0);
 const [saveError,setSaveError]=useState(false);
 const [saving,setSaving]=useState(false);
 const busy=useRef(false);
 const generation=useRef(0);

 useEffect(()=>{
  const current=++generation.current;
  busy.current=false;
  setSaving(false);
  setState({status:'loading'});
  setSaveError(false);
  void getNotificationSettings(accessToken).then(settings=>{
   if(current===generation.current)setState({status:'ready',settings});
  }).catch((error:unknown)=>{
   if(current!==generation.current)return;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to load notification settings.',error);
   setState({status:'error'});
  });
  return ()=>{generation.current+=1};
 },[accessToken,onUnauthorized,reload]);

 const change=async(field:keyof Settings)=>{
  if(busy.current||saveError||state.status!=='ready')return;
  const previous=state.settings;
  const current=generation.current;
  busy.current=true;
  setSaving(true);
  setState({status:'ready',settings:{...previous,[field]:!previous[field]}});
  try{
   const settings=await updateNotificationSettings(accessToken,{[field]:!previous[field]});
   if(current===generation.current)setState({status:'ready',settings});
  }catch(error){
   if(current!==generation.current)return;
   if(error instanceof ApiError&&error.code==='unauthorized'){onUnauthorized('unauthorized');return}
   console.error('Unable to update notification settings.',error);
   setState({status:'ready',settings:previous});
   setSaveError(true);
  }finally{
   if(current===generation.current){
    busy.current=false;
    setSaving(false);
   }
  }
 };
 return <section className="my03-notifications">
  <h2>{t('notificationSettings.title')}</h2>
  {state.status==='loading'?<p role="status">{t('notificationSettings.loading')}</p>:
   state.status==='error'?<p role="alert">{t('notificationSettings.loadError')} <button type="button" onClick={()=>setReload(value=>value+1)}>{t('notificationSettings.retry')}</button></p>:
   <>
    {fields.map(field=><div className="my03-notification-row" key={field}>
     <span id={`notification-setting-${field}`}>{t(`notificationSettings.${field}`)}</span>
     <button type="button" role="switch" aria-labelledby={`notification-setting-${field}`} aria-checked={state.settings[field]} disabled={saving||saveError} className="my03-notification-toggle" onClick={()=>void change(field)}><span/></button>
    </div>)}
    {saveError&&<p role="alert">{t('notificationSettings.saveError')} <button type="button" onClick={()=>setReload(value=>value+1)}>{t('notificationSettings.retry')}</button></p>}
    <div className="my03-language-note"><p>{t('notificationSettings.note')}</p></div>
   </>}
 </section>;
}
