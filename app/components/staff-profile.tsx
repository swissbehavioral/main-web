import type {TeamMember} from '../data/team';
import {T,LocaleLink as Link,useTranslate} from './locale';
import {Container} from './ui/container';
/** Keep the supplied titles in italics without accepting HTML from the editor. */
function Biography({ member }: { member: TeamMember }) {
 const translate = useTranslate();
 const text = translate(member.bio);
 if (!member.works?.length) return <>{text}</>;
 const parts = [];
 let offset = 0;
 for (const title of member.works) {
   const start = text.indexOf(title, offset);
   if (start < 0) continue;
   parts.push(text.slice(offset, start), <cite key={title}>{title}</cite>);
   offset = start + title.length;
 }
 return <>{parts}{text.slice(offset)}</>;
}

export function StaffProfile({member}:{member:TeamMember}) {
 const t=useTranslate();
 return <main id="main-content" className="staff-profile-page">
  <Container>
   <nav className="staff-profile-breadcrumb" aria-label={t('Breadcrumb')}><Link to="/"><T>Home</T></Link><span aria-hidden="true">/</span><Link to="/team"><T>Our Team</T></Link><span aria-hidden="true">/</span><span aria-current="page">{member.name}</span></nav>
   <article className="staff-profile-layout">
    <figure className="staff-profile-portrait"><img src={member.photo} alt={member.name} width="960" height="720" fetchPriority="high" decoding="async"/></figure>
    <div className="staff-profile-copy"><p className="staff-profile-role"><T>{member.role}</T></p><h1>{member.name}</h1><p className="staff-profile-credentials">{member.credentials}</p>
     {member.licenseNumber?<p>{member.licenseNumber}</p>:null}
     <div className="staff-profile-biography"><h2><T>Biography</T></h2><p><Biography member={member} /></p></div>
     <Link className="staff-profile-back" to="/team"><span aria-hidden="true">← </span><T>Back to our team</T></Link>
    </div>
   </article>
  </Container>
 </main>;
}
