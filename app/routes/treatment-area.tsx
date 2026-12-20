import {data} from 'react-router';
import {getPublishedContent} from '../lib/content.server';
import {ContractPage} from '../components/contract-page';
import {contentMeta} from '../lib/content-meta';
import {localizedMeta} from '../lib/locale';
import {treatmentAreas} from '../data/care';
import { careTopics } from "../data/care-topics";
import type {Route} from './+types/treatment-area';
export async function loader({params}:Route.LoaderArgs){
 if (![...treatmentAreas, ...careTopics].some(area => area.slug === params.area))
   throw data('Page not found', {status:404});
 const doc=await getPublishedContent('/what-we-treat/'+params.area);
 if(!doc||doc.kind!=='page')throw data('Page not found',{status:404});
 return {doc};
}
export function meta({loaderData,matches}:Route.MetaArgs){return localizedMeta(contentMeta(loaderData?.doc),matches);}
export default function TreatmentArea({loaderData}:Route.ComponentProps){return <ContractPage doc={loaderData.doc}/>;}
