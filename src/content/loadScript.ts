import rawScript from './script.json';
import rawGlossary from './glossary.json';
import rawSources from './sources.json';

export type ReadingLevel = 'kid' | 'engineer';

export interface HeroStat {
  value: string;
  label: string;
  concept: boolean;
}

export interface PartCard {
  num: string;
  partNo: string;
  name: string;
  kid: string;
  engineer: string;
  spec: string;
  concept: boolean;
}

export interface ScriptAct01 {
  id: 'act-01';
  index: 1;
  title: string;
  vh: number;
  backdropWords: string[];
  kid: string;
  engineer: string;
  stats: HeroStat[];
  cta: string;
}

export interface ScriptAct02 {
  id: 'act-02';
  index: 2;
  title: string;
  vh: number;
  backdropWords: string[];
  kid: string;
  engineer: string;
  cards: PartCard[];
}

export interface ScriptAct03 {
  id: 'act-03';
  index: 3;
  title: string;
  vh: number;
  backdropWords: string[];
  kid: string[];
  engineer: string[];
}

export interface ScriptAct04 {
  id: 'act-04';
  index: 4;
  title: string;
  vh: number;
  backdropWords: string[];
  partA: {
    buttonLabel: string;
    labels: string[];
    kid: string;
    engineer: string;
  };
  partB: {
    modes: Array<{ id: 'fizzles' | 'steady' | 'runaway'; label: string }>;
    stepLabel: string;
    pauseLabel: string;
    kid: string;
    engineer: string;
  };
}

export interface ScriptAct05 {
  id: 'act-05';
  index: 5;
  title: string;
  vh: number;
  backdropWords: string[];
  counterLabel: string;
  scaleBar: string;
  scaleBarConcept: boolean;
  tags: string[];
  kid: string;
  engineer: string;
}

export interface ScriptAct06 {
  id: 'act-06';
  index: 6;
  title: string;
  vh: number;
  backdropWords: string[];
  tokens: string[];
  arrows: string[];
  axisTicks: string[];
  tag: string;
  kid: string;
  engineer: string;
}

export interface ScriptAct07 {
  id: 'act-07';
  index: 7;
  title: string;
  vh: number;
  backdropWords: string[];
  sliderLabel: string;
  chartLabel: string;
  disclaimer: string;
  kid: string;
  engineer: string;
}

export interface ScriptAct08 {
  id: 'act-08';
  index: 8;
  title: string;
  vh: number;
  backdropWords: string[];
  leverLabel: string;
  resetLabel: string;
  stampLabel: string;
  statusLines: string[];
  kid: string;
  engineer: string;
  timingNote: string;
  sidebar: {
    title: string;
    kid: string;
    engineer: string;
    verifyNote: string;
  };
}

export interface ScriptAct09 {
  id: 'act-09';
  index: 9;
  title: string;
  vh: number;
  backdropWords: string[];
  illustrationLabel: string;
  kid: string;
  engineer: string;
  steps: Array<{ num: string; name: string; kid: string; engineer: string }>;
  notes: string[];
}

export interface ScriptAct10 {
  id: 'act-10';
  index: 10;
  title: string;
  vh: number;
  backdropWords: string[];
  columns: Array<{ heading: string; items: string[] }>;
}

export interface ScriptAct11 {
  id: 'act-11';
  index: 11;
  title: string;
  vh: number;
  backdropWords: string[];
  markers: Array<{ year: string; name: string; text: string }>;
}

export type ScriptAct =
  | ScriptAct01
  | ScriptAct02
  | ScriptAct03
  | ScriptAct04
  | ScriptAct05
  | ScriptAct06
  | ScriptAct07
  | ScriptAct08
  | ScriptAct09
  | ScriptAct10
  | ScriptAct11;

export interface ScriptDocument {
  loaderLabel: string;
  footnote: string;
  acts: ScriptAct[];
  outro: {
    vh: number;
    headline: string;
    links: Array<{ label: string; href: string }>;
    footerText: string;
    footerLinkLabel: string;
    footerLinkHref: string;
  };
}

export interface GlossaryEntry {
  term: string;
  pronounce: string;
  kid: string;
  engineer: string;
}

export interface SourcesDocument {
  sources: Array<{ id: string; citation: string }>;
  about: string;
}

export const SCRIPT: ScriptDocument = rawScript as ScriptDocument;
export const GLOSSARY: GlossaryEntry[] = rawGlossary as GlossaryEntry[];
export const SOURCES: SourcesDocument = rawSources as SourcesDocument;
