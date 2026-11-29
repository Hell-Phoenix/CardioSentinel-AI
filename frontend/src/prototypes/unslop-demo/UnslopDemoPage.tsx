import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CurrentBaselineViews } from '@/prototypes/unslop-demo/CurrentBaselineViews';
import {
  DEMO_SCREENS,
  DEMO_VARIANTS,
  type DemoScreenId,
} from '@/prototypes/unslop-demo/demoData';
import { UnsloppedViews } from '@/prototypes/unslop-demo/UnsloppedViews';
import '@/prototypes/unslop-demo/unslop-demo.css';

function readInitialVariantIndex(): number {
  const param = Number.parseInt(new URLSearchParams(window.location.search).get('v') ?? '', 10);
  if (Number.isFinite(param) && param >= 1 && param <= DEMO_VARIANTS.length) {
    return param - 1;
  }
  return 1; // Default to Unslopped so landing opens cleanly, or user can press 1 for Current
}

function readInitialScreen(): DemoScreenId {
  const s = new URLSearchParams(window.location.search).get('screen');
  if (s === 'landing' || s === 'overview' || s === 'personal') return s;
  return 'landing';
}

export function UnslopDemoPage() {
  const [activeIdx, setActiveIdx] = useState<number>(() => readInitialVariantIndex());
  const [screen, setScreen] = useState<DemoScreenId>(() => readInitialScreen());
  const [replayCount, setReplayCount] = useState(0);

  const pickerRef = useRef<HTMLElement | null>(null);
  const highlightRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const syncUrl = useCallback((nextIdx: number, nextScreen: DemoScreenId) => {
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(nextIdx + 1));
    url.searchParams.set('screen', nextScreen);
    window.history.replaceState(null, '', url);
  }, []);

  const selectVariant = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= DEMO_VARIANTS.length) return;
      setActiveIdx(nextIdx);
      syncUrl(nextIdx, screen);
    },
    [screen, syncUrl],
  );

  const selectScreen = useCallback(
    (nextScreen: DemoScreenId) => {
      setScreen(nextScreen);
      syncUrl(activeIdx, nextScreen);
    },
    [activeIdx, syncUrl],
  );

  const triggerReplay = useCallback(() => {
    setReplayCount((c) => c + 1);
  }, []);

  const moveHighlight = useCallback(() => {
    const highlight = highlightRef.current;
    const activeButton = itemRefs.current[activeIdx];
    if (!highlight || !activeButton) return;
    highlight.style.width = `${activeButton.offsetWidth}px`;
    highlight.style.transform = `translateX(${activeButton.offsetLeft}px)`;
  }, [activeIdx]);

  useLayoutEffect(() => {
    moveHighlight();
  }, [moveHighlight]);

  useEffect(() => {
    syncUrl(activeIdx, screen);
    window.addEventListener('resize', moveHighlight);
    return () => window.removeEventListener('resize', moveHighlight);
  }, [activeIdx, screen, moveHighlight, syncUrl]);

  // Enable slide transition only after first paint (PICKER.md contract)
  useEffect(() => {
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        pickerRef.current?.setAttribute('data-ready', '');
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, []);

  // Keyboard shortcuts: 1-3, ArrowLeft/ArrowRight, R to replay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const num = Number.parseInt(e.key, 10);
      if (num >= 1 && num <= DEMO_VARIANTS.length) {
        selectVariant(num - 1);
      } else if (e.key === 'ArrowRight') {
        selectVariant((activeIdx + 1) % DEMO_VARIANTS.length);
      } else if (e.key === 'ArrowLeft') {
        selectVariant((activeIdx - 1 + DEMO_VARIANTS.length) % DEMO_VARIANTS.length);
      } else if (e.key === 'r' || e.key === 'R') {
        triggerReplay();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeIdx, selectVariant, triggerReplay]);

  const activeVariant = DEMO_VARIANTS[activeIdx] ?? DEMO_VARIANTS[0];

  return (
    <div className="min-h-screen w-full">
      {/* Compact isolated demo context bar (screen switcher across Landing / Overview / Personal) */}
      <div
        role="region"
        aria-label="Demo screen selector"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d0e11] px-4 py-2 text-xs text-neutral-300"
        style={{ minHeight: '52px' }}
      >
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to app</span>
          </Link>
          <span className="hidden text-neutral-600 sm:inline">|</span>
          <span className="hidden font-mono text-[11px] text-neutral-400 sm:inline">
            Screen preview:
          </span>
          <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
            {DEMO_SCREENS.map((s) => {
              const active = screen === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectScreen(s.id)}
                  className={
                    active
                      ? 'cursor-pointer rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium text-white'
                      : 'cursor-pointer rounded-md px-2.5 py-1 text-xs text-neutral-400 transition-colors hover:text-white'
                  }
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden items-center gap-2 font-mono text-[11px] text-neutral-400 md:flex">
          <span>Keys:</span>
          <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-200">
            1
          </kbd>
          <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-200">
            2
          </kbd>
          <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-200">
            3
          </kbd>
          <span>switch variant •</span>
          <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-neutral-200">
            R
          </kbd>
          <span>replay</span>
        </div>
      </div>

      {/* Full-size mounted variant stage (remounted on variant change or R replay) */}
      <div key={`${activeVariant.id}-${screen}-${replayCount}`}>
        {activeVariant.id === 'current' ? (
          <CurrentBaselineViews screen={screen} />
        ) : activeVariant.id === 'unslopped' ? (
          <UnsloppedViews screen={screen} themeVariant="ink" />
        ) : (
          <UnsloppedViews screen={screen} themeVariant="paper" />
        )}
      </div>

      {/* Verbatim PICKER.md bottom pill switcher */}
      <nav ref={pickerRef} className="proto-picker" aria-label="Prototype variants">
        <span ref={highlightRef} className="proto-picker-highlight" aria-hidden="true" />
        {DEMO_VARIANTS.map((variant, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={variant.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              className="proto-picker-item"
              data-active={active ? '' : undefined}
              aria-current={active ? 'true' : undefined}
              onClick={() => selectVariant(idx)}
            >
              {variant.label}
            </button>
          );
        })}
        <span className="proto-picker-divider" aria-hidden="true" />
        <button
          type="button"
          className="proto-picker-item proto-picker-replay"
          aria-label="Replay animation (R)"
          onClick={triggerReplay}
        >
          ↻
        </button>
      </nav>
    </div>
  );
}
