"use client";

import { useLanguage } from "@/src/components/providers/language-provider";
import { blockPuzzleContent } from "@/src/i18n/block-puzzle-content";

export function BlockPuzzleGuide() {
  const { language } = useLanguage();
  const content = blockPuzzleContent[language];

  return (
    <div className="block-puzzle-guide">
      <section className="guide-intro shell" aria-labelledby="block-puzzle-intro">
        <span className="guide-number" aria-hidden="true">01</span>
        <div>
          <h2 id="block-puzzle-intro">{content.introTitle}</h2>
          <p>{content.intro}</p>
        </div>
      </section>
      <section className="guide-section guide-section-tinted" aria-labelledby="block-puzzle-how">
        <div className="shell">
          <span className="guide-number" aria-hidden="true">02</span>
          <h2 id="block-puzzle-how">{content.howTitle}</h2>
          <ol className="rule-grid">
            {content.steps.map((step, index) => (
              <li key={step}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="guide-section shell" aria-labelledby="block-puzzle-controls">
        <span className="guide-number" aria-hidden="true">03</span>
        <h2 id="block-puzzle-controls">{content.controlsTitle}</h2>
        <div className="control-guide-grid">
          {content.guideControls.map((control) => (
            <article key={control.title}>
              <span aria-hidden="true">◆</span>
              <h3>{control.title}</h3>
              <p>{control.body}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
