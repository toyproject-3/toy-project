import {Fragment,useEffect,useRef,useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Link,NavLink,Navigate,Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {Bell,BookOpen,ChevronLeft,ChevronRight,GraduationCap,Home as HomeIcon,LibraryBig,MessageCircle,Search,UserRound,X} from 'lucide-react';
import {initialQuestions,languageNames,sampleCourses,supportedLanguages,type Course,type Language,type Question,type Role} from './data';
import {translateQuestionToKorean,type QuestionTranslationResult} from './questionTranslationService';
import i18n from './i18n';
import chatbotIcon from './assets/figma/chatbot.svg';
import chevronRightIcon from './assets/figma/chevron-right.svg';
import chevronSectionIcon from './assets/figma/chevron-section.svg';
import headerBellIcon from './assets/figma/header-bell.svg';
import logoWhite from './assets/figma/logo-white.png';
import mascotHappy from './assets/figma/mascot-happy.png';
import qa03MascotJump from './assets/figma/qa03-mascot-jump.png';
import on02BackIcon from './assets/figma/on02-back.svg';
import on02BookIcon from './assets/figma/on02-book.svg';
import on02CheckIcon from './assets/figma/on02-check.svg';
import on02GlobeIcon from './assets/figma/on02-globe.svg';
import on03BackIcon from './assets/figma/on03-back.svg';
import on03GoogleLogo from './assets/figma/on03-google-logo.png';
import on03MascotWalk from './assets/figma/on03-mascot-walk.png';
import qa02CommentIcon from './assets/figma/qa02-comment.svg';
import qa02ShareIcon from './assets/figma/qa02-share.svg';
import qa02ThumbIcon from './assets/figma/qa02-thumb.svg';
import qa03SparkIcon from './assets/figma/qa03-spark.svg';
import qa01BellIcon from './assets/figma/qa01-bell.svg';
import qa01CheckIcon from './assets/figma/qa01-check.svg';
import qa01CommentIcon from './assets/figma/qa01-comment.svg';
import qa01EditIcon from './assets/figma/qa01-edit.svg';
import qa01HeartIcon from './assets/figma/qa01-heart.svg';
import qa01MascotSad from './assets/figma/qa01-mascot-sad.png';
import qa01MascotStudy from './assets/figma/qa01-mascot-study.png';
import qa01SearchIcon from './assets/figma/qa01-search.svg';
import qa01SparkIcon from './assets/figma/qa01-spark.svg';
import qa01TabCampusIcon from './assets/figma/qa01-tab-campus.svg';
import qa01TabCourseIcon from './assets/figma/qa01-tab-course.svg';
import qa01TabHomeIcon from './assets/figma/qa01-tab-home.svg';
import qa01TabProfileIcon from './assets/figma/qa01-tab-profile.svg';
import qa01TabQnaIcon from './assets/figma/qa01-tab-qna.svg';
import tabCampusIcon from './assets/figma/tab-campus.svg';
import tabCourseIcon from './assets/figma/tab-course.svg';
import tabHomeIcon from './assets/figma/tab-home.svg';
import tabMyIcon from './assets/figma/tab-my.svg';
import tabQnaIcon from './assets/figma/tab-qna.svg';
import checkIcon from './assets/figma/check.svg';
import cr01StepSearchIcon from './assets/figma/cr01-step-search.svg';
import cr01StepCartIcon from './assets/figma/cr01-step-cart.svg';
import cr01StepClockIcon from './assets/figma/cr01-step-clock.svg';
import cr01TabHomeIcon from './assets/figma/cr01-tab-home.svg';
import cr01TabQnaIcon from './assets/figma/cr01-tab-qna.svg';
import cr01TabCourseIcon from './assets/figma/cr01-tab-course.svg';
import cr01TabCampusIcon from './assets/figma/cr01-tab-campus.svg';
import cr01TabMyIcon from './assets/figma/cr01-tab-my.svg';
import cr02SearchBackIcon from './assets/figma/cr02-search-back.svg';
import cr02SearchIcon from './assets/figma/cr02-search-icon.svg';
import cr02EmptyBackIcon from './assets/figma/cr02-empty-back.svg';
import cr02EmptySearchIcon from './assets/figma/cr02-empty-search.svg';
import crMainGearIcon from './assets/figma/cr-main-gear.svg';
import crMainBellIcon from './assets/figma/cr-main-bell.svg';
import crMainChevronRightIcon from './assets/figma/cr-main-chevron-right.svg';
import my01BellIcon from './assets/figma/my01-bell.svg';
import my01ChevronRightIcon from './assets/figma/my01-chevron-right.svg';
import my01GearIcon from './assets/figma/my01-gear.svg';
import my01GlobeIcon from './assets/figma/my01-globe.svg';
import my01ProfileTabIcon from './assets/figma/my01-tab-profile.svg';
import my01ShortcutChatIcon from './assets/figma/my01-shortcut-chat.svg';
import my03BackIcon from './assets/figma/my03-back.svg';
import my03ChevronRightIcon from './assets/figma/my03-chevron-right.svg';
import crMainLookupIcon from './assets/figma/cr-main-lookup.svg';
import crMainCartIcon from './assets/figma/cr-main-cart.svg';
import crMainRegisterIcon from './assets/figma/cr-main-register.svg';
import ForeignQnaDetail from './ForeignQnaDetail';
import StudentAnswerPage from './StudentAnswerPage';
import './home.css';
import './my01.css';
import './my02.css';
import './on01.css';
import './on02.css';
import './on03.css';
import './qa01.css';
import './qa02.css';
import './qa02-foreign.css';
import './qa03.css';
import './qa04.css';
import './cr01.css';
import './cr02.css';
import './cr04.css';
import './cr05.css';
import './cr05-registration.css';
import './my03.css';

type Session={language:Language;role:Role;name:string};
type QuestionDraft=Pick<Question,'category'|'title'|'body'>;
const languageSubtitles:Record<Language,string>={en:'영어',zh:'중국어',mn:'몽골어',ko:'Korean'};
const myLanguageOptions:readonly Language[]=['ko','en','zh','mn'];
const identity=(s:Session)=>s.role==='local'?'김성신':s.name;
const myProfileMock:Record<Role,{name:string;email:string}>={exchange:{name:'Nguyen An',email:'an.nguyen@gmail.com'},local:{name:'김성신',email:'sungshin.kim@gmail.com'}};
function App(){
 const [session,setSession]=useState<Session|null>(null);
 const [onboardingLang,setOnboardingLang]=useState<Language>(()=>supportedLanguages.find(language=>language===i18n.language)??'ko');
 const [onboardingRole,setOnboardingRole]=useState<Role>('exchange');
 const [questions,setQuestions]=useState<Question[]>(initialQuestions);
 const [newQuestionDraft,setNewQuestionDraft]=useState<QuestionDraft>({category:'학사',title:'',body:''});
 const [basket,setBasket]=useState<Course[]>([]);
 const [notifications,setNotifications]=useState<number[]>([1]);
 const navigate=useNavigate();
 const location=useLocation();
 const changeLanguage=(language:Language)=>{setOnboardingLang(language);setSession(current=>current?{...current,language}:current);void i18n.changeLanguage(language)};
 const homeActive=Boolean(session&&location.pathname==='/');
 const myActive=Boolean(session&&location.pathname==='/my');
 const myActivityActive=Boolean(session&&location.pathname==='/my/activity');
 const myLanguageActive=Boolean(session&&location.pathname==='/my/language');
 const on01Active=Boolean(!session&&location.pathname==='/welcome');
 const on02Active=Boolean(!session&&location.pathname==='/role');
 const on03Active=Boolean(!session&&location.pathname==='/login');
 const qa01Active=Boolean(session&&location.pathname==='/qna');
 const qa03Active=Boolean(session&&location.pathname==='/qna/new');
 const qa02StudentActive=Boolean(session?.role==='local'&&/^\/qna\/\d+$/.test(location.pathname));
 const qa02ExchangeActive=Boolean(session?.role==='exchange'&&/^\/qna\/\d+$/.test(location.pathname));
 const qa04StudentActive=Boolean(session?.role==='local'&&/^\/qna\/\d+\/answer$/.test(location.pathname));
 const role=session?.role??'exchange';
 const addQuestion=(q:QuestionDraft,translation:QuestionTranslationResult)=>{const id=Math.max(Date.now(),...questions.map(question=>question.id+1));setQuestions(prev=>[{...q,id,author:identity(session!),translation:translation.title,bodyTranslation:translation.body,likes:0,answers:[],createdAt:'방금 전'},...prev]);return id};
 const addAnswer=(qid:number,text:string)=>{setQuestions(prev=>prev.map(q=>q.id===qid?{...q,answers:[...q.answers,{id:Date.now(),author:identity(session!),text,translation:text,likes:0}]}:q));setNotifications(prev=>[qid,...prev.filter(x=>x!==qid)])};
 const adopt=(qid:number,aid:number)=>setQuestions(prev=>prev.map(q=>q.id!==qid||q.acceptedId!==undefined||!q.answers.some(answer=>answer.id===aid)?q:{...q,acceptedId:aid}));
 const like=(qid:number,aid?:number)=>setQuestions(prev=>prev.map(q=>q.id!==qid?q:aid?{...q,answers:q.answers.map(a=>a.id===aid?{...a,likes:a.likes+1}:a)}:{...q,likes:q.likes+1}));
 return <div className={`app-shell${homeActive?' home-shell':''}${myActive?' my-shell':''}${myActivityActive?' my02-shell':''}${myLanguageActive?' my03-shell':''}${on01Active?' on01-shell':''}${on02Active?' on02-shell':''}${on03Active?' on03-shell':''}${qa01Active?' qa01-shell':''}${qa03Active?' qa03-shell':''}${qa02StudentActive?' qa02-student-shell':''}${qa02ExchangeActive?' qa02-exchange-shell':''}${qa04StudentActive?' qa04-student-shell':''}`}>
  <Routes>
   <Route path="/welcome" element={<LanguageSelectionPage language={onboardingLang} onLanguageChange={changeLanguage} onNext={()=>navigate('/role')}/>}/>
   <Route path="/role" element={<RoleSelectionPage role={onboardingRole} onRoleChange={setOnboardingRole} onNext={()=>navigate('/login')}/>}/>
   <Route path="/login" element={<GoogleLoginPage onLogin={()=>{setSession({role:onboardingRole,language:onboardingLang,name:onboardingRole==='local'?'성신':'An'});navigate('/')}}/>}/>
   <Route path="*" element={session?<><Routes><Route path="/" element={<HomePage questions={questions}/>}/><Route path="/notifications" element={<Notifications ids={notifications} questions={questions}/>}/><Route path="/search" element={<SearchPage questions={questions} role={role}/>}/><Route path="/qna" element={<QnaPage questions={questions} role={role}/>}/><Route path="/qna/new" element={<NewQuestion draft={newQuestionDraft} onDraftChange={setNewQuestionDraft} language={session.language} userName={identity(session)} onCreate={(question,translation)=>{const id=addQuestion(question,translation);setNewQuestionDraft({category:'학사',title:'',body:''});return id}}/>}/><Route path="/qna/:id/answer" element={role==='local'?<StudentAnswerPage questions={questions} onAnswer={addAnswer} language={session.language}/>:<Navigate to="/qna" replace/>}/><Route path="/qna/:id" element={role==='local'?<StudentQnaDetail questions={questions}/>:<ForeignQnaDetail questions={questions} language={session.language} onAdopt={adopt} onLike={like} user={identity(session)}/>}/><Route path="/course/*" element={<CoursePractice basket={basket} setBasket={setBasket}/>}/><Route path="/library/*" element={<LibraryPage/>}/><Route path="/my/activity" element={<MyActivityPage session={session} questions={questions}/>}/><Route path="/my/language" element={<MyLanguageSettingsPage language={session.language} onLanguageChange={changeLanguage}/>}/><Route path="/my" element={<MyPage session={session} questions={questions}/>}/></Routes>{qa01Active?<Qa01BottomNav/>:!(qa03Active||qa02StudentActive||qa02ExchangeActive||qa04StudentActive||myActivityActive||myLanguageActive)&&<BottomNav home={homeActive} myPage={myActive}/>}</>:<WelcomeRedirect/>}/>
  </Routes>
 </div>;
}
function WelcomeRedirect(){const nav=useNavigate();useEffect(()=>{void nav('/welcome',{replace:true})},[nav]);return null}
function Header({title,back,action}:{title:string;back?:string;action?:React.ReactNode}){return <header className="header">{back?<Link to={back} className="header-back"><ChevronLeft size={21}/></Link>:<span className="brandmark">✦</span>}<strong>{title}</strong><span className="header-action">{action}</span></header>}
function LanguageSelectionPage({language,onLanguageChange,onNext}:{language:Language;onLanguageChange:(language:Language)=>void;onNext:()=>void}){const {t}=useTranslation();return <main className="on01-page"><div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div><div className="on01-progress"><span>1/3</span></div><section className="on01-title-group"><h1>{t('onboarding.language.titleFirst')}<br/>{t('onboarding.language.titleSecond')}</h1><p>{t('onboarding.language.descriptionFirst')}<br/>{t('onboarding.language.descriptionSecond')}</p></section><div className="on01-language-list" role="radiogroup" aria-label={t('onboarding.language.accessibilityLabel')}>{supportedLanguages.map(option=>{const selected=language===option;return <button type="button" role="radio" aria-checked={selected} className={`on01-language-card${selected?' selected':''}`} key={option} onClick={()=>onLanguageChange(option)}><span className="on01-language-copy"><strong>{languageNames[option]}</strong><span>{languageSubtitles[option]}</span></span><span className={`on01-check${selected?' selected':''}`}><img src={checkIcon} alt=""/></span></button>})}</div><button type="button" className="on01-next" onClick={onNext}>{t('common.next')}</button><div className="on01-home-indicator" aria-hidden="true"/></main>}
function RoleSelectionPage({role,onRoleChange,onNext}:{role:Role;onRoleChange:(role:Role)=>void;onNext:()=>void}){const {t}=useTranslation();const options=[{id:'exchange',title:t('onboarding.role.exchange.title'),description:[t('onboarding.role.exchange.descriptionFirst'),t('onboarding.role.exchange.descriptionSecond')],icon:on02GlobeIcon},{id:'local',title:t('onboarding.role.local.title'),description:[t('onboarding.role.local.descriptionFirst'),t('onboarding.role.local.descriptionSecond')],icon:on02BookIcon}] as const;return <main className="on02-page"><div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div><div className="on02-content"><header className="on02-topbar"><Link to="/welcome" className="on02-back" aria-label="이전 단계"><img src={on02BackIcon} alt=""/></Link><span className="on02-progress">2/3</span></header><section className="on02-title-group"><h1>{t('onboarding.role.title')}</h1><p>{t('onboarding.role.description')}</p></section><div className="on02-role-list" role="radiogroup" aria-label="신분 선택">{options.map(option=>{const selected=role===option.id;return <button key={option.id} type="button" role="radio" aria-checked={selected} className={`on02-role-card${selected?' selected':''}`} onClick={()=>onRoleChange(option.id)}><span className="on02-role-icon"><img src={option.icon} alt=""/></span><strong>{option.title}</strong><span className="on02-role-description"><span>{option.description[0]}</span><span>{option.description[1]}</span></span><span className={`on02-role-check${selected?' selected':''}`}><img src={on02CheckIcon} alt=""/></span></button>})}</div></div><button type="button" className="on02-next" onClick={onNext}>{t('common.next')}</button><div className="on02-home-indicator" aria-hidden="true"/></main>}
function GoogleLoginPage({onLogin}:{onLogin:()=>void}) {
 const {t}=useTranslation();
 return <main className="on02-page on03-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="on02-content">
   <header className="on02-topbar"><Link to="/role" className="on02-back" aria-label="이전 단계"><img src={on03BackIcon} alt=""/></Link><span className="on02-progress">3/3</span></header>
   <div className="on03-header-spacer" aria-hidden="true"/>
   <section className="on03-welcome">
    <img className="on03-mascot" src={on03MascotWalk} alt="수룡이"/>
    <div className="on03-progress-dots" aria-hidden="true"><span/><span/><span className="active"/></div>
    <h1 className="on03-title"><span>{t('onboarding.login.greeting')}</span><span>{t('onboarding.login.title')}</span></h1>
    <div className="on03-description-spacer" aria-hidden="true"/>
    <p className="on03-description"><span>{t('onboarding.login.descriptionFirst')}</span><span>{t('onboarding.login.descriptionSecond')}</span></p>
   </section>
  </div>
  <div className="on03-login-actions">
   <button type="button" className="on03-google-button" onClick={onLogin}><img src={on03GoogleLogo} alt=""/><span>{t('onboarding.login.button')}</span></button>
   <p className="on03-login-note">{t('onboarding.login.demoNote')}</p>
  </div>
  <div className="on02-home-indicator" aria-hidden="true"/>
 </main>;
}
function BottomNav({home=false,myPage=false,coursePracticeIntro=false,inCoursePractice=false}:{home?:boolean;myPage?:boolean;coursePracticeIntro?:boolean;inCoursePractice?:boolean}){
 const {t}=useTranslation();
 const location=useLocation();
 if(location.pathname.startsWith('/course')&&!inCoursePractice)return null;
 const localized=home||myPage||coursePracticeIntro;
 const tabs=[{to:'/',label:localized?t('home.tabs.home'):'홈',Icon:HomeIcon,asset:tabHomeIcon,cr01Asset:cr01TabHomeIcon,myPageAsset:cr01TabHomeIcon},{to:'/qna',label:localized?t('home.qnaLabel'):'QnA',Icon:MessageCircle,asset:tabQnaIcon,cr01Asset:cr01TabQnaIcon,myPageAsset:tabQnaIcon},{to:'/course',label:localized?t('home.tabs.course'):'수강신청',Icon:GraduationCap,asset:tabCourseIcon,cr01Asset:cr01TabCourseIcon,myPageAsset:tabCourseIcon},{to:'/library',label:localized?t('home.tabs.campus'):'캠퍼스',Icon:LibraryBig,asset:tabCampusIcon,cr01Asset:cr01TabCampusIcon,myPageAsset:tabCampusIcon},{to:'/my',label:localized?t('home.tabs.my'):'마이',Icon:UserRound,asset:tabMyIcon,cr01Asset:cr01TabMyIcon,myPageAsset:my01ProfileTabIcon}];
 return <nav className={`bottom-nav${home||myPage?' home-bottom-nav':''}${coursePracticeIntro?' cr01-bottom-nav':''}`} aria-label={coursePracticeIntro?t('coursePractice.navigationLabel'):undefined}>{tabs.map(({to,label,Icon,asset,cr01Asset,myPageAsset})=><NavLink end={to==='/'} key={to} to={to} className={({isActive})=>isActive?'active':''}>{home||myPage||coursePracticeIntro?<img className={coursePracticeIntro?'cr01-tab-icon':'home-tab-icon'} src={coursePracticeIntro?cr01Asset:myPage?myPageAsset:asset} alt=""/>:<Icon size={21}/>}<span>{label}</span></NavLink>)}</nav>;
}
function Qa01BottomNav(){const {t}=useTranslation();const tabs=[{to:'/',label:t('home.tabs.home'),icon:qa01TabHomeIcon},{to:'/qna',label:t('home.qnaLabel'),icon:qa01TabQnaIcon},{to:'/course',label:t('home.tabs.course'),icon:qa01TabCourseIcon},{to:'/library',label:t('home.tabs.campus'),icon:qa01TabCampusIcon},{to:'/my',label:t('home.tabs.my'),icon:qa01TabProfileIcon}] as const;return <><nav className="qa01-bottom-nav" aria-label={t('qa01.bottomNavLabel')}>{tabs.map(tab=><NavLink end={tab.to==='/'} key={tab.to} to={tab.to} className={({isActive})=>isActive?'active':''}><img src={tab.icon} alt=""/><span>{tab.label}</span></NavLink>)}</nav><div className="qa01-home-indicator" aria-hidden="true"/></>}
function Category({category}:{category:string}){return <span className="tag">{category}</span>}
function QuestionCard({q,role}:{q:Question;role:Role}){return <Link to={'/qna/'+q.id} className="question-card"><div className="tag-line"><Category category={q.category}/><span className="mint">AI 번역</span></div><strong>Q. {role==='local'?q.translation:q.title}</strong><p className="muted clamp">{q.answers[0]?(role==='local'?q.answers[0].text:q.answers[0].translation):'아직 답변이 없어요. 첫 답변을 기다리는 중이에요!'}</p><div className="meta"><span>{q.author} · {q.createdAt}</span><span>♧ {q.answers.length}　♡ {q.likes}</span></div></Link>}
function HomePage({questions}:{questions:Question[]}){
 const {t}=useTranslation();
 const [category,setCategory]=useState('전체');
 const categories=[{value:'전체',key:'home.categories.all'},{value:'학사',key:'home.categories.academic'},{value:'생활',key:'home.categories.life'},{value:'수강신청',key:'home.courseRegistration'}];
 const waiting=[...questions].sort((a,b)=>a.answers.length-b.answers.length).slice(0,3);
 const popular=[...questions].filter(q=>category==='전체'||q.category===category).sort((a,b)=>b.likes-a.likes).slice(0,3);
 return <main className="home-page">
  <header className="home-header">
   <div className="home-status-bar" aria-hidden="true"><strong>9:41</strong><span className="home-status-icons"><span className="home-signal"><i/><i/><i/><i/></span><span className="home-battery"><i/></span></span></div>
   <div className="home-header-row"><Link to="/" className="home-brand"><img src={logoWhite} alt=""/><strong>{t('home.brand')}</strong><span className="home-brand-divider"/><span>{t('home.qnaLabel')}</span></Link><div className="home-header-actions"><Link to="/notifications" aria-label={t('home.notifications')}><img src={headerBellIcon} alt=""/></Link></div></div>
  </header>
  <div className="home-main">
   <Link to="/course" className="home-banner">
    <div className="home-banner-copy"><span className="home-dday">{t('home.courseRegistration')} D-12</span><strong>{t('home.banner.titleFirst')}<br/>{t('home.banner.titleSecond')}</strong><span className="home-banner-description">{t('home.banner.description')}</span><span className="home-banner-link">{t('home.banner.action')}<img src={chevronRightIcon} alt=""/></span></div>
    <img className="home-mascot" src={mascotHappy} alt="수룡이"/>
   </Link>
   <section className="home-section">
    <Link to="/qna" className="home-section-title"><h2>{t('home.waitingTitle')}</h2><img src={chevronSectionIcon} alt=""/></Link>
    <div className="home-waiting-panel"><span className="home-panel-label">{t('home.recentQuestions')}</span>{waiting.length?waiting.map(q=><HomeQuestionCard key={q.id} q={q}/>):<p className="home-empty">{t('home.noQuestions')}</p>}</div>
   </section>
   <section className="home-section home-popular">
    <div className="home-popular-heading"><h2>{t('home.popularTitle')}</h2><p>{t('home.popularDescription')}</p></div>
    <div className="home-category-tabs" role="tablist" aria-label={t('home.categoryFilterLabel')}>{categories.map(item=><button type="button" role="tab" aria-selected={category===item.value} className={category===item.value?'selected':''} key={item.value} onClick={()=>setCategory(item.value)}>{t(item.key)}</button>)}</div>
    <div className="home-popular-list">{popular.map(q=><HomeQuestionCard key={q.id} q={q}/>)}</div>
   </section>
  </div>
  <Link to="/qna" className="home-ai-button"><img src={chatbotIcon} alt=""/>{t('home.aiAsk')}</Link>
 </main>;
}
function HomeQuestionCard({q}:{q:Question}){
 const {t}=useTranslation();
 const categoryKeys:Record<string,string>={'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'};
 const category=categoryKeys[q.category]?t(categoryKeys[q.category]):q.category;
 return <Link to={`/qna/${q.id}`} className="home-question-card"><strong>{q.translation||q.title}</strong><span>{category} · {q.createdAt} · {t('home.repliesCount',{count:q.answers.length})}</span></Link>;
}
function SearchPage({questions,role}:{questions:Question[];role:Role}){const {t}=useTranslation();const [term,setTerm]=useState('');const results=questions.filter(q=>(q.title+q.translation+q.body+q.bodyTranslation).toLowerCase().includes(term.toLowerCase()));return <><Header title="질문 검색" back="/"/><div className="content"><div className="search-input"><Search size={18}/><input value={term} autoFocus onChange={e=>setTerm(e.target.value)} placeholder="Q&A 질문을 검색하세요"/></div><p className="muted">{term?t('qa01.search.resultCount',{count:results.length}):'찾고 싶은 질문을 입력해 보세요.'}</p>{term&&results.map(q=><QuestionCard key={q.id} q={q} role={role}/>)}{term&&results.length===0&&<Empty text={t('qa01.search.noResults')} description={t('qa01.search.noResultsDescription')}/>}</div></>}
function QnaPage({questions,role}:{questions:Question[];role:Role}){return role==='exchange'?<ForeignQnaPage questions={questions}/>:<StudentQnaPage questions={questions}/>}
function StudentQnaPage({questions}:{questions:Question[]}) {
 const {t}=useTranslation();
 const [category,setCategory]=useState('전체');
 const [answeredOnly,setAnsweredOnly]=useState(false);
 const filtered=questions.filter(q=>(category==='전체'||q.category===category)&&(!answeredOnly||q.answers.length>0));
 return <main className="qa01-page">
  <Qa01Header titleFirst={t('qa01.student.titleFirst')} titleSecond={t('qa01.student.titleSecond')} description={t('qa01.student.description')} searchPlaceholder={t('qa01.student.searchPlaceholder',{name:'성신'})}/>
  <section className="qa01-list">
   <Qa01FilterControls category={category} onCategoryChange={setCategory} questionCount={filtered.length} answeredOnly={answeredOnly} onAnsweredOnlyChange={setAnsweredOnly}/>
   {filtered.length>0?<div className="qa01-cards">{filtered.map(question=><Qa01QuestionCard key={question.id} question={question} role="local"/>)}</div>:<p className="qa01-empty">{category==='전체'&&answeredOnly?t('qa01.empty.completed'):t('qa01.empty.category')}</p>}
  </section>
 </main>;
}
function Qa01Header({titleFirst,titleSecond,description,searchPlaceholder}:{titleFirst:string;titleSecond:string;description:string;searchPlaceholder:string}) {
 const {t}=useTranslation();
 return <>
  <header className="qa01-header">
   <div className="home-status-bar" aria-hidden="true"><strong>9:41</strong><span className="home-status-icons"><span className="home-signal"><i/><i/><i/><i/></span><span className="home-battery"><i/></span></span></div>
   <div className="qa01-heading-row"><strong>{t('qa01.brand')}</strong><Link to="/notifications" aria-label={t('home.notifications')}><img src={qa01BellIcon} alt=""/></Link></div>
   <div className="qa01-intro"><div className="qa01-intro-copy"><h1>{titleFirst}<br/>{titleSecond}</h1><p>{description}</p></div><div className="qa01-mascot-circle"><img src={qa01MascotStudy} alt="수룡이"/></div></div>
  </header>
  <div className="qa01-search-row"><Link to="/search" className="qa01-search"><span>{searchPlaceholder}</span><img src={qa01SearchIcon} alt=""/></Link></div>
 </>;
}
function Qa01FilterControls({category,onCategoryChange,questionCount,answeredOnly,onAnsweredOnlyChange}:{category:string;onCategoryChange:(value:string)=>void;questionCount:number;answeredOnly:boolean;onAnsweredOnlyChange:(value:boolean)=>void}) {
 const {t}=useTranslation();
 const categories=[{value:'전체',key:'qa01.categories.all'},{value:'학사',key:'qa01.categories.academic'},{value:'생활',key:'qa01.categories.life'},{value:'수강신청',key:'qa01.categories.courseRegistration'}];
 return <>
  <div className="qa01-categories" role="tablist" aria-label={t('qa01.filter.accessibilityLabel')}>{categories.map(item=><button key={item.value} type="button" role="tab" aria-selected={category===item.value} className={`qa01-category${category===item.value?' selected':''}`} onClick={()=>onCategoryChange(item.value)}>{t(item.key)}</button>)}</div>
  <div className="qa01-filter-row"><span className="qa01-count">{t('qa01.filter.questionCount',{count:questionCount})}</span><button type="button" className="qa01-completed-filter" aria-pressed={answeredOnly} onClick={()=>onAnsweredOnlyChange(!answeredOnly)}><span className={`qa01-checkbox${answeredOnly?' selected':''}`}><img src={qa01CheckIcon} alt=""/></span><span>{t('qa01.filter.answeredOnly')}</span></button></div>
 </>;
}
function ForeignQnaPage({questions}:{questions:Question[]}) {
 const {t}=useTranslation();
 const [category,setCategory]=useState('전체');
 const [answeredOnly,setAnsweredOnly]=useState(false);
 const [emptyTestMode,setEmptyTestMode]=useState(false);
 const displayQuestions=import.meta.env.DEV&&emptyTestMode?[]:questions;
 const filtered=displayQuestions.filter(q=>(category==='전체'||q.category===category)&&(!answeredOnly||q.answers.length>0));
 const isEmptyScreen=displayQuestions.length===0;
 return <main className="qa01-page">
   <Qa01Header titleFirst={t('qa01.foreign.titleFirst')} titleSecond={t('qa01.foreign.titleSecond')} description={t('qa01.foreign.description')} searchPlaceholder={t('qa01.foreign.searchPlaceholder',{name:'An'})}/>
  <section className="qa01-list">
   <Qa01FilterControls category={category} onCategoryChange={setCategory} questionCount={filtered.length} answeredOnly={answeredOnly} onAnsweredOnlyChange={setAnsweredOnly}/>
   {filtered.length>0?<div className="qa01-cards">{filtered.map(question=><Qa01QuestionCard key={question.id} question={question} role="exchange"/>)}</div>:isEmptyScreen?<div className="qa01-empty-state"><img className="qa01-empty-mascot" src={qa01MascotSad} alt=""/><div className="qa01-empty-spacer" aria-hidden="true"/><h2>{t('qa01.empty.title')}</h2><p>{t('qa01.empty.description')}</p><Qa01AskButton/></div>:<p className="qa01-empty">{category==='전체'&&answeredOnly?t('qa01.empty.completed'):t('qa01.empty.category')}</p>}
  </section>
  {!isEmptyScreen&&<Qa01AskButton/>}
   {import.meta.env.DEV&&<button type="button" className={`qa01-dev-toggle${emptyTestMode?' active':''}`} aria-pressed={emptyTestMode} onClick={()=>setEmptyTestMode(value=>!value)}>{t('qa01.dev.emptyTest',{state:t(emptyTestMode?'qa01.dev.on':'qa01.dev.off')})}</button>}
 </main>;
}
function Qa01AskButton(){const {t}=useTranslation();return <Link to="/qna/new" className="qa01-ask-button"><img src={qa01EditIcon} alt=""/><span>{t('qa01.empty.askButton')}</span></Link>}
function Qa01QuestionCard({question,role}:{question:Question;role:Role}) {
 const {t}=useTranslation();
 const answer=question.answers[0];
 const categoryKeys:Record<string,string>={'학사':'home.categories.academic','생활':'home.categories.life','수강신청':'home.courseRegistration'};
 const category=categoryKeys[question.category]?t(categoryKeys[question.category]):question.category;
 const timeParts=question.createdAt.match(/^(\d+)(분|시간|일) 전$/);
 const createdAt=timeParts?t(`qa01.time.${timeParts[2]==='분'?'minutesAgo':timeParts[2]==='시간'?'hoursAgo':'daysAgo'}`,{count:Number(timeParts[1])}):question.createdAt==='어제'?t('qa01.time.yesterday'):question.createdAt==='방금 전'?t('qa01.time.justNow'):question.createdAt;
 return <Link to={`/qna/${question.id}`} className={`qa01-card${role==='local'?' qa01-card-student':''}`}>
   <div className="qa01-card-tags"><span className="qa01-tag">{category}</span><span className="qa01-translation-tag"><img src={qa01SparkIcon} alt=""/><span>{t('qa01.card.aiTranslation')}</span></span></div>
  <h2 className="qa01-question-title"><span>Q.</span> {role==='local'?question.translation:question.title}</h2>
   <div className={`qa01-answer-preview${answer?'':' unanswered'}`}>{answer?<><span className="qa01-answer-avatar">{answer.author.slice(0,1)}</span><p>{role==='local'?answer.text:answer.translation}</p></>:<p>{t('qa01.card.noAnswer')}</p>}</div>
   <div className="qa01-card-info"><span className="qa01-author-time">{question.author} · {createdAt}</span><span className="qa01-stat" role="img" aria-label={t('qa01.card.answers',{count:question.answers.length})}><img src={qa01CommentIcon} alt=""/><span>{question.answers.length}</span></span><span className="qa01-stat-gap"/><span className="qa01-stat" role="img" aria-label={t('qa01.card.likes',{count:question.likes})}><img src={qa01HeartIcon} alt=""/><span>{question.likes}</span></span></div>
 </Link>;
}
function Qa03StatusBar(){return <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>}
function Qa03HomeIndicator(){return <div className="qa03-home-indicator" aria-hidden="true"/>}
function NewQuestion({draft,onDraftChange,language,userName,onCreate}:{draft:QuestionDraft;onDraftChange:(draft:QuestionDraft)=>void;language:Language;userName:string;onCreate:(draft:QuestionDraft,translation:QuestionTranslationResult)=>number}){
 const {t}=useTranslation();
 const nav=useNavigate();
 const [stage,setStage]=useState<'form'|'loading'|'preview'|'complete'>('form');
 const [translation,setTranslation]=useState<QuestionTranslationResult|null>(null);
 const [createdQuestionId,setCreatedQuestionId]=useState<number|null>(null);
 const requestVersion=useRef(0);
 const canPreview=Boolean(draft.title.trim())&&draft.body.trim().length>=30;

 useEffect(()=>()=>{requestVersion.current+=1},[]);
 useEffect(()=>{
  requestVersion.current+=1;
  setTranslation(null);
  setCreatedQuestionId(null);
  setStage('form');
 },[language]);

 const startTranslation=async()=>{
  if(!canPreview)return;
  const requestId=++requestVersion.current;
  setTranslation(null);
  setStage('loading');
  const result=await translateQuestionToKorean(draft.title,draft.body,language);
  if(requestId!==requestVersion.current)return;
  setTranslation(result);
  setStage('preview');
 };
 const cancelTranslation=()=>{
  requestVersion.current+=1;
  setStage('form');
 };
 const registerQuestion=()=>{
  if(!translation)return;
  const questionId=onCreate(draft,translation);
  setCreatedQuestionId(questionId);
  setStage('complete');
 };

 if(stage==='loading')return <main className="qa03-page qa03-loading-page">
  <Qa03StatusBar/>
  <div className="qa03-loading-content">
   <div className="qa03-loading-title">
    <h1>{t('qa03.loading.titleFirst',{name:userName})}<br/>{t('qa03.loading.titleSecond')}</h1>
    <span className="qa03-translation-chip"><img src={qa03SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>
    <div className="qa03-loading-mascot-space" aria-hidden="true"/>
    <img className="qa03-loading-mascot" src={qa01MascotStudy} alt=""/>
    <div className="qa03-loading-dots" aria-label={t('qa03.loading.progress')}>
     <span className="active"/><span/><span/>
    </div>
   </div>
  </div>
  <button type="button" className="qa03-loading-cancel" onClick={cancelTranslation}>{t('qa03.loading.cancel')}</button>
  <Qa03HomeIndicator/>
 </main>;

 if(stage==='preview'&&translation)return <main className="qa03-page qa03-preview-page">
  <Qa03StatusBar/>
  <div className="qa03-content">
   <header className="qa03-topbar">
    <button type="button" className="qa03-back qa03-flow-back" aria-label={t('qa03.preview.backToForm')} onClick={()=>setStage('form')}><img src={on02BackIcon} alt=""/></button>
    <strong>{t('qa03.preview.title')}</strong>
    <span className="qa03-topbar-space" aria-hidden="true"/>
   </header>
   <div className="qa03-preview-heading">
    <h1>{t('qa03.preview.confirmTitle')}</h1>
    <p>{t('qa03.preview.description')}</p>
   </div>
   <div className="qa03-preview-cards">
    <article className="qa03-preview-card qa03-preview-source">
     <span className="qa03-preview-label">{t('qa03.preview.sourceLanguage',{language:languageNames[language]})}</span>
     <strong>{draft.title}</strong>
     <p>{draft.body}</p>
    </article>
    <article className="qa03-preview-card qa03-preview-result">
     <div className="qa03-preview-card-heading">
      <span className="qa03-preview-label">{t('qa03.preview.koreanTranslation')}</span>
      {translation.status==='translated'&&<span className="qa03-translation-chip"><img src={qa03SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>}
     </div>
     <strong><span>Q.</span> {translation.title}</strong>
     <p>{translation.body}</p>
     {translation.status==='unsupported'&&<p className="qa03-preview-status unsupported">{t('qa03.preview.unsupported')}</p>}
     {translation.status==='same-language'&&<p className="qa03-preview-status">{t('qa03.preview.sameLanguage')}</p>}
    </article>
   </div>
  </div>
  <div className="qa03-flow-actions">
   <button type="button" className="qa03-flow-button secondary" onClick={()=>setStage('form')}>{t('qa03.preview.edit')}</button>
   <button type="button" className="qa03-flow-button primary" onClick={registerQuestion}>{t('qa03.preview.submit')}</button>
  </div>
  <Qa03HomeIndicator/>
 </main>;

 if(stage==='complete'&&createdQuestionId!==null)return <main className="qa03-page qa03-complete-page">
  <Qa03StatusBar/>
  <div className="qa03-complete-content">
   <div className="qa03-complete-illustration-space" aria-hidden="true"/>
   <img className="qa03-complete-mascot" src={qa03MascotJump} alt=""/>
   <div className="qa03-complete-copy">
    <h1>{t('qa03.complete.title')}</h1>
    <p>{t('qa03.complete.description')}</p>
   </div>
  </div>
  <div className="qa03-flow-actions">
   <button type="button" className="qa03-flow-button secondary" onClick={()=>nav('/qna')}>{t('qa03.complete.list')}</button>
   <button type="button" className="qa03-flow-button primary" onClick={()=>nav(`/qna/${createdQuestionId}`)}>{t('qa03.complete.detail')}</button>
  </div>
  <Qa03HomeIndicator/>
 </main>;

 return <main className="qa03-page">
  <Qa03StatusBar/>
  <div className="qa03-content">
   <header className="qa03-topbar">
    <Link to="/qna" className="qa03-back" aria-label={t('qa03.backToQuestions')}><img src={on02BackIcon} alt=""/></Link>
    <strong>{t('qa03.title')}</strong>
    <span className="qa03-topbar-space" aria-hidden="true"/>
   </header>
   <div className="qa03-header-space" aria-hidden="true"/>
   <div className="qa03-form">
    <section className="qa03-category-group">
     <h2>{t('qa03.category')}</h2>
     <div className="qa03-category-list" role="radiogroup" aria-label={t('qa01.filter.accessibilityLabel')}>
      {[{value:'학사',key:'qa01.categories.academic'},{value:'생활',key:'qa01.categories.life'},{value:'수강신청',key:'qa01.categories.courseRegistration'}].map(category=><button key={category.value} type="button" role="radio" aria-checked={draft.category===category.value} className={`qa03-category-chip${draft.category===category.value?' selected':''}`} onClick={()=>onDraftChange({...draft,category:category.value})}>{t(category.key)}</button>)}
     </div>
    </section>
    <section className="qa03-field-group">
     <label htmlFor="qa03-title">{t('qa03.titleLabel')}</label>
     <input id="qa03-title" className="qa03-title-input" type="text" value={draft.title} maxLength={80} placeholder={t('qa03.titlePlaceholder')} onChange={event=>onDraftChange({...draft,title:event.target.value})}/>
     <div className="qa03-title-rule" aria-hidden="true"/>
     <p className="qa03-character-count">{t('qa03.titleCount',{count:draft.title.length,max:80})}</p>
    </section>
    <section className="qa03-field-group qa03-body-group">
     <label htmlFor="qa03-body">{t('qa03.bodyLabel')}</label>
     <textarea id="qa03-body" className="qa03-body-input" value={draft.body} rows={2} placeholder={t('qa03.bodyPlaceholder',{min:30})} onChange={event=>onDraftChange({...draft,body:event.target.value})}/>
     <div className="qa03-body-rule" aria-hidden="true"/>
     <p className="qa03-character-count">{t('qa03.bodyCount',{count:draft.body.length,min:30})}</p>
    </section>
    <div className="qa03-language-notice"><img src={qa03SparkIcon} alt=""/><p>{t('qa03.languageNotice')}</p></div>
   </div>
  </div>
  <button type="button" className="qa03-preview-button" disabled={!canPreview} onClick={startTranslation}>{t('qa03.previewButton')}</button>
  <Qa03HomeIndicator/>
 </main>;
}
function StudentQnaDetail({questions}:{questions:Question[]}){
 const {t}=useTranslation();
 const {id}=useParams();
 const question=questions.find(item=>item.id===Number(id));

 if(!question)return <main className="qa02-student-page"><div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div><div className="qa02-student-scroll"><header className="qa02-topbar"><Link to="/qna" className="qa02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link><strong>{t('qa02.detailTitle')}</strong><span className="qa02-share-space"/></header><p className="qa02-not-found">{t('qa02.questionNotFound')}</p></div><div className="qa02-home-indicator" aria-hidden="true"/></main>;

 const comments=question.id===1?[{author:'박',name:'재학생 박OO',text:'저도 궁금했어요!'}]:[];
 const answers=[...question.answers].sort((a,b)=>Number(b.id===question.acceptedId)-Number(a.id===question.acceptedId));
 const answerTimes=[{key:'qa01.time.hoursAgo',count:1},{key:'qa01.time.minutesAgo',count:30}];
 const categoryKeys:Record<string,string>={'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'};
 const category=categoryKeys[question.category]?t(categoryKeys[question.category]):question.category;
 const timeParts=question.createdAt.match(/^(\d+)(분|시간|일) 전$/);
 const createdAt=timeParts?t(`qa01.time.${timeParts[2]==='분'?'minutesAgo':timeParts[2]==='시간'?'hoursAgo':'daysAgo'}`,{count:Number(timeParts[1])}):question.createdAt==='어제'?t('qa01.time.yesterday'):question.createdAt==='방금 전'?t('qa01.time.justNow'):question.createdAt;

 return <main className="qa02-student-page">
  <div className="on01-status" aria-hidden="true"><strong>9:41</strong><span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span></div>
  <div className="qa02-student-scroll">
   <header className="qa02-topbar">
    <Link to="/qna" className="qa02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link>
    <strong>{category}</strong>
    <span className="qa02-share" aria-label={t('qa02.share')}><img src={qa02ShareIcon} alt=""/></span>
   </header>
   <section className="qa02-question">
    <div className="qa02-question-tags">
     <span className="qa02-translation-tag"><img src={qa01SparkIcon} alt=""/>{t('qa01.card.aiTranslation')}</span>
     <div className="qa02-translation-toggle" role="group" aria-label={t('qa02.translationToggleLabel')}>
      <span>{t('qa02.original')}</span><span className="selected">{t('qa02.translation')}</span>
     </div>
    </div>
    <h1><span>Q.</span> {question.translation}</h1>
    <p className="qa02-question-body">{question.bodyTranslation}</p>
    <div className="qa02-reactions">
     <span className="qa02-question-meta">{question.author} · {createdAt}</span>
     <span className="qa02-reaction"><img src={qa02ThumbIcon} alt=""/>{t('qa01.card.likes',{count:question.likes})}</span>
     <span className="qa02-reaction-gap"/>
     <span className="qa02-reaction"><img src={qa02CommentIcon} alt=""/>{t('qa02.commentCount',{count:comments.length})}</span>
    </div>
    {comments.map(comment=><div className="qa02-comment-card" key={comment.name}>
     <span className="qa02-comment-avatar">{comment.author}</span>
     <div className="qa02-comment-copy"><strong>{comment.name}</strong><p>{comment.text}</p></div>
    </div>)}
   </section>
   <div className="qa02-section-divider"/>
   <section className="qa02-answers">
    <h2>{t('qa02.answerLabel')} <span>{answers.length}</span></h2>
    {answers.map((answer,index)=><article className="qa02-answer-card" key={answer.id}>
     <div className="qa02-answer-author">
      <span className="qa02-answer-avatar">{answer.author.slice(0,1)}</span>
      <div><strong>{t('qa02.studentAuthor',{name:`${answer.author.slice(0,1)}OO`})}</strong><span>{answerTimes[index]?t(answerTimes[index].key,{count:answerTimes[index].count}):t('qa01.time.justNow')}</span></div>
     </div>
     <p className="qa02-answer-text">{answer.text}</p>
     <div className="qa02-answer-reaction" aria-label={t('qa01.card.likes',{count:answer.likes})}><img src={qa01HeartIcon} alt=""/><span>{answer.likes}</span></div>
    </article>)}
   </section>
  </div>
  <div className="qa02-answer-dock">
   <Link to={`/qna/${question.id}/answer`} className="qa02-answer-placeholder">{t('qa02.answerInput')}</Link>
  </div>
  <div className="qa02-home-indicator" aria-hidden="true"/>
 </main>;
}
function Notifications({ids,questions}:{ids:number[];questions:Question[]}){return <><Header title="알림" back="/"/><div className="content">{ids.length?ids.map((id,i)=>{const q=questions.find(q=>q.id===id);return q?<Link className="panel notification-card" to={'/qna/'+q.id} key={i}><Bell size={18}/><span><strong>내 질문에 답변이 달렸어요</strong><small>{q.title}</small></span><ChevronRight size={17}/></Link>:null}):<Empty text="아직 받은 알림이 없어요"/>}<p className="notice">현재 알림은 예시 데이터입니다. 실제 알림은 BE 연동 후 적용합니다.</p></div></>}
type CourseApplicationOutcome={status:'success'|'failure';reason?:'capacity'|'timeout';elapsedSeconds:number};
function getCourseApplicationOutcome(courseId:string,mode:'normal'|'hard'):CourseApplicationOutcome['status']{
 let hash=0;
 for(const character of courseId)hash=(hash*31+character.charCodeAt(0))>>>0;
 return hash%100<(mode==='hard'?35:10)?'failure':'success';
}
function formatPracticeTime(seconds:number){
 return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;
}
function CoursePractice({basket,setBasket}:{basket:Course[];setBasket:React.Dispatch<React.SetStateAction<Course[]>>}){
 const navigate=useNavigate();
 const [step,setStep]=useState(0);
 const [search,setSearch]=useState('');
 const [menuMessage,setMenuMessage]=useState<'notice'|'lookup'|null>(null);
 const [mode,setMode]=useState<'normal'|'hard'>('hard');
 const [practiceMethod,setPracticeMethod]=useState<'basket'|'courses'>('basket');
 const [time,setTime]=useState(60);
 const [queue,setQueue]=useState(0);
 const [applicationResults,setApplicationResults]=useState<Record<string,CourseApplicationOutcome>>({});
 const [resultElapsed,setResultElapsed]=useState(0);
 const [registeredCourses,setRegisteredCourses]=useState<Course[]>([]);
 const [activeLiveTab,setActiveLiveTab]=useState<'basket'|'courses'|'history'>('basket');
 const [alert,setAlert]=useState<{course:Course;status:CourseApplicationOutcome['status']}|null>(null);
 const [manual,setManual]=useState('BA045600');
 const [result,setResult]=useState(false);
 const resultShownRef=useRef(false);
 const finishPractice=(recordUnfinished=false)=>{
  if(resultShownRef.current)return;
  resultShownRef.current=true;
  if(recordUnfinished){
   const normalizedManual=normalizeCourseCode(manual.trim());
   const manualCourse=practiceMethod==='courses'?sampleCourses.find(course=>[course.registrationCode,course.id].some(code=>code!==undefined&&normalizeCourseCode(code)===normalizedManual)):undefined;
   const unfinishedCourses=practiceMethod==='basket'?basket:manualCourse?[manualCourse]:[];
   const finalResults={...applicationResults};
   unfinishedCourses.forEach(course=>{
    finalResults[course.id]??={status:'failure',reason:'timeout',elapsedSeconds:60-time};
   });
   setApplicationResults(finalResults);
  }
  setQueue(0);
  setAlert(null);
  setResultElapsed(60-time);
  setResult(true);
 };
 useEffect(()=>{if(step!==5||queue>0||result)return;const timer=setInterval(()=>setTime(n=>Math.max(0,n-1)),1000);return ()=>clearInterval(timer)},[step,queue,result]);
 useEffect(()=>{
  if(step!==5||queue>0||time!==0||result||resultShownRef.current)return;
  finishPractice(true);
 },[step,queue,time,result,practiceMethod,basket,manual,applicationResults]);
 useEffect(()=>{if(step!==5||queue===0)return;const timer=setInterval(()=>setQueue(n=>Math.max(0,n-(mode==='normal'?10:25))),1000);return ()=>clearInterval(timer)},[step,queue,mode]);
 const navigateStep=(next:number)=>{if(step===5&&next!==5){setQueue(0);setTime(60)}setStep(next);window.scrollTo({top:0})};
 const start=()=>{resultShownRef.current=false;setTime(60);setQueue(mode==='normal'?40:250);setApplicationResults({});setRegisteredCourses([]);setActiveLiveTab(practiceMethod);setAlert(null);setManual('BA045600');setResultElapsed(0);setResult(false);navigateStep(5)};
 const reset=()=>{setApplicationResults({});setRegisteredCourses([]);setAlert(null);setManual('BA045600');setResultElapsed(0);setResult(false);navigateStep(4)};
 const applyCourse=(course:Course)=>{
  if(time===0||result||applicationResults[course.id])return;
  const status=getCourseApplicationOutcome(course.id,mode);
  const outcome:CourseApplicationOutcome={status,...(status==='failure'?{reason:'capacity' as const}:{}),elapsedSeconds:60-time};
  setApplicationResults(previous=>({...previous,[course.id]:outcome}));
  if(status==='success')setRegisteredCourses(previous=>previous.some(item=>item.id===course.id)?previous:[...previous,course]);
  setAlert({course,status});
 };
 const confirmAlert=()=>{
  const basketComplete=practiceMethod==='basket'&&basket.length>0&&basket.every(course=>course.id===alert?.course.id||Boolean(applicationResults[course.id]));
  setAlert(null);
  if(basketComplete)finishPractice();
 };
 const resultCourses=sampleCourses.filter(course=>applicationResults[course.id]);
 let practiceScreen:React.ReactNode=null;
 if(step===0)practiceScreen=<CoursePracticeIntro onStart={()=>navigateStep(1)}/>;
 else if(step===1)practiceScreen=<CourseRegistrationMenu message={menuMessage} onMessage={setMenuMessage} onDismissMessage={()=>setMenuMessage(null)} onShowCourses={()=>navigateStep(2)} onStartPractice={()=>navigateStep(4)}/>;
 else if(step===2)practiceScreen=<CourseSearchScreen search={search} onSearchChange={setSearch} basket={basket} onToggleCourse={course=>setBasket(prev=>prev.some(item=>item.id===course.id)?prev.filter(item=>item.id!==course.id):[...prev,course])} onBack={()=>navigateStep(1)} onShowBasket={()=>navigateStep(3)}/>;
 else if(step===3)practiceScreen=<CourseBasketScreen basket={basket} onRemoveCourse={courseId=>setBasket(prev=>prev.filter(course=>course.id!==courseId))} onShowCourses={()=>navigateStep(2)}/>;
 else if(step===4)practiceScreen=<CoursePracticeModeScreen mode={mode} onModeChange={setMode} practiceMethod={practiceMethod} onPracticeMethodChange={setPracticeMethod} onBack={()=>navigateStep(1)} onStart={start}/>;
 else if(step===5&&queue>0)practiceScreen=<CoursePracticeQueueScreen mode={mode} queue={queue}/>;
 else if(step===5&&result)practiceScreen=<CoursePracticeBasketResultScreen basket={resultCourses} applicationResults={applicationResults} elapsedSeconds={resultElapsed} mode={mode} onReset={reset} onHome={()=>navigate('/')}/>;
 else if(step===5&&activeLiveTab==='history')practiceScreen=<CourseRegistrationHistoryScreen courses={registeredCourses} time={time} onRemove={courseId=>setRegisteredCourses(previous=>previous.filter(course=>course.id!==courseId))} onBack={()=>navigateStep(4)} activeTab={activeLiveTab} onTabChange={setActiveLiveTab}/>;
 else if(step===5&&activeLiveTab==='basket')practiceScreen=<CoursePracticeBasketScreen basket={basket} time={time} applicationResults={applicationResults} onApply={applyCourse} onBack={()=>navigateStep(4)} activeTab={activeLiveTab} onTabChange={setActiveLiveTab}/>;
 else if(step===5&&activeLiveTab==='courses')practiceScreen=<CoursePracticeDirectEntryScreen query={manual} time={time} applicationResults={applicationResults} onQueryChange={setManual} onApply={applyCourse} onFinish={()=>finishPractice()} onBack={()=>navigateStep(4)} activeTab={activeLiveTab} onTabChange={setActiveLiveTab}/>;
 return <>
  {practiceScreen}
  {step===0?<BottomNav coursePracticeIntro inCoursePractice/>:null}
  {step===5&&alert&&!result?<CoursePracticeAlert course={alert.course} status={alert.status} onConfirm={confirmAlert}/>:null}
 </>;
}
function normalizeCourseCode(code:string){return code.replace(/[^a-zA-Z0-9]/g,'').toUpperCase()}
function getCourseRegistrationCode(course:Course){return course.registrationCode??course.id}
type CoursePracticeTab='basket'|'courses'|'history';
function CoursePracticeTabs({activeTab,onTabChange,variant='legacy'}:{activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void;variant?:'legacy'|'v5'}){
 const {t}=useTranslation();
 const tabs:[CoursePracticeTab,string][]=[
  ['basket','coursePractice.live.tabs.basket'],
  ['courses','coursePractice.live.tabs.courses'],
  ['history','coursePractice.live.tabs.history']
 ];
 return <nav className={`cr02-app-tabs${variant==='v5'?' cr05-v5-tabs':''}`} aria-label={t('coursePractice.live.tabsLabel')}>
  {tabs.map(([key,label])=><button type="button" className={activeTab===key?'active':''} aria-current={activeTab===key?'page':undefined} key={key} onClick={()=>onTabChange(key)}><span className="cr05-live-tab-copy">{t(label)}</span></button>)}
 </nav>;
}
function CoursePracticeHeader({time,onBack}:{time:number;onBack:()=>void}){
 const {t}=useTranslation();
 return <header className="cr02-school-header">
  <div className="cr02-status-bar" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
  </div>
  <div className="cr02-title-row">
   <button type="button" className="cr02-back" aria-label={t('courseSearch.back')} onClick={onBack}><img src={cr02SearchBackIcon} alt=""/></button>
   <strong>{t('courseMain.header')}</strong>
   <span className="cr02-practice-badge">{t('coursePractice.live.timerBadge',{time:formatPracticeTime(time)})}</span>
  </div>
 </header>;
}
function CoursePracticeCourseRow({code,name,details,status,buttonLabel,disabled,onApply}:{code:string;name:string;details:string;status?:CourseApplicationOutcome['status'];buttonLabel:string;disabled:boolean;onApply:()=>void}){
 return <Fragment>
  <article className="cr03-course-row">
   <div className="cr03-course-copy">
    <p className="cr03-course-title"><span className="cr03-course-code">[{code}]</span>{' '}{name}</p>
    <div className="cr03-course-details">{details}</div>
   </div>
   <button type="button" className={`cr03-remove cr05-apply-button${status?` ${status}`:''}`} disabled={disabled} onClick={onApply}>{buttonLabel}</button>
  </article>
  <div className="cr03-course-separator"/>
 </Fragment>;
}
function CoursePracticeDirectEntryScreen({query,time,applicationResults,onQueryChange,onApply,onFinish,onBack,activeTab,onTabChange}:{query:string;time:number;applicationResults:Record<string,CourseApplicationOutcome>;onQueryChange:(query:string)=>void;onApply:(course:Course)=>void;onFinish:()=>void;onBack:()=>void;activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void}){
 const {t}=useTranslation();
 const normalizedQuery=normalizeCourseCode(query.trim());
 const course=normalizedQuery?sampleCourses.find(item=>[item.registrationCode,item.id].some(code=>code!==undefined&&normalizeCourseCode(code)===normalizedQuery)):undefined;
 const outcome=course?applicationResults[course.id]:undefined;
 const tabs:[CourseSearchTab,string][]=[
  ['area','courseSearch.tabs.area'],
  ['offered','courseSearch.tabs.offered'],
  ['retake','courseSearch.tabs.retake']
 ];
 return <main className="cr02-search-screen cr05-application-screen cr05-direct-entry-screen">
  <CoursePracticeHeader time={time} onBack={onBack}/>
  <div className="cr02-toolbar cr05-direct-toolbar">
   <div className="cr02-filter-tabs" role="tablist">
    {tabs.map(([key,label])=><button type="button" role="tab" aria-selected={key==='offered'} disabled className={`cr05-direct-tab${key==='offered'?' active':''}`} key={key}>{t(label)}</button>)}
   </div>
   <label className="cr02-search-field">
    <img src={cr02SearchIcon} alt=""/>
    <input type="text" aria-label={t('coursePractice.live.direct.searchPlaceholder')} autoComplete="off" value={query} placeholder={t('coursePractice.live.direct.searchPlaceholder')} onChange={event=>onQueryChange(event.target.value)}/>
   </label>
  </div>
  <div className="cr02-results cr05-direct-results">
   {course?<section className="cr02-course-group" aria-label={getCourseInitial(course.name)}>
    <div className="cr02-group-heading"><span>{getCourseInitial(course.name)}</span></div>
    <div className="cr02-group-rule"/>
     <CoursePracticeCourseRow
      code={course.registrationCode??course.id}
      name={course.name}
      details={`${t('coursePractice.live.courseDetails',{day:course.day,period:course.period,credits:course.credits})}${outcome?.status==='failure'&&outcome.reason?` · ${t(`coursePractice.live.reasons.${outcome.reason}`)}`:''}`}
      status={outcome?.status}
      buttonLabel={t(outcome?`coursePractice.live.${outcome.status}`:'coursePractice.live.apply')}
      disabled={Boolean(outcome)||time===0}
      onApply={()=>onApply(course)}
     />
   </section>:query.trim()?<p className="cr05-direct-empty" role="status">{t('coursePractice.live.direct.noResults')}</p>:null}
   <div className="cr02-initial-index" aria-hidden="true">{courseIndexItems.map((item,index)=><span className={item==='•'?'separator':''} key={`${item}-${index}`}>{item}</span>)}</div>
  </div>
  <button type="button" className="cr05-direct-finish" onClick={onFinish} disabled={time===0}>{t('coursePractice.live.finishPractice')}</button>
  <CoursePracticeTabs activeTab={activeTab} onTabChange={onTabChange}/>
 </main>;
}
function CoursePracticeBasketScreen({basket,time,applicationResults,onApply,onBack,activeTab,onTabChange}:{basket:Course[];time:number;applicationResults:Record<string,CourseApplicationOutcome>;onApply:(course:Course)=>void;onBack:()=>void;activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void}){
 const {t}=useTranslation();
 return <main className="cr02-search-screen cr03-basket-screen cr05-application-screen">
  <CoursePracticeHeader time={time} onBack={onBack}/>
  {basket.length>0&&<>
   <div className="cr03-summary">{t('coursePractice.live.summary',{count:basket.length})}</div>
   <div className="cr03-summary-separator"/>
  </>}
  <div className={`cr02-results cr03-results${basket.length===0?' is-empty':''}`}>
   {basket.length>0?basket.map(course=>{
    const outcome=applicationResults[course.id];
    const statusKey=outcome?.status==='success'?'coursePractice.live.registered':outcome?.status==='failure'?'coursePractice.live.failure':'coursePractice.live.apply';
    return <Fragment key={course.id}>
     <CoursePracticeCourseRow
      code={course.id}
      name={course.name}
      details={t('coursePractice.live.courseDetails',{day:course.day,period:course.period,credits:course.credits})}
      status={outcome?.status}
      buttonLabel={t(statusKey)}
      disabled={Boolean(outcome)||time===0}
      onApply={()=>onApply(course)}
     />
    </Fragment>;
   }):<div className="cr03-empty-state"><p>{t('coursePractice.live.empty')}</p></div>}
  </div>
  <CoursePracticeTabs activeTab={activeTab} onTabChange={onTabChange}/>
 </main>;
}
function CourseRegistrationHistoryScreen({courses,time,onRemove,onBack,activeTab,onTabChange}:{courses:Course[];time:number;onRemove:(courseId:string)=>void;onBack:()=>void;activeTab:CoursePracticeTab;onTabChange:(tab:CoursePracticeTab)=>void}){
 const {t}=useTranslation();
 const totalCredits=courses.reduce((total,course)=>total+course.credits,0);
 return <main className="cr05-v5-screen cr05-history-screen">
  <header className="cr05-v5-header">
   <button type="button" className="cr05-v5-back" aria-label={t('courseSearch.back')} onClick={onBack}>‹</button>
   <strong>{t('courseMain.header')}</strong>
   <span className="cr05-v5-timer">{t('coursePractice.live.timerBadge',{time:formatPracticeTime(time)})}</span>
  </header>
  <div className="cr05-v5-summary">{t('coursePractice.live.history.summary',{count:courses.length,credits:totalCredits})}</div>
  <div className="cr05-v5-history-list">
   {courses.map(course=><Fragment key={course.id}>
    <article className="cr05-history-row">
     <div className="cr05-history-copy">
      <p><strong>[{getCourseRegistrationCode(course)}]</strong> {course.name}</p>
      <span>{t('coursePractice.live.courseDetails',{day:course.day,period:course.period,credits:course.credits})}</span>
     </div>
     <button type="button" className="cr05-history-remove" aria-label={`${t('coursePractice.live.history.remove')} ${course.name}`} onClick={()=>onRemove(course.id)}>{t('coursePractice.live.history.remove')}</button>
    </article>
    <div className="cr05-v5-divider"/>
   </Fragment>)}
  </div>
  <CoursePracticeTabs activeTab={activeTab} onTabChange={onTabChange} variant="v5"/>
 </main>;
}
function CoursePracticeAlert({course,status,onConfirm}:{course:Course;status:CourseApplicationOutcome['status'];onConfirm:()=>void}){
 const {t}=useTranslation();
 const messageKey=status==='success'?'coursePractice.live.alerts.success':'coursePractice.live.alerts.capacityFailure';
 return <div className="cr05-alert-backdrop">
  <section className="cr05-alert-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cr05-alert-title" aria-describedby="cr05-alert-message">
   <div className="cr05-alert-content">
    <h2 id="cr05-alert-title">{t('courseMain.header')}</h2>
    <p id="cr05-alert-message">{t(messageKey,{courseCode:getCourseRegistrationCode(course),courseName:course.name})}</p>
   </div>
   <div className="cr05-alert-divider"/>
   <button type="button" autoFocus onClick={onConfirm}>{t('courseMain.confirm')}</button>
  </section>
 </div>;
}
function CoursePracticeBasketResultScreen({basket,applicationResults,elapsedSeconds,mode,onReset,onHome}:{basket:Course[];applicationResults:Record<string,CourseApplicationOutcome>;elapsedSeconds:number;mode:'normal'|'hard';onReset:()=>void;onHome:()=>void}){
 const {t}=useTranslation();
 const successCourses=basket.filter(course=>applicationResults[course.id]?.status==='success');
 const failedCourses=basket.filter(course=>applicationResults[course.id]?.status==='failure');
 const successCount=successCourses.length;
 const failureCount=failedCourses.length;
 const isSuccess=failureCount===0;
 const now=new Date();
 const dateLabel=`${now.getFullYear()}.${String(now.getMonth()+1).padStart(2,'0')}.${String(now.getDate()).padStart(2,'0')}`;
 const [copyMessage,setCopyMessage]=useState('');
 const copyCodes=async()=>{
  try{
   await navigator.clipboard.writeText(basket.map(course=>course.id).join(' '));
   setCopyMessage(t('coursePractice.live.result.copySuccess'));
  }catch{
   setCopyMessage(t('coursePractice.live.result.copyFailure'));
  }
 };
 return <main className="cr05-result-screen">
  <header className={`cr05-result-hero${isSuccess?' cr05-result-hero-success':' cr05-result-hero-failure'}`}>
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span>
   </div>
   <button className="cr05-result-back" type="button" aria-label={t('coursePractice.live.result.back')} onClick={onReset}><ChevronLeft size={24}/></button>
   <div className="cr05-result-hero-copy">
    <div>
     <p>{dateLabel} · {t(`coursePractice.mode.${mode==='normal'?'normalBadge':'hardBadge'}`)}</p>
     <h1>{isSuccess?t('coursePractice.live.result.allSuccess'):t('coursePractice.live.result.failureTitle',{count:failureCount})}</h1>
    </div>
    <span className="cr05-result-mascot">
     <img src={isSuccess?qa03MascotJump:qa01MascotSad} alt=""/>
    </span>
   </div>
  </header>
  <div className="cr05-result-content">
   <div className="cr05-result-stats">
    <CoursePracticeResultStat tone="success" label={t('coursePractice.live.result.successLabel')} value={t('coursePractice.live.result.courseCount',{count:successCount})}/>
    <CoursePracticeResultStat tone="failure" label={t('coursePractice.live.result.failureLabel')} value={t('coursePractice.live.result.courseCount',{count:failureCount})}/>
    <CoursePracticeResultStat tone="elapsed" label={t('coursePractice.live.result.elapsedLabel')} value={formatPracticeTime(elapsedSeconds)}/>
    <CoursePracticeResultStat tone="difficulty" label={t('coursePractice.live.result.difficultyLabel')} value={t(`coursePractice.mode.${mode==='normal'?'normalBadge':'hardBadge'}`)}/>
   </div>
   {isSuccess?<CoursePracticeTimetable courses={successCourses}/>:<section className="cr05-result-tips">
    <article className="cr05-result-tip">
     <h2>{t('coursePractice.live.result.tipOneLabel')}</h2>
     <p className="cr05-result-tip-title">{t('coursePractice.live.result.tipOne')}</p>
     <ul className="cr05-result-failure-list">
      {failedCourses.map(course=><li key={course.id}>{t('coursePractice.live.result.failureDetail',{courseName:course.name,courseCode:course.id,reason:t(`coursePractice.live.reasons.${applicationResults[course.id]?.reason??'timeout'}`)})}</li>)}
     </ul>
    </article>
    <article className="cr05-result-tip">
     <h2>{t('coursePractice.live.result.tipTwoLabel')}</h2>
     <p className="cr05-result-tip-title">{t('coursePractice.live.result.tipTwo')}</p>
     <div className="cr05-result-code-row">
      <p>{basket.map(course=>course.id).join(' · ')}</p>
      <button type="button" onClick={copyCodes}>{t('coursePractice.live.result.copy')}</button>
     </div>
     {copyMessage&&<p className="cr05-result-copy-message" role="status">{copyMessage}</p>}
    </article>
   </section>}
  </div>
  <footer className={`cr05-result-actions${isSuccess?' cr05-result-actions-success':''}`}>
   {isSuccess&&<button type="button" className="cr05-result-home" onClick={onHome}>{t('coursePractice.live.result.home')}</button>}
   <button type="button" className="cr05-result-retry" onClick={onReset}>{t('coursePractice.live.result.restart')}</button>
  </footer>
  <span className="cr05-result-home-indicator" aria-hidden="true"/>
 </main>;
}
function CoursePracticeResultStat({tone,label,value}:{tone:'success'|'failure'|'elapsed'|'difficulty';label:string;value:string}){
 return <div className={`cr05-result-stat cr05-result-stat-${tone}`}>
  <span className="cr05-result-stat-label">{label}</span>
  <strong>{value}</strong>
 </div>;
}
const coursePracticeWeekdays=[['월','mon'],['화','tue'],['수','wed'],['목','thu'],['금','fri']] as const;
function getCoursePeriodRange(period:string){
 const match=period.match(/(\d+)\s*-\s*(\d+)/);
 if(!match)return null;
 const start=Number(match[1]);
 const end=Number(match[2]);
 if(start<1||end>6||end<start)return null;
 return {start,span:end-start+1};
}
function CoursePracticeTimetable({courses}:{courses:Course[]}){
 const {t}=useTranslation();
 return <section className="cr05-result-schedule" aria-label={t('coursePractice.live.result.scheduleTitle')}>
  <span className="cr05-result-schedule-spacer" aria-hidden="true"/>
  <h2>{t('coursePractice.live.result.scheduleTitle')}</h2>
  <div className="cr05-result-timetable">
   {coursePracticeWeekdays.map(([day,key])=><div className="cr05-result-day" key={day}>
    <span className="cr05-result-weekday">{t(`coursePractice.live.result.days.${key}`)}</span>
    <div className="cr05-result-day-slots">
     {Array.from({length:6},(_,index)=><span className="cr05-result-slot" style={{gridRow:index+1}} key={`slot-${day}-${index}`} aria-hidden="true"/>)}
     {courses.filter(course=>course.day===day).map(course=>{
      const range=getCoursePeriodRange(course.period);
      return range?<span className="cr05-result-course-block" style={{gridRow:`${range.start} / span ${range.span}`}} key={course.id} aria-label={`${course.name}, ${t(`coursePractice.live.result.days.${key}`)}, ${course.period}`}>{course.name}</span>:null;
     })}
    </div>
   </div>)}
  </div>
 </section>;
}
function CoursePracticeQueueScreen({mode,queue}:{mode:'normal'|'hard';queue:number}){
 const {t}=useTranslation();
 const initialQueue=mode==='normal'?40:250;
 const decreasePerSecond=mode==='normal'?10:25;
 const etaSeconds=Math.ceil(queue/decreasePerSecond);
 const progress=Math.min(100,Math.round(39+61*(1-queue/initialQueue)));
 const eta=`${String(Math.floor(etaSeconds/60)).padStart(2,'0')}:${String(etaSeconds%60).padStart(2,'0')}`;
 return <main className="cr05-queue-screen">
  <div className="cr05-status" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span>
  </div>
  <section className="cr05-queue-content">
   <div className="cr05-top-space" aria-hidden="true"/>
   <div className="cr05-queue-body">
    <span className={`cr05-mode-badge ${mode}`}>{t(`coursePractice.mode.${mode==='normal'?'normalBadge':'hardBadge'}`)}</span>
    <h1>{t('coursePractice.queue.title')}</h1>
    <p className="cr05-description">{t('coursePractice.queue.description')}</p>
    <div className="cr05-mascot-space" aria-hidden="true"/>
    <img className="cr05-mascot" src={qa01MascotStudy} alt=""/>
    <div className="cr05-card-space" aria-hidden="true"/>
    <section className="cr05-queue-card" aria-label={t('coursePractice.queue.progressLabel',{percent:progress})}>
     <div className="cr05-queue-row">
      <div className="cr05-queue-copy">
       <span>{t('coursePractice.queue.positionLabel')}</span>
       <strong>{t('coursePractice.queue.ahead',{count:queue})}</strong>
      </div>
      <span className="cr05-eta">{t('coursePractice.queue.opening',{time:eta})}</span>
     </div>
     <div className="cr05-progress-track" role="progressbar" aria-label={t('coursePractice.queue.progressLabel',{percent:progress})} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
      <span style={{width:`${progress}%`}}/>
     </div>
    </section>
   </div>
  </section>
  <div className="cr05-home-indicator" aria-hidden="true"/>
 </main>;
}
function CoursePracticeModeScreen({mode,onModeChange,practiceMethod,onPracticeMethodChange,onBack,onStart}:{mode:'normal'|'hard';onModeChange:(mode:'normal'|'hard')=>void;practiceMethod:'basket'|'courses';onPracticeMethodChange:(method:'basket'|'courses')=>void;onBack:()=>void;onStart:()=>void}){
 const {t}=useTranslation();
 const methods:[typeof practiceMethod,string,string][]=[
  ['basket','coursePractice.mode.basket','coursePractice.mode.basketDescription'],
  ['courses','coursePractice.mode.courses','coursePractice.mode.coursesDescription']
 ];
 const difficulties:[typeof mode,string,string][]=[
  ['normal','coursePractice.mode.normalBadge','coursePractice.mode.normalQueue'],
  ['hard','coursePractice.mode.hardBadge','coursePractice.mode.hardQueue']
 ];
 return <main className="cr04-page">
  <div className="on01-status" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="on01-status-symbols"><span className="on01-signal"><i/><i/><i/><i/></span><span className="on01-battery"><i/></span></span>
  </div>
  <div className="cr04-content">
   <header className="cr04-topbar">
    <button type="button" className="cr04-back" aria-label={t('courseSearch.back')} onClick={onBack}><img src={on02BackIcon} alt=""/></button>
    <span aria-hidden="true"/>
   </header>
   <section className="cr04-heading">
    <h1>{t('coursePractice.mode.title')}</h1>
    <p>{t('coursePractice.mode.description')}</p>
   </section>
   <div className="cr04-method-list" role="radiogroup" aria-label={t('coursePractice.mode.methodLabel')}>
    {methods.map(([id,title,description])=><button type="button" role="radio" aria-checked={practiceMethod===id} className={`cr04-method-option${practiceMethod===id?' selected':''}`} key={id} onClick={()=>onPracticeMethodChange(id)}>
     <span className="cr04-method-copy"><strong>{t(title)}</strong><span>{t(description)}</span></span>
     <span className="cr04-method-check"><img src={checkIcon} alt=""/></span>
    </button>)}
   </div>
   <div className="cr04-space-18" aria-hidden="true"/>
   <section className="cr04-difficulty-heading">
    <h2>{t('coursePractice.mode.difficulty')}</h2>
    <p>{t('coursePractice.mode.difficultyDescription')}</p>
   </section>
   <div className="cr04-space-10" aria-hidden="true"/>
   <div className="cr04-difficulty-panel" role="radiogroup" aria-label={t('coursePractice.mode.difficultyLabel')}>
    <div className="cr04-difficulty-options">
     {difficulties.map(([id,badge,queue])=><button type="button" role="radio" aria-checked={mode===id} className={`cr04-difficulty-option${mode===id?' selected':''}`} key={id} onClick={()=>onModeChange(id)}>
      <span className="cr04-difficulty-row">
       <span className={`cr04-difficulty-badge ${id}`}>{t(badge)}</span>
       <span className="cr04-difficulty-check"><img src={on02CheckIcon} alt=""/></span>
      </span>
      <span className="cr04-difficulty-queue">{t(queue)}</span>
     </button>)}
    </div>
   </div>
  </div>
  <button type="button" className="cr04-start" onClick={onStart}>{t('coursePractice.mode.start')}</button>
  <div className="cr04-home-indicator" aria-hidden="true"/>
 </main>;
}
const courseRegistrationMock={semester:'2026년 겨울계절학기',studentNumber:'20260000',studentName:'Nguyen An',department:'경영학부'};
function CourseRegistrationMenu({message,onMessage,onDismissMessage,onShowCourses,onStartPractice}:{message:'notice'|'lookup'|null;onMessage:(message:'notice'|'lookup')=>void;onDismissMessage:()=>void;onShowCourses:()=>void;onStartPractice:()=>void}){
 const {t}=useTranslation();
 const menuItems=[
  {id:'notice',icon:crMainBellIcon,title:'courseMain.noticeTitle',description:'courseMain.noticeDescription',onClick:()=>onMessage('notice')},
  {id:'lookup',icon:crMainLookupIcon,title:'courseMain.lookupTitle',description:'courseMain.lookupDescription',onClick:()=>onMessage('lookup')},
  {id:'basket',icon:crMainCartIcon,title:'courseMain.basketTitle',description:'courseMain.basketDescription',onClick:onShowCourses},
  {id:'registration',icon:crMainRegisterIcon,title:'courseMain.registrationTitle',description:'courseMain.registrationDescription',onClick:onStartPractice}
 ] as const;
 return <main className="cr02-search-screen cr-main-screen">
  <header className="cr02-school-header cr-main-header">
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
   </div>
   <div className="cr-main-title-row">
    <strong>{t('courseMain.header')}</strong>
    <span className="cr02-practice-badge cr-main-practice-badge">{t('courseSearch.practiceBadge')}</span>
    <span className="cr-main-settings" aria-hidden="true"><img src={crMainGearIcon} alt=""/></span>
   </div>
  </header>
  <div className="cr-main-content">
   <section className="cr-main-student" aria-label={t('courseMain.studentInfo')}>
    <strong className="cr-main-semester">{courseRegistrationMock.semester}</strong>
    <p className="cr-main-student-copy">{`${courseRegistrationMock.studentNumber}  ${courseRegistrationMock.studentName}`}</p>
    <p className="cr-main-student-copy">{`${courseRegistrationMock.department}  ${t('courseMain.exchangeStudent')}`}</p>
   </section>
   <nav className="cr-main-menu" aria-label={t('courseMain.menuLabel')}>
    {menuItems.map(({id,icon,title,description,onClick})=><div className="cr-main-menu-entry" key={id}>
     <button type="button" className="cr-main-menu-item" data-menu-id={id} onClick={onClick}>
     <span className="cr-main-menu-icon"><img src={icon} alt=""/></span>
     <span className="cr-main-menu-copy"><strong>{t(title)}</strong><small>{t(description)}</small></span>
     <span className="cr-main-menu-chevron"><img src={crMainChevronRightIcon} alt=""/></span>
     </button>
     <span className="cr-main-menu-divider" aria-hidden="true"/>
    </div>)}
   </nav>
  </div>
  {message&&<div className="cr-main-modal-shade">
   <section className="cr-main-modal" role="dialog" aria-modal="true" aria-labelledby="cr-main-modal-title">
    <h2 id="cr-main-modal-title">{t(`courseMain.${message}Title`)}</h2>
    <p>{t(`courseMain.${message}Message`)}</p>
    <button type="button" onClick={onDismissMessage}>{t('courseMain.confirm')}</button>
   </section>
  </div>}
 </main>;
}
function CoursePracticeIntro({onStart}:{onStart:()=>void}){
 const {t}=useTranslation();
 const steps=[
  {key:'search',icon:cr01StepSearchIcon},
  {key:'basket',icon:cr01StepCartIcon},
  {key:'practice',icon:cr01StepClockIcon}
 ] as const;
 return <main className="cr01-page">
  <div className="cr01-status-bar" aria-hidden="true">
   <strong>{t('coursePractice.statusTime')}</strong>
   <span className="cr01-status-icons"><span className="cr01-signal"><i/><i/><i/><i/></span><span className="cr01-battery"><i/></span></span>
  </div>
  <header className="cr01-header">
   <strong>{t('coursePractice.header')}</strong>
   <span className="cr01-dday">{t('coursePractice.dday')}</span>
  </header>
  <section className="cr01-intro">
   <h1><span>{t('home.banner.titleFirst')}</span><span>{t('home.banner.titleSecond')}</span></h1>
   <p>{t('coursePractice.description')}</p>
  </section>
  <h2 className="cr01-sequence-title">{t('coursePractice.sequence')}</h2>
  <div className="cr01-steps" aria-label={t('coursePractice.sequence')}>
   {steps.map(({key,icon})=><div className="cr01-step-row" key={key}>
    <span className="cr01-step-icon"><img src={icon} alt=""/></span>
    <span className="cr01-step-copy">
     <strong>{t(`coursePractice.steps.${key}.title`)}</strong>
     <span>{t(`coursePractice.steps.${key}.description`)}</span>
    </span>
    <span className="cr01-step-label">{t(`coursePractice.steps.${key}.label`)}</span>
   </div>)}
  </div>
  <p className="cr01-tip">
   <span>{t('coursePractice.tipFirst')}</span>
   <span><strong>{t('coursePractice.tipStrong')}</strong>{t('coursePractice.tipEnd')}</span>
  </p>
  <button type="button" className="cr01-start-button" onClick={onStart}>{t('coursePractice.start')}</button>
 </main>;
}
type CourseSearchTab='area'|'offered'|'retake';
const courseInitials=['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const courseIndexItems=['#','ㄱ','ㄴ','ㄷ','ㄹ','ㅁ','ㅂ','ㅅ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ','A','•','F','•','K','•','P','•','U','•','Z'];
function getCourseInitial(name:string){
 const code=name.trim().charCodeAt(0);
 return code>=0xac00&&code<=0xd7a3?courseInitials[Math.floor((code-0xac00)/588)]: '#';
}
function CourseSearchScreen({search,onSearchChange,basket,onToggleCourse,onBack,onShowBasket}:{search:string;onSearchChange:(value:string)=>void;basket:Course[];onToggleCourse:(course:Course)=>void;onBack:()=>void;onShowBasket:()=>void}){
 const {t}=useTranslation();
 const [activeTab,setActiveTab]=useState<CourseSearchTab>('offered');
 const [activeArea,setActiveArea]=useState<'all'|'전공'|'교양'>('all');
 const query=search.trim().toLocaleLowerCase();
 const courses=sampleCourses
  .filter(()=>activeTab!=='retake')
  .filter(course=>activeTab!=='area'||activeArea==='all'||course.category===activeArea)
  .filter(course=>course.name.toLocaleLowerCase().includes(query)||course.id.toLocaleLowerCase().includes(query))
  .sort((a,b)=>a.name.localeCompare(b.name,'ko'));
 const groups=courses.reduce<Array<{initial:string;courses:Course[]}>>((items,course)=>{
  const initial=getCourseInitial(course.name);
  const group=items.find(item=>item.initial===initial);
  if(group)group.courses.push(course);
  else items.push({initial,courses:[course]});
  return items;
 },[]);
 const tabs:[CourseSearchTab,string][]=[
  ['area','courseSearch.tabs.area'],
  ['offered','courseSearch.tabs.offered'],
  ['retake','courseSearch.tabs.retake']
 ];
 const empty=courses.length===0;
 const backIcon=empty?cr02EmptyBackIcon:cr02SearchBackIcon;
 const searchIcon=empty?cr02EmptySearchIcon:cr02SearchIcon;
 const areaOptions:[typeof activeArea,string][]=[
  ['all','courseSearch.categories.all'],
  ['전공','courseSearch.categories.major'],
  ['교양','courseSearch.categories.general']
 ];
 return <main className="cr02-search-screen cr02-course-search-screen">
  <header className="cr02-school-header">
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
   </div>
   <div className="cr02-title-row">
    <button type="button" className="cr02-back" aria-label={t('courseSearch.back')} onClick={onBack}><img src={backIcon} alt=""/></button>
    <strong>{t('courseSearch.header')}</strong>
    <span className="cr02-practice-badge">{t('courseSearch.practiceBadge')}</span>
   </div>
  </header>
  <div className="cr02-toolbar">
   <div className="cr02-filter-tabs" role="tablist">
    {tabs.map(([key,label])=><button type="button" role="tab" aria-selected={activeTab===key} className={activeTab===key?'active':''} key={key} onClick={()=>setActiveTab(key)}>{t(label)}</button>)}
   </div>
   <label className="cr02-search-field">
    <img src={searchIcon} alt=""/>
    <input type="text" aria-label={t('courseSearch.searchPlaceholder')} placeholder={t('courseSearch.searchPlaceholder')} value={search} onChange={event=>onSearchChange(event.target.value)}/>
   </label>
  </div>
  {activeTab==='area'&&<div className="cr02-area-filters" role="group" aria-label={t('courseSearch.categoryFilter')}>
   {areaOptions.map(([value,label])=><button type="button" key={value} className={activeArea===value?'active':''} aria-pressed={activeArea===value} onClick={()=>setActiveArea(value)}>{t(label)}</button>)}
  </div>}
  <div className={`cr02-results${empty?' is-empty':''}`}>
   {empty?<div className="cr02-empty-state">
    <p>{t('courseSearch.empty')}</p>
    <img src={qa01MascotSad} alt=""/>
   </div>:<>
    {groups.map(group=><section className="cr02-course-group" key={group.initial} aria-label={group.initial}>
     <div className="cr02-group-heading"><span>{group.initial}</span></div>
     <div className="cr02-group-rule"/>
     {group.courses.map(course=>{
      const added=basket.some(item=>item.id===course.id);
      return <Fragment key={course.id}>
       <div className="cr02-course-row">
        <p><span>[{course.id}]</span><span>{course.name}</span></p>
        <button type="button" className={added?'added':''} aria-pressed={added} onClick={()=>onToggleCourse(course)}>{t(added?'courseSearch.added':'courseSearch.add')}</button>
       </div>
       <div className="cr02-course-separator"/>
      </Fragment>;
     })}
    </section>)}
    <div className="cr02-initial-index" aria-hidden="true">{courseIndexItems.map((item,index)=><span className={item==='•'?'separator':''} key={`${item}-${index}`}>{item}</span>)}</div>
   </>}
  </div>
  <nav className="cr02-app-tabs" aria-label={t('courseSearch.navigationLabel')}>
   <button type="button" className="active" aria-current="page" disabled><span>{t('courseSearch.footer.offered')}</span><span>{t('courseSearch.footer.search')}</span></button>
   <button type="button" onClick={onShowBasket}><span>{t('courseSearch.footer.basket')}</span><span>{t('courseSearch.footer.basketHistory')}</span></button>
   <button type="button" disabled><span>{t('courseSearch.footer.registration')}</span><span>{t('courseSearch.footer.registrationHistory')}</span></button>
  </nav>
 </main>;
}
function CourseBasketScreen({basket,onRemoveCourse,onShowCourses}:{basket:Course[];onRemoveCourse:(courseId:string)=>void;onShowCourses:()=>void}){
 const {t}=useTranslation();
 const totalCredits=basket.reduce((total,course)=>total+course.credits,0);
 return <main className="cr02-search-screen cr03-basket-screen">
  <header className="cr02-school-header">
   <div className="cr02-status-bar" aria-hidden="true">
    <strong>{t('coursePractice.statusTime')}</strong>
    <span className="cr02-status-icons"><span className="cr02-signal"><i/><i/><i/><i/></span><span className="cr02-battery"><i/></span></span>
   </div>
   <div className="cr02-title-row">
    <button type="button" className="cr02-back" aria-label={t('courseSearch.back')} onClick={onShowCourses}><img src={cr02SearchBackIcon} alt=""/></button>
    <strong>{t('courseSearch.header')}</strong>
    <span className="cr02-practice-badge">{t('courseSearch.practiceBadge')}</span>
   </div>
  </header>
  {basket.length>0&&<>
   <div className="cr03-summary" aria-live="polite">{t('courseBasket.summary',{count:basket.length,credits:totalCredits})}</div>
   <div className="cr03-summary-separator"/>
  </>}
  <div className={`cr02-results cr03-results${basket.length===0?' is-empty':''}`}>
   {basket.length>0?basket.map(course=><Fragment key={course.id}>
    <article className="cr03-course-row">
     <div className="cr03-course-copy">
      <p className="cr03-course-title"><span className="cr03-course-code">[{course.id}]</span>{' '}{course.name}</p>
      <div className="cr03-course-details">{course.day} {course.period} · {t('courseBasket.credit',{count:course.credits})}</div>
     </div>
     <button type="button" className="cr03-remove" aria-label={`${t('courseBasket.remove')} ${course.name}`} onClick={()=>onRemoveCourse(course.id)}>{t('courseBasket.remove')}</button>
    </article>
    <div className="cr03-course-separator"/>
   </Fragment>):<div className="cr03-empty-state">
    <p>{t('courseSearch.empty')}</p>
   </div>}
  </div>
  <nav className="cr02-app-tabs" aria-label={t('courseSearch.navigationLabel')}>
   <button type="button" onClick={onShowCourses}><span>{t('courseSearch.footer.offered')}</span><span>{t('courseSearch.footer.search')}</span></button>
   <button type="button" className="active" aria-current="page" disabled><span>{t('courseSearch.footer.basket')}</span><span>{t('courseSearch.footer.basketHistory')}</span></button>
   <button type="button" disabled><span>{t('courseSearch.footer.registration')}</span><span>{t('courseSearch.footer.registrationHistory')}</span></button>
  </nav>
 </main>;
}
function LibraryPage(){const [floor,setFloor]=useState(4);const [tab,setTab]=useState<'home'|'rules'|'guide'>('home');return <><Header title={tab==='home'?'성신 도서관':tab==='rules'?'이용 규칙':'좌석 예약 가이드'}/><div className="content">{tab==='home'?<><h2>층을 골라 시설을 확인하세요</h2><div className="chips">{[1,2,3,4].map(n=><button key={n} className={floor===n?'selected':''} onClick={()=>setFloor(n)}>{n}F</button>)}</div><div className="panel"><h3>운영 시간</h3><p className="muted">학기 중 · 방학 · 주말/공휴일</p><p>실제 운영 시간 확인 후 반영 예정</p></div><div className="panel"><h3>{floor}F 구역 · 조건</h3><p>A구역 · 일반 열람석 (예시)</p><p>B구역 · 노트북석 (예시)</p></div><div className="split"><button className="outline" onClick={()=>setTab('rules')}>이용 규칙</button><button className="outline" onClick={()=>setTab('guide')}>좌석 예약 가이드</button></div></>:<><button className="soft" onClick={()=>setTab('home')}><ChevronLeft size={17}/> 도서관 메인</button>{tab==='rules'?<><h2>구역별 이용 규칙</h2><div className="panel"><h3>A구역 · 일반 열람석</h3><p>음료 ✕ · 노트북 ✕</p></div><div className="panel"><h3>B구역 · 노트북석</h3><p>뚜껑 있는 음료 ○ · 노트북 ○</p></div></>:<><h2>좌석 예약, 이렇게 해요</h2>{['예약 앱 / 키오스크 접속','학번으로 로그인','층 · 좌석 선택','이용 시간 연장 · 반납'].map((s,i)=><div className="panel" key={s}><span className="tag">STEP {i+1}</span><h3>{s}</h3></div>)}</>}<p className="notice">이 화면의 시설·예약 정보는 예시입니다. 학교 공식 안내 확인 후 교체해야 합니다.</p></>}</div></>}
type MyActivityData={questions:Question[];answers:Question[]};
function getMyActivity(questions:Question[],userName:string):MyActivityData{
 const currentAuthor=userName.trim();
 if(!currentAuthor)return {questions:[],answers:[]};
 const isCurrentAuthor=(author?:string)=>typeof author==='string'&&author.trim().length>0&&author.trim()===currentAuthor;
 return {
  questions:questions.filter(question=>isCurrentAuthor(question.author)),
  answers:questions.filter(question=>question.answers.some(answer=>isCurrentAuthor(answer.author)))
 };
}
function MyPage({session,questions}:{session:Session;questions:Question[]}){
 const {t}=useTranslation();
 const userName=identity(session);
 const profile=session.role==='local'
  ?{name:userName,email:myProfileMock.local.email}
  :{name:session.name==='An'?myProfileMock.exchange.name:session.name,email:myProfileMock.exchange.email};
 const activity=getMyActivity(questions,userName);
 const isLocal=session.role==='local';
 const primaryActivity=isLocal?activity.answers:activity.questions;
 const activityRows=primaryActivity.slice(0,2).map(question=>({
  id:String(question.id),
  text:isLocal?question.translation:question.title,
  accepted:isLocal
   ?question.answers.some(answer=>answer.id===question.acceptedId&&answer.author?.trim()===userName.trim())
   :question.acceptedId!==undefined
 }));
 const shortcuts:{label:string;icon:string;to?:string}[]=[
  {label:t('myPage.shortcuts.questions'),icon:my01ShortcutChatIcon,to:'/my/activity'},
  {label:t('myPage.shortcuts.language'),icon:my01GlobeIcon,to:'/my/language'},
  {label:t('myPage.shortcuts.notifications'),icon:my01BellIcon}
 ];
 return <main className="my-page">
  <div className="my-status-bar" aria-hidden="true">
   <strong>9:41</strong>
   <span className="my-status-icons"><span className="my-signal"><i/><i/><i/><i/></span><span className="my-battery"><i/></span></span>
  </div>
  <span className="my-settings-icon" aria-hidden="true"><img src={my01GearIcon} alt=""/></span>
  <img className="my-mascot" src={qa01MascotStudy} alt=""/>
  <div className="my-page-content">
   <section className="my-profile">
    <h1 className="my-greeting"><span><strong>{profile.name}</strong>{session.language==='ko'?t('myPage.nameSuffix'):''}</span><span>{t('myPage.greetingLine')}</span></h1>
    <div className="my-profile-meta"><span className="my-role-badge">{t(`myPage.roles.${session.role}`)}</span><span className="my-email">{profile.email}</span></div>
   </section>
   <div className="my-shortcuts">
    {shortcuts.map(shortcut=>{
     const content=<><span className="my-shortcut-icon"><img src={shortcut.icon} alt=""/></span><span className="my-shortcut-label">{shortcut.label}</span></>;
     return shortcut.to
      ?<Link className="my-shortcut" key={shortcut.label} to={shortcut.to}>{content}</Link>
      :<div className="my-shortcut" key={shortcut.label}>{content}</div>;
    })}
   </div>
   <section className="my-activity-card">
    <div className="my-activity-heading"><h2><span>{t(isLocal?'myPage.activity.answers':'myPage.activity.questions')}</span><strong>{primaryActivity.length}</strong></h2><Link to="/my/activity" className="my-view-all">{t('myPage.viewAll')}</Link></div>
    <p className="my-activity-recent">{t('myPage.recentItems')}</p>
    <div className="my-activity-list">
     {activityRows.length?activityRows.map(row=><article className="my-activity-row" key={row.id}><p>{row.text}</p>{row.accepted&&<span className="my-accepted-badge">{t(isLocal?'myPage.acceptedAnswer':'myPage.acceptedQuestion')}</span>}</article>):<p className="my-activity-empty">{t('myPage.emptyActivity')}</p>}
    </div>
   </section>
    <Link to="/my/language" className="my-language-card"><strong>{t('myPage.translationLanguage')}</strong><span>{languageNames[session.language]}<img src={my01ChevronRightIcon} alt=""/></span></Link>
  </div>
 </main>;
}
function MyLanguageSettingsPage({language,onLanguageChange}:{language:Language;onLanguageChange:(language:Language)=>void}){
  const {t}=useTranslation();
  const [pickerOpen,setPickerOpen]=useState(false);
  useEffect(()=>{
   if(!pickerOpen)return;
   const closeOnEscape=(event:KeyboardEvent)=>{if(event.key==='Escape')setPickerOpen(false)};
   window.addEventListener('keydown',closeOnEscape);
   return()=>window.removeEventListener('keydown',closeOnEscape);
  },[pickerOpen]);
  return <main className="my03-page">
   <div className="my-status-bar" aria-hidden="true">
    <strong>9:41</strong>
    <span className="my-status-icons"><span className="my-signal"><i/><i/><i/><i/></span><span className="my-battery"><i/></span></span>
   </div>
   <div className="my03-scroll">
    <header className="my03-topbar">
     <Link to="/my" className="my03-back" aria-label={t('myPage.backToMy')}><img src={my03BackIcon} alt=""/></Link>
    </header>
    <section className="my03-title"><h1>{t('myPage.settingsTitle')}</h1></section>
    <section className="my03-language-section">
     <button type="button" className="my03-language-row" onClick={()=>setPickerOpen(true)} aria-haspopup="dialog" aria-expanded={pickerOpen} aria-label={`${t('myPage.translationLanguage')}: ${languageNames[language]}`}>
      <strong>{t('myPage.translationLanguage')}</strong>
      <span>{languageNames[language]}</span>
      <img src={my03ChevronRightIcon} alt=""/>
     </button>
     <div className="my03-language-note">
      <p>{t('myPage.translationNoticeFirst')}<br/>{t('myPage.translationNoticeSecond')}</p>
     </div>
    </section>
    <div className="my03-divider" aria-hidden="true"/>
   </div>
   <div className="my03-home-indicator" aria-hidden="true"/>
   {pickerOpen&&<div className="my03-picker-shade" onClick={()=>setPickerOpen(false)}>
    <section className="my03-picker" role="dialog" aria-modal="true" aria-labelledby="my03-picker-title" onClick={event=>event.stopPropagation()}>
     <header className="my03-picker-header">
      <h2 id="my03-picker-title">{t('myPage.chooseLanguage')}</h2>
      <button type="button" className="my03-picker-close" aria-label={t('myPage.closeLanguageSelector')} onClick={()=>setPickerOpen(false)}><X size={20}/></button>
     </header>
     <div className="my03-language-options" role="radiogroup" aria-label={t('myPage.translationLanguage')}>
      {myLanguageOptions.map(option=><button type="button" role="radio" aria-checked={language===option} className={`my03-language-option${language===option?' selected':''}`} key={option} onClick={()=>{onLanguageChange(option);setPickerOpen(false)}}>
       <span>{languageNames[option]}</span><span className="my03-radio" aria-hidden="true"/>
      </button>)}
     </div>
    </section>
   </div>}
  </main>;
}
function MyActivityPage({session,questions}:{session:Session;questions:Question[]}){
 const {t}=useTranslation();
 const userName=identity(session);
 const activity=getMyActivity(questions,userName);
 const [activeTab,setActiveTab]=useState<'questions'|'answers'>(session.role==='local'?'answers':'questions');
 const [answeredOnly,setAnsweredOnly]=useState(false);
 const activeItems=activity[activeTab];
 const visibleItems=activeTab==='questions'&&answeredOnly?activeItems.filter(question=>question.answers.length>0):activeItems;
 const showFilter=activeTab==='questions'&&activeItems.length>0;
 const filterEmpty=activeItems.length>0&&visibleItems.length===0;

 return <main className="my02-page">
  <Qa03StatusBar/>
  <div className="my02-scroll">
   <header className="my02-topbar">
    <Link to="/my" className="my02-back" aria-label={t('qa02.back')}><img src={on02BackIcon} alt=""/></Link>
    <h1>{t('myActivity.title')}</h1>
    <span className="my02-header-placeholder" aria-hidden="true"/>
   </header>
   <div className="my02-tabs" role="tablist" aria-label={t('myActivity.title')}>
    {(['questions','answers'] as const).map(tab=><button type="button" role="tab" aria-selected={activeTab===tab} className={`my02-tab${activeTab===tab?' active':''}`} key={tab} onClick={()=>{setActiveTab(tab);setAnsweredOnly(false)}}><span>{t(`myActivity.tabs.${tab}`)}</span><strong>{activity[tab].length}</strong></button>)}
   </div>
   {showFilter&&<div className="my02-filter"><button type="button" className="qa01-completed-filter" aria-pressed={answeredOnly} onClick={()=>setAnsweredOnly(value=>!value)}><span className={`qa01-checkbox${answeredOnly?' selected':''}`}><img src={qa01CheckIcon} alt=""/></span><span>{t('myActivity.answeredOnly')}</span></button></div>}
   {visibleItems.length>0
    ?<section className="my02-list">{visibleItems.map(question=><MyActivityQuestionCard key={question.id} question={question} role={session.role} accepted={activeTab==='answers'?question.answers.some(answer=>answer.id===question.acceptedId&&answer.author?.trim()===userName.trim()):question.acceptedId!==undefined}/>)}</section>
    :filterEmpty
     ?<p className="my02-filter-empty">{t('qa01.empty.completed')}</p>
     :<MyActivityEmpty tab={activeTab}/>}
  </div>
  <Qa03HomeIndicator/>
 </main>;
}
function MyActivityQuestionCard({question,role,accepted}:{question:Question;role:Role;accepted:boolean}){
 const {t}=useTranslation();
 const categoryKeys:Record<string,string>={'학사':'qa01.categories.academic','생활':'qa01.categories.life','수강신청':'qa01.categories.courseRegistration'};
 const category=categoryKeys[question.category]?t(categoryKeys[question.category]):question.category;
 const timeParts=question.createdAt.match(/^(\d+)(분|시간|일) 전$/);
 const createdAt=timeParts?t(`qa01.time.${timeParts[2]==='분'?'minutesAgo':timeParts[2]==='시간'?'hoursAgo':'daysAgo'}`,{count:Number(timeParts[1])}):question.createdAt==='어제'?t('qa01.time.yesterday'):question.createdAt==='방금 전'?t('qa01.time.justNow'):question.createdAt;

 return <Link to={`/qna/${question.id}`} className="qa01-card my02-card">
  <div className="qa01-card-tags"><span className="qa01-tag">{category}</span><span className="qa01-translation-tag"><img src={qa01SparkIcon} alt=""/><span>{t('qa01.card.aiTranslation')}</span></span><span className="my02-tag-spacer"/>{accepted&&<span className="my02-accepted-tag">{t('myActivity.accepted')}</span>}</div>
  <h2 className="qa01-question-title"><span>{t('myActivity.questionPrefix')}</span> {role==='local'?question.translation:question.title}</h2>
  <div className="qa01-card-info my02-card-info"><span>{category} · {createdAt} · {t('myActivity.answerCount',{count:question.answers.length})}</span></div>
 </Link>;
}
function MyActivityEmpty({tab}:{tab:'questions'|'answers'}){
 const {t}=useTranslation();
 const isQuestionTab=tab==='questions';
 return <section className="my02-empty-state">
  <img className="my02-empty-mascot" src={qa01MascotSad} alt=""/>
  <div className="my02-empty-spacer" aria-hidden="true"/>
  <h2>{t(isQuestionTab?'myActivity.emptyQuestionsTitle':'myActivity.emptyAnswersTitle')}</h2>
  <p>{t(isQuestionTab?'myActivity.emptyQuestionsDescription':'myActivity.emptyAnswersDescription')}</p>
  <div className="my02-empty-spacer" aria-hidden="true"/>
  <Link to={isQuestionTab?'/qna/new':'/qna'} className="my02-empty-action">{t(isQuestionTab?'myActivity.askQuestion':'myActivity.browseQuestions')}</Link>
 </section>;
}
function Empty({text,description='다른 내용을 확인해 보세요.'}:{text:string;description?:string}){return <div className="empty"><BookOpen size={30}/><strong>{text}</strong><p>{description}</p></div>}
export default App;
