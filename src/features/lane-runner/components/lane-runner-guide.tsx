"use client";

import { useLanguage } from "@/src/components/providers/language-provider";
import { laneRunnerContent } from "@/src/i18n/lane-runner-content";

export function LaneRunnerGuide() {
  const { language } = useLanguage();
  const content = laneRunnerContent[language];

  return (
    <div className="lane-runner-guide">
      <section className="guide-intro shell" aria-labelledby="lane-runner-intro">
        <span className="guide-number" aria-hidden="true">01</span>
        <div>
          <h2 id="lane-runner-intro">{content.introTitle}</h2>
          <p>{content.intro}</p>
        </div>
      </section>
      <section className="guide-section guide-section-tinted" aria-labelledby="lane-runner-how">
        <div className="shell">
          <span className="guide-number" aria-hidden="true">02</span>
          <h2 id="lane-runner-how">{content.howTitle}</h2>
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
      <section className="guide-section shell" aria-labelledby="lane-runner-controls">
        <span className="guide-number" aria-hidden="true">03</span>
        <h2 id="lane-runner-controls">{content.controlsTitle}</h2>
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
