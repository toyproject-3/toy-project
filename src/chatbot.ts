import type {ChatbotHistoryMessage,ChatbotSource} from './api';

export type ChatbotMessage={
 id:number;
 role:'user'|'assistant';
 text:string;
 status?:'answer'|'unanswerable'|'error';
 requestText?:string;
 requestMessageId?:number;
 sources?:ChatbotSource[];
};

export function chatbotHistory(messages:ChatbotMessage[]):ChatbotHistoryMessage[]{
 const history:ChatbotHistoryMessage[]=[];
 for(const message of messages){
  if(message.role!=='assistant'||(message.status!=='answer'&&message.status!=='unanswerable'))continue;
  const question=messages.find(candidate=>candidate.id===message.requestMessageId&&candidate.role==='user');
  if(!question)continue;
  history.push({role:'user',content:question.text},{role:'assistant',content:message.text});
 }
 return history.slice(-8);
}
