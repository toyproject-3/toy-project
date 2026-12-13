import type {Answer,Language,Question} from './data';

type QuestionCopy={title:string;body:string};

const questionCopies:Record<number,Partial<Record<Language,QuestionCopy>>>={
 1:{
  zh:{title:'选课调整期间可以更换课程吗？',body:'我选了市场营销原论，但想上别的课程。可以更换吗？'},
  mn:{title:'Хичээл өөрчлөх хугацаанд хичээлээ сольж болох уу?',body:'Би маркетингийн хичээлд бүртгүүлсэн ч өөр хичээл үзмээр байна. Сольж болох уу?'}
 },
 2:{
  zh:{title:'外国人登录证在哪里续签？',body:'我可以在哪里续签外国人登录证？'},
  mn:{title:'Гадаадын иргэний үнэмлэхийг хаана сунгах вэ?',body:'Бүртгэлийн үнэмлэхээ хаана сунгуулж болох вэ?'}
 },
 3:{
  zh:{title:'如何预约图书馆座位？',body:'我想预约图书馆座位。'},
  mn:{title:'Номын сангийн суудлыг хэрхэн захиалах вэ?',body:'Би номын сангийн суудал захиалахыг хүсэж байна.'}
 }
};

const answerCopies:Record<number,Partial<Record<Language,string>>>={
 11:{
  zh:'你可以在学校门户网站取消原课程并选修新课程。请查看选课调整期间的规定。',
  mn:'Сургуулийн портал дээр хуучин хичээлээ цуцалж, шинэ хичээлд бүртгүүлээрэй. Хичээл өөрчлөх хугацааны мэдээллийг шалгана уу.'
 },
 12:{
  zh:'也请查看选课公告。',
  mn:'Хичээл сонголтын зарлалыг мөн шалгаарай.'
 },
 21:{
  zh:'可以在出入境管理事务所续签。请先在线预约！',
  mn:'Гадаадын иргэн, харьяатын газарт сунгуулж болно. Эхлээд онлайнаар цаг аваарай!'
 }
};

export function questionCopyForLanguage(question:Question,language:Language):QuestionCopy{
 if(question.translationStale||question.translationStatus==='pending')return {title:question.title,body:question.body};
 if(language==='ko')return {title:question.translation,body:question.bodyTranslation};
 return questionCopies[question.id]?.[language]??{title:question.title,body:question.body};
}

export function hasQuestionTranslationForLanguage(question:Question,language:Language):boolean{
 if(question.translationStale||question.translationStatus==='pending'||question.sourceLanguage===language)return false;
 const copy=questionCopyForLanguage(question,language);
 return copy.title!==question.title||copy.body!==question.body;
}

export function answerCopyForLanguage(answer:Answer,language:Language):string{
 if(answer.translationStale||answer.translationStatus==='pending'||answer.sourceLanguage===language)return answer.text;
 if(language==='ko')return answer.text;
 if(language==='en')return answer.translation;
 return answerCopies[answer.id]?.[language]??answer.translation;
}

export function hasAnswerTranslationForLanguage(answer:Answer,language:Language):boolean{
 if(answer.translationStale||answer.translationStatus==='pending'||answer.sourceLanguage===language)return false;
 return answerCopyForLanguage(answer,language)!==answer.text;
}

export function commentCopyForLanguage(language:Language):string{
 switch(language){
  case 'zh':return '我也很好奇！';
  case 'mn':return 'Надад ч бас сонирхолтой байсан！';
  case 'ko':return '저도 궁금했어요!';
  case 'en':return 'I was curious too!';
 }
}
