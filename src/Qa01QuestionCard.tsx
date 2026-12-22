import type {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {Link} from 'react-router-dom';
import type {Language,Role} from './data';
import type {AnswerPreview as AnswerPreviewData} from './api';
import AnswerPreview from './AnswerPreview';
import commentIcon from './assets/figma/qa01-comment.svg';
import heartIcon from './assets/figma/qa01-heart.svg';

type Preview={kind:'answer';author:string;body:string}|{kind:'unanswered'}|{kind:'unavailable'}|{kind:'server';data:AnswerPreviewData|null;language:Language};

export default function Qa01QuestionCard({to,role,category,badge,title,preview,author,time,answerCount,likeCount}:{
 to:string;role:Role;category:string;badge:ReactNode;title:string;preview:Preview;author:string;time:string;answerCount:number;likeCount:number;
}){
 const {t}=useTranslation();
 return <Link to={to} className={`qa01-card${role==='local'?' qa01-card-student':''}`}>
  <div className="qa01-card-tags"><span className="qa01-tag">{category}</span>{badge}</div>
  <h2 className="qa01-question-title"><span>Q.</span> {title}</h2>
  {preview.kind==='server'?<AnswerPreview preview={preview.data} language={preview.language}/>:preview.kind!=='unavailable'&&<div className={`qa01-answer-preview${preview.kind==='unanswered'?' unanswered':''}`}>{preview.kind==='answer'?<><span className="qa01-answer-avatar">{preview.author.slice(0,1)}</span><p>{preview.body}</p></>:<p>{t('qa01.card.noAnswer')}</p>}</div>}
  <div className="qa01-card-info"><span className="qa01-author-time">{author} · {time}</span><span className="qa01-stat" role="img" aria-label={t('qa01.card.answers',{count:answerCount})}><img src={commentIcon} alt=""/><span>{answerCount}</span></span><span className="qa01-stat-gap"/><span className="qa01-stat" role="img" aria-label={t('qa01.card.likes',{count:likeCount})}><img src={heartIcon} alt=""/><span>{likeCount}</span></span></div>
 </Link>;
}
