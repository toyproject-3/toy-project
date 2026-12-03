export type Role = 'exchange'|'local';
export type Language = 'en'|'zh'|'mn'|'ko';
export type Answer = {id:number;author:string;text:string;translation:string;likes:number};
export type Question = {id:number;category:string;author:string;title:string;translation:string;body:string;bodyTranslation:string;likes:number;views?:number;answers:Answer[];acceptedId?:number;createdAt:string};
export type Course = {id:string;registrationCode?:string;name:string;credits:number;day:string;period:string;category:string};
export const initialQuestions:Question[]=[
 {id:1,category:'학사',author:'An',title:'Can I change my courses during the add/drop period?',translation:'수강 정정 기간에 과목을 바꿀 수 있나요?',body:'I registered for Marketing, but I want to take a different class. Can I change it?',bodyTranslation:'마케팅 수업을 신청했는데 다른 수업을 듣고 싶어요. 바꿀 수 있나요?',likes:5,createdAt:'2시간 전',answers:[{id:11,author:'김성신',text:'정정 기간에 학교 포털에서 기존 과목을 취소하고 새 과목을 신청하면 돼요.',translation:'You can cancel the old course and register for a new one on the school portal during the add/drop period.',likes:2},{id:12,author:'이수정',text:'수강신청 공지사항도 확인해 보세요.',translation:'Please check the course registration announcements too.',likes:1}]},
 {id:2,category:'생활',author:'Mai',title:'Where do I renew my alien registration card?',translation:'외국인등록증 갱신은 어디서 하나요?',body:'Where can I renew my registration card?',bodyTranslation:'외국인등록증은 어디에서 갱신할 수 있나요?',likes:3,createdAt:'5시간 전',answers:[{id:21,author:'박수룡',text:'출입국사무소에서 해요. 온라인 예약 먼저 해 보세요!',translation:'You can renew it at the immigration office. Book online first!',likes:1}]},
 {id:3,category:'생활',author:'Li',title:'How do I reserve a seat at the library?',translation:'도서관 좌석 예약 어떻게 해요?',body:'I want to reserve a library seat.',bodyTranslation:'도서관 좌석을 예약하고 싶어요.',likes:1,createdAt:'어제',answers:[]}
];
export const sampleCourses:Course[]=[{id:'0123-01',registrationCode:'BA012300',name:'경영학원론',credits:3,day:'월',period:'1-2교시',category:'전공'},{id:'0456-02',registrationCode:'BA045600',name:'마케팅원론',credits:3,day:'화',period:'3-4교시',category:'전공'},{id:'0789-03',registrationCode:'GE078900',name:'글쓰기와 소통',credits:2,day:'목',period:'5-6교시',category:'교양'},{id:'0471-01',registrationCode:'BA047100',name:'경영통계',credits:3,day:'수',period:'5-6교시',category:'전공'},{id:'0512-01',registrationCode:'BA051200',name:'소비자행동론',credits:3,day:'금',period:'1-2교시',category:'전공'}];
export const languageNames:Record<Language,string>={en:'English',zh:'中文',mn:'Монгол',ko:'한국어'};
export const supportedLanguages:readonly Language[]=Object.keys(languageNames) as Language[];
