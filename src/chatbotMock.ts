import type {Language} from './data';

export type ChatbotMessage={
 id:number;
 role:'user'|'assistant';
 text:string;
 isMockResponse?:boolean;
 showLibraryRulesLink?:boolean;
};

const mockReplies:Record<Language,string>={
 ko:'현재 AI 답변 기능을 준비 중이에요. 정확한 정보는 학교 공식 안내를 확인해 주세요.',
 en:"AI responses are being prepared. Please check the university's official notices for accurate information.",
 zh:'AI 回答功能正在准备中。准确信息请查看学校官方通知。',
 mn:'AI хариултын функцийг бэлтгэж байна. Үнэн зөв мэдээллийг сургуулийн албан ёсны мэдэгдлээс шалгана уу.'
};

export async function createMockReply(language:Language):Promise<string>{
 await new Promise<void>(resolve=>setTimeout(resolve,350));
 return mockReplies[language];
}

export function isLibraryQuestion(question:string):boolean{
 return /library|도서관|图书馆|номын\s+сан/i.test(question);
}
