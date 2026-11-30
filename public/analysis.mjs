// Transparent, deterministic evidence extraction. No candidate ranking or prediction.
const skills = [
 ['React',['React.js','ReactJS','React'],'UI components and state management','component design and state management','componentes de interfaz y manejo de estado'],
 ['TypeScript',['TypeScript'],'typed JavaScript','type safety and handling uncertain data','JavaScript con tipos'],
 ['JavaScript',['JavaScript','ECMAScript'],'web programming language','asynchronous code and error handling','lenguaje de programación web'],
 ['Node.js',['Node.js','NodeJS','Node JS'],'server-side JavaScript runtime','API design and asynchronous processing','entorno JavaScript del servidor'],
 ['Next.js',['Next.js','NextJS','Next JS'],'React web framework','server and client rendering decisions','framework web de React'],
 ['PostgreSQL',['PostgreSQL','Postgres'],'relational database','query design, indexes and transactions','base de datos relacional'],
 ['SQL',['SQL'],'database query language','query optimization and data modeling','lenguaje de consultas de datos'],
 ['MySQL',['MySQL','MariaDB'],'relational database','data modeling and query performance','base de datos relacional'],
 ['MongoDB',['MongoDB','Mongo'],'document database','schema choices and indexes','base de datos documental'],
 ['AWS',['AWS','Amazon Web Services'],'cloud infrastructure','services, deployments and monitoring','infraestructura en la nube'],
 ['Docker',['Docker'],'container packaging','container builds and production deployment','empaquetado de contenedores'],
 ['Kubernetes',['Kubernetes','K8s'],'container orchestration','deployment, scaling and incident handling','orquestación de contenedores'],
 ['Python',['Python'],'general-purpose programming language','application design and testing','lenguaje de programación general'],
 ['Java',['Java'],'general-purpose programming language','service design and error handling','lenguaje de programación general'],
 ['C#',['C#','C Sharp'],'general-purpose programming language','application architecture and testing','lenguaje de programación general'],
 ['.NET',['.NET','dotnet','ASP.NET'],'application framework','API architecture and dependency injection','framework de aplicaciones'],
 ['PHP',['PHP'],'server-side language','API design and security','lenguaje del servidor'],
 ['Laravel',['Laravel'],'PHP web framework','routing, database access and testing','framework web de PHP'],
 ['Go',['Golang','Go language','Go programming','Go'],'compiled programming language','concurrency and service design','lenguaje de programación compilado'],
 ['Rust',['Rust'],'systems programming language','ownership and error handling','lenguaje de programación de sistemas'],
 ['Ruby',['Ruby','Ruby on Rails','Rails'],'web development ecosystem','application design and testing','ecosistema de desarrollo web'],
 ['Vue',['Vue.js','VueJS','Vue'],'UI framework','component design and reactivity','framework de interfaces'],
 ['Angular',['Angular'],'UI framework','component architecture and dependency injection','framework de interfaces'],
 ['React Native',['React Native'],'mobile app framework','native integrations and release process','framework de aplicaciones móviles'],
 ['Flutter',['Flutter'],'cross-platform app framework','UI and platform integrations','framework multiplataforma'],
 ['GraphQL',['GraphQL'],'API query language','schema design and authorization','lenguaje de consultas de API'],
 ['REST APIs',['REST APIs','REST API','RESTful','REST'],'HTTP API style','endpoint design, validation and authentication','estilo de API HTTP'],
 ['Git',['Git'],'version control','branching and code review','control de versiones'],
 ['CI/CD',['CI/CD','CI-CD','continuous integration','continuous delivery','GitHub Actions'],'automated build and delivery','testing, release pipelines and rollback','automatización de integración y despliegue'],
 ['Testing',['automated testing','unit testing','integration testing','Playwright','Cypress','Vitest','Jest','testing','pruebas automatizadas'],'software quality checks','test boundaries and regressions','pruebas de calidad de software'],
 ['Azure',['Azure'],'cloud infrastructure','deployment and monitoring','infraestructura en la nube'],
 ['GCP',['GCP','Google Cloud'],'cloud infrastructure','deployment and monitoring','infraestructura en la nube'],
 ['Redis',['Redis'],'in-memory data store','caching and invalidation','almacenamiento en memoria'],
 ['Terraform',['Terraform'],'infrastructure as code','state and safe infrastructure changes','infraestructura como código'],
 ['RAG',['RAG','retrieval augmented generation','retrieval-augmented generation'],'retrieval-backed generation','retrieval quality and grounding','generación con recuperación de datos'],
 ['LLMs',['LLMs','LLM','large language models','LangGraph','Bedrock'],'language-model integration','structured outputs, evaluation and reliability','integración de modelos de lenguaje'],
 ['HTML',['HTML','HTML5'],'web markup','semantic structure and accessibility','estructura de páginas web'],
 ['CSS',['CSS','CSS3','Tailwind CSS','Tailwind'],'web styling','responsive design and accessibility','estilos web'],
 ['Microservices',['microservices','microservicios'],'distributed service architecture','service boundaries and failure handling','arquitectura de servicios distribuidos'],
 ['Linux',['Linux'],'operating system','deployment and troubleshooting','sistema operativo'],
 ['Kafka',['Kafka'],'event streaming platform','delivery guarantees and consumer failures','plataforma de eventos'],
 ['Elasticsearch',['Elasticsearch','OpenSearch'],'search engine','indexing and query relevance','motor de búsqueda'],
 ['Security',['application security','OWASP','seguridad de aplicaciones'],'application protection','authorization, validation and secrets','protección de aplicaciones']
];
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const pattern=a=>new RegExp('(?:^|[^\\p{L}\\p{N}_])('+a.map(escapeRE).sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}\\p{N}_])','iu');
const split=t=>String(t??'').replace(/\r/g,'').split(/\n+|(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚ])/u).map(x=>x.trim()).filter(Boolean);
const negated=(line,match)=>/(?:\bno\b|\bnot\b|\bwithout\b|\bsin\b|\blacks?\b|\bnever\b|\bnunca\b)\s+(?:[\p{L}]+\s+){0,4}$/iu.test(line.slice(0,match.index+ (match[0].length-match[1].length)));
function matchSkill(line,entry){
 const m=line.match(pattern(entry[1])); if(!m) return false;
 if(entry[0]==='React' && /^\s+Native\b/i.test(line.slice(m.index+m[0].length))) return false;
 if(entry[0]==='Go' && m[1].toLowerCase()==='go' && !/\bGo\b/.test(m[1])) return false;
 return !negated(line,m);
}
export function extractRequirements(job){
 const lines=split(job); const result=[]; let priority='unspecified';
 const optional=/\b(preferred|nice to have|desirable|optional|deseable|opcional|plus|nice-to-have)\b/i;
 const required=/\b(required|must have|must-have|requirements|mandatory|requisitos|obligatori[oa]s?|indispensable|requerid[oa]s?)\b/i;
 const map=new Map();
 for(const line of lines){
  const explicit=optional.test(line)?'preferred':required.test(line)?'required':null;
  if(explicit) priority=explicit;
  for(const entry of skills){if(matchSkill(line,entry)){
    const previous=map.get(entry[0]); const next={name:entry[0],priority,source:line};
    if(!previous||priority==='required'&&previous.priority!=='required') map.set(entry[0],next);
  }}
 }
 for(const row of map.values())result.push(row); return result;
}
export function analyze(requirements,resume,lang='en'){
 const lines=split(resume); const es=lang==='es';
 return requirements.map(r=>{
  const skill=skills.find(s=>s[0].toLowerCase()===r.name.toLowerCase())??[r.name,[r.name],es?'Requisito personalizado':'Custom requirement',es?'su experiencia práctica':'hands-on experience', 'Requisito personalizado'];
  const evidence=lines.filter(l=>matchSkill(l,skill)).slice(0,3);
  const question=es?`Cuéntame sobre un proyecto en el que utilizaste ${r.name}. ¿Qué hiciste personalmente, qué decisiones tomaste y cómo comprobaste el resultado?`:`Tell me about a project where you used ${r.name}. What did you personally do, what decisions did you make, and how did you validate the result?`;
  return {...r,evidence,status:evidence.length?'documented':'unknown',explanation:es?skill[4]:skill[2],question,listen:es?'Busca un ejemplo concreto, responsabilidades personales, decisiones técnicas y resultados. Si no hay evidencia, pide contexto; no supongas falta de experiencia.':`Listen for a concrete example involving ${skill[3]}, the candidate’s own responsibilities, trade-offs and results. Ask for context if evidence is missing.`};
 });
}
export const sample={job:'Senior Full Stack Engineer\nRequired: React, TypeScript, Node.js, PostgreSQL, AWS\nPreferred: Docker, CI/CD, GraphQL\nBuild reliable web applications and collaborate with a distributed team.',resume:'Alex Rivera — fictional sample\nFull Stack Engineer\nBuilt a React and TypeScript appointment dashboard for a small operations team.\nImplemented Node.js REST APIs and validation for bookings.\nDesigned PostgreSQL tables and optimized queries using indexes.\nUsed Docker to package the development environment.\nAWS listed under skills; deployment responsibilities not described.'};
