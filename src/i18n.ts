import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import {supportedLanguages,type Language} from './data';
import en from './locales/en.json';
import ko from './locales/ko.json';
import mn from './locales/mn.json';
import zh from './locales/zh.json';

const languageStorageKey='sungshin-guide-language';
const storedLanguage=localStorage.getItem(languageStorageKey);
const initialLanguage=supportedLanguages.find(language=>language===storedLanguage)??'ko';

document.documentElement.lang=initialLanguage;

i18n.on('languageChanged',language=>{
 const selectedLanguage:Language=supportedLanguages.find(option=>option===language)??'ko';
 document.documentElement.lang=selectedLanguage;
 localStorage.setItem(languageStorageKey,selectedLanguage);
});

void i18n.use(initReactI18next).init({
 resources:{
  ko:{translation:ko},
  en:{translation:en},
  zh:{translation:zh},
  mn:{translation:mn}
 },
 lng:initialLanguage,
 fallbackLng:'ko',
 supportedLngs:supportedLanguages,
 interpolation:{escapeValue:false},
 react:{useSuspense:false}
});

export default i18n;
