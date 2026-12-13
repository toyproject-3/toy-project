import type {Language} from './data';

export type ChatbotMessage={
 id:number;
 role:'user'|'assistant';
 text:string;
 status?:'answer'|'unanswerable'|'error';
 requestText?:string;
 isMockResponse?:boolean;
 showLibraryRulesLink?:boolean;
};

export type ChatbotMockMode='unanswerable'|'error';
export type ChatbotReply=
 |{status:'answer';text:string;showLibraryRulesLink:boolean}
 |{status:'unanswerable'};

const mockReplies:Record<Language,string>={
 ko:'현재 AI 답변 기능을 준비 중이에요. 정확한 정보는 학교 공식 안내를 확인해 주세요.',
 en:"AI responses are being prepared. Please check the university's official notices for accurate information.",
 zh:'AI 回答功能正在准备中。准确信息请查看学校官方通知。',
 mn:'AI хариултын функцийг бэлтгэж байна. Үнэн зөв мэдээллийг сургуулийн албан ёсны мэдэгдлээс шалгана уу.'
};

export function parseChatbotMockInput(value:string,isDevelopment:boolean):{question:string;mode?:ChatbotMockMode}{
 const input=value.trim();
 const match=/^\[mock:(unanswerable|error)\]\s*/i.exec(input);
 if(!isDevelopment||!match)return {question:input};
 return {
  question:input.slice(match[0].length).trim(),
  mode:match[1].toLowerCase()==='error'?'error':'unanswerable'
 };
}

export async function createMockReply(language:Language,question:string,mode?:ChatbotMockMode):Promise<ChatbotReply>{
 await new Promise<void>(resolve=>setTimeout(resolve,350));
 if(mode==='error')throw new Error('Simulated chatbot response failure.');
 if(mode==='unanswerable'||!isLibraryQuestion(question))return {status:'unanswerable'};
 return {status:'answer',text:mockReplies[language],showLibraryRulesLink:true};
}

export function isLibraryQuestion(question:string):boolean{
 return /library|도서관|图书馆|номын\s+сан/i.test(question);
}
