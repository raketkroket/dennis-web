import { useState } from 'react';
import { Download } from 'lucide-react';
import { bufferPhotos } from './bufferPhotos';
import { photoAlt } from '../content/photoAlt';
import { initialMonday, plusDays, type Week } from '../lib/contentWeek';
import { bufferCsv } from '../lib/bufferExport';
import { Notice } from './ui';

const suggested = ['', 'badkamer-48', '', 'badkamer-dennis-4', 'natalie-diemen-2', 'badkamer-dennis-1'];
const channels = 'https://login.buffer.com/signup?cta=bufferSite-pricing-cards-free-1&cycle=year&plan=free&product=buffer';

export default function BufferExport({ week }: { week: Week }) {
  const [images, setImages] = useState<string[]>(() => week.monday === initialMonday ? [...suggested] : Array(6).fill(''));
  const [times, setTimes] = useState<string[]>(['18:30','18:30','','18:30','18:30','11:00']);
  const [error, setError] = useState('');
  const [checked, setChecked] = useState(false);
  const options = [0,1,3,4,5].filter(day => week.approved[day] && !(week.monday === initialMonday && day === 0));
  const rows = options.filter(i => images[i]).map(day => ({day, image: bufferPhotos[images[day]], time: times[day]}));
  function download() {
    try {
      const file = new Blob([bufferCsv(week, rows)], {type:'text/csv;charset=utf-8'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = 'DENRA-Buffer-' + week.monday + '.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Controleer de berichten.'); }
  }
  return <section className="space-y-4 border border-denra-line bg-white p-5">
    <h2 className="font-serif text-2xl">Inplannen met Buffer Free</h2>
    <p className="text-sm leading-6">Koppel in <a className="underline" href={channels} target="_blank" rel="noreferrer">Buffer Free</a> het zakelijke Instagram-account, de Facebook-pagina en TikTok. Kies hieronder alleen goedgekeurde berichten met één foto. Controleer het beeld en de voorgestelde tijd per bericht.</p>
    {!options.length && <p className="bg-denra-limestone p-3 text-sm">Keur een bericht met één foto goed om het hier te zien.</p>}
    {options.map(i => <div key={i} className="flex flex-wrap gap-3 border-t border-denra-line pt-4">
      {images[i] && <a className="shrink-0" href={bufferPhotos[images[i]]} target="_blank" rel="noreferrer">
        <img className="h-32 w-[102px] object-contain" src={bufferPhotos[images[i]]} alt={photoAlt[images[i]].nl}/></a>}
      <div className="min-w-0 flex-1 basis-52 space-y-2 text-sm">
        <p className="font-semibold">{new Date(plusDays(week.monday,i)+'T12:00Z').toLocaleDateString('nl-NL',{weekday:'long',day:'numeric', month:'short',timeZone:'Europe/Amsterdam'})} · {week.posts[i].title}</p>
        <p className="whitespace-pre-line break-words leading-6 text-denra-muted">{week.posts[i].caption}</p>
        <label className="block">Foto voor dit bericht
          <select className="mt-1 block min-h-11 w-full min-w-0 border bg-white px-2 text-base" value={images[i]} onChange={e=>{setChecked(false);setImages(images.map((s,k)=>k===i?e.target.value:s));}}>
            <option value="">Overslaan</option>
            {Object.keys(bufferPhotos).map(key=><option key={key} value={key}>{photoAlt[key].nl}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-3">Tijd in Buffer <input type="time" className="min-h-11 border px-3 text-base" value={times[i]} onChange={e=>{setChecked(false); setTimes(times.map((s,k)=>k===i?e.target.value:s));}}/></label>
      </div>
    </div>)}
    {rows.length > 0 && <>
      <label className="flex gap-3 text-sm leading-6"><input className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>Ik heb de foto's, toestemming, tijden en teksten gecontroleerd.</label>
      <button type="button" className="inline-flex min-h-12 items-center gap-2 bg-denra-ink px-4 py-2 text-sm text-white disabled:opacity-50" onClick={download} disabled={!checked}><Download size={17}/>Buffer CSV downloaden ({rows.length})</button>
    </>}
    {error && <Notice tone="error">{error}</Notice>}
    <p className="text-sm leading-6">Open <a className="underline" href="https://publish.buffer.com/" target="_blank" rel="noreferrer">Buffer</a>. Kies per kanaal Settings → General → Bulk Upload. Controleer de tijdzone Amsterdam en kies <strong>Save as Drafts</strong> om eerst te bekijken. Pas na inplannen in Buffer worden berichten automatisch geplaatst.</p>
    <p className="text-sm leading-6 text-denra-muted">Video’s en carrousels voegt u apart toe in Buffer. De Reel kan naar Instagram en TikTok. Google Bedrijfsprofiel en de blog houdt u apart.</p>
  </section>;
}
