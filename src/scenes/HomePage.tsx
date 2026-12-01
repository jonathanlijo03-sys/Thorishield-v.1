import React, { useEffect } from 'react';
import {
  SCRIPT,
  type ScriptAct01,
  type ScriptAct02,
  type ScriptAct03,
  type ScriptAct04,
  type ScriptAct05,
  type ScriptAct06,
  type ScriptAct07,
  type ScriptAct08,
  type ScriptAct09,
  type ScriptAct10,
  type ScriptAct11,
} from '../content/loadScript';
import { ACT_RANGES, getActFromProgress } from '../lib/scrollTimeline';
import { useExhibitStore } from '../state/useExhibitStore';
import { Act01Hero, Act02OpenItUp, Act03WhyNotWater, ExhibitFootnote } from './acts/Act01To03';
import { Act04SplitAtom } from './acts/Act04SplitAtom';
import { Act05FollowHeat, Act06ThoriumFuel, Act07SelfRegulation } from './acts/Act05To07';
import { Act08CutPower } from './acts/Act08CutPower';
import { Act09AlloySkin, Act10HonestPart, Act11History, OutroSection } from './acts/Act09To11AndOutro';

export function HomePage() {
  const setScrollState = useExhibitStore((s) => s.setScrollState);

  useEffect(() => {
    let raf = 0;
    const syncScroll = () => {
      raf = 0;
      const y = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

      let mappedProgress = Math.min(1, Math.max(0, y / maxScroll));
      for (let i = 0; i < ACT_RANGES.length; i++) {
        const range = ACT_RANGES[i]!;
        const el = document.getElementById(range.id);
        if (!el) continue;
        const startY = el.offsetTop;
        const nextRange = ACT_RANGES[i + 1];
        const nextEl = nextRange ? document.getElementById(nextRange.id) : null;
        const endY = nextEl ? nextEl.offsetTop : maxScroll;
        if (y >= startY && (y < endY || i === ACT_RANGES.length - 1)) {
          const spanPx = Math.max(1, endY - startY);
          const local = Math.min(1, Math.max(0, (y - startY) / spanPx));
          mappedProgress = range.start + (range.end - range.start) * local;
          break;
        }
      }

      const { actIndex, tourPart } = getActFromProgress(mappedProgress);
      setScrollState(mappedProgress, actIndex, tourPart);
    };

    const onScroll = () => {
      if (!raf) {
        raf = window.requestAnimationFrame(syncScroll);
      }
    };

    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [setScrollState]);

  const acts = SCRIPT.acts;

  return (
    <main id="main-content" className="scroll-track">
      <Act01Hero act={acts[0] as ScriptAct01} />
      <Act02OpenItUp act={acts[1] as ScriptAct02} />
      <Act03WhyNotWater act={acts[2] as ScriptAct03} />
      <Act04SplitAtom act={acts[3] as ScriptAct04} />
      <Act05FollowHeat act={acts[4] as ScriptAct05} />
      <Act06ThoriumFuel act={acts[5] as ScriptAct06} />
      <Act07SelfRegulation act={acts[6] as ScriptAct07} />
      <Act08CutPower act={acts[7] as ScriptAct08} />
      <Act09AlloySkin act={acts[8] as ScriptAct09} />
      <Act10HonestPart act={acts[9] as ScriptAct10} />
      <Act11History act={acts[10] as ScriptAct11} />
      <OutroSection />
      <ExhibitFootnote />
    </main>
  );
}
