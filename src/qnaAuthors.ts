import type {Role} from './data';

export function publicAuthorName(author:{name:string;role:Role}):string{
 if(author.role!=='local')return author.name;
 const name=author.name.trim();
 if(!name){
  console.error('Missing public author name.');
  return name;
 }
 if(/^.[*＊○●•]+.?$/u.test(name))return name;
 return `${Array.from(name)[0]}OO`;
}
