import React from 'react';
import { Globe2, Languages, Palette, Microscope } from 'lucide-react';

const topics = [
  { name: 'STEM', icon: Microscope, color: 'text-blue-700 bg-blue-100', question: 'Does every kindergartener get to build, experiment and solve problems during the school day?' },
  { name: 'Arts', icon: Palette, color: 'text-rose-700 bg-rose-100', question: 'Which art forms do children try each week, and does instruction continue beyond kindergarten?' },
  { name: 'International Baccalaureate (IB)', icon: Globe2, color: 'text-teal-800 bg-teal-100', question: 'Which grades participate? Can you show us a project from the early grades?' },
  { name: 'World or dual language', icon: Languages, color: 'text-amber-900 bg-amber-100', question: 'Are children learning a language in a separate lesson or using it to learn subjects like math?' },
];

const districts = 32;
const perDistrict = 8;

export function BestInClassPlan() {
  return <figure className="rounded-2xl border overflow-hidden" aria-labelledby="bic-plan">
    <div className="bg-[#092b54] text-white px-3 sm:px-7 py-6">
      <p id="bic-plan" className="text-center text-xs uppercase font-bold tracking-widest text-sky-200">NYC’s goal by 2029</p>
      <div className="mx-auto mt-4 flex max-w-lg items-baseline justify-between text-center font-bold text-3xl sm:text-5xl tabular-nums">
        <p>{districts}<span className="block font-medium text-xs sm:text-base text-slate-200 mt-2">districts</span></p>
        <span className="text-xl sm:text-3xl text-sky-300">×</span>
        <p>{perDistrict}<span className="block font-medium text-xs sm:text-base text-slate-200 mt-2">per district</span></p>
        <span className="text-xl sm:text-3xl text-sky-300">=</span>
        <p className="text-amber-300">{districts*perDistrict}<span className="block font-medium text-xs sm:text-base text-slate-200 mt-2">programs</span></p>
      </div>
      <svg viewBox="0 0 636 188" className="mx-auto my-5 max-w-lg w-full" aria-hidden="true" data-testid="program-groups">
        {Array.from({length:districts}, (_, i) =>
          <g key={i} transform={'translate(' + i%8*80 + ' ' + Math.floor(i/8)*48 + ')'}>
            <rect width="76" height="44" rx="8" fill="#184271"/>
            {Array.from({length:perDistrict}, (_, j)=>
              <circle key={j} cx={14+j%4*16} cy={14+Math.floor(j/4)*16} r="5.5" fill="#60e5cc"/>)}
          </g>)}
      </svg>
      <p className="text-center text-sm text-slate-100">One group per district. Each dot represents a planned program, not a seat.</p>
    </div>
    <figcaption className="px-4 pt-5 sm:px-6">
      <h3 className="text-xl font-bold">Four areas to ask about on a school tour</h3>
      <p className="mt-1 text-sm text-muted-foreground">The eight programs span elementary and middle schools. Don’t assume two in each area.</p>
    </figcaption>
    <ul className="grid sm:grid-cols-2 gap-5 p-4 sm:p-6">{topics.map(({name,icon:Icon,color,question})=>
      <li key={name}>
        <div className="flex items-center gap-2 font-semibold leading-snug">
          <span className={'rounded-full p-2 shrink-0 '+color}><Icon size={20} aria-hidden="true"/></span>
          {name}
        </div>
        <p className="mt-2 text-sm leading-6">{question}</p>
      </li>)}</ul>
  </figure>;
}
