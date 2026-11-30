import {initialQuestions,type Language} from './data';
import {questionCopyForLanguage} from './qnaTranslations';

type TranslationExample={
 title:string;
 body:string;
 koreanTitle:string;
 koreanBody:string;
};

export type QuestionTranslationResult={
 title:string;
 body:string;
 status:'translated'|'same-language'|'unsupported';
};

const englishExamples:TranslationExample[]=initialQuestions.map(question=>({
 title:question.title,
 body:question.body,
 koreanTitle:question.translation,
 koreanBody:question.bodyTranslation
}));

function examplesForLanguage(language:'zh'|'mn'):TranslationExample[]{
 return initialQuestions.map(question=>{
  const copy=questionCopyForLanguage(question,language);
  return {
   title:copy.title,
   body:copy.body,
   koreanTitle:question.translation,
   koreanBody:question.bodyTranslation
  };
 });
}

const translationExamples:Record<Exclude<Language,'ko'>,TranslationExample[]>={
 en:englishExamples,
 zh:examplesForLanguage('zh'),
 mn:examplesForLanguage('mn')
};

export async function translateQuestionToKorean(title:string,body:string,language:Language):Promise<QuestionTranslationResult>{
 await new Promise<void>(resolve=>setTimeout(resolve,700));

 if(language==='ko')return {title,body,status:'same-language'};

 const example=translationExamples[language].find(item=>item.title===title.trim()&&item.body===body.trim());
 if(!example)return {title,body,status:'unsupported'};

 return {title:example.koreanTitle,body:example.koreanBody,status:'translated'};
}
