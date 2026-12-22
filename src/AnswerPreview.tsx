import {useTranslation} from 'react-i18next';
import type {AnswerPreview as AnswerPreviewData} from './api';
import type {Language} from './data';

export default function AnswerPreview({preview,language}:{preview:AnswerPreviewData|null;language:Language}){
 const {t}=useTranslation();
 if(!preview)return null;
 const needsTranslation=preview.sourceLanguage!==language;
 const body=needsTranslation&&preview.translationStatus==='translated'&&preview.translated?preview.translated.body:preview.original.body;
 const status=needsTranslation&&(preview.translationStatus==='pending'||preview.translationStatus==='failed')?preview.translationStatus:null;
 return <div className="qa01-answer-preview">
  <span className="qa01-answer-avatar" aria-hidden="true">A</span>
  <div className="qa01-answer-preview-content"><p>{body}</p>{status&&<span className="translation-pending-tag">{t(status==='pending'?'qa01.card.translationPending':'qnaRead.translationFailed')}</span>}</div>
 </div>;
}
