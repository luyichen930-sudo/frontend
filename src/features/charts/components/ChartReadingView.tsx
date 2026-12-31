// src/features/charts/components/ChartReadingView.tsx
// What a person sees while a picture of a chart is being read: the picture they chose, a plain
// timer, and what the reading will make, each marked waiting or ready. It is only a view of the
// state; the reading itself (and its announcements) lives in ChartImageUploadPanel.
import { useEffect, useState } from "react";

export type ReadPhase = "waiting" | "reading" | "done" | "failed";

export interface ReadingOutputs {
  /** Which results exist now, so each can be linked once it is ready. */
  table: boolean;
  visual: boolean;
  navigable: boolean;
  audio: boolean;
}

interface Props {
  file: File | null;
  phase: ReadPhase;
  rows?: number;
  columns?: number;
  outputs: ReadingOutputs;
}

/** Whole seconds since `active` last became true. Not a live region: nothing here is announced. */
function useElapsedSeconds(active: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return;
    setSeconds(0);
    const started = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return seconds;
}

function usePictureUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file || typeof URL.createObjectURL !== "function") {
      setUrl(null);
      return;
    }
    const made = URL.createObjectURL(file);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [file]);
  return url;
}

const RESULTS: { key: keyof ReadingOutputs; label: string; href: string }[] = [
  { key: "table", label: "Data table", href: "#chart-data-heading" },
  { key: "visual", label: "Visual chart", href: "#visual-chart-heading" },
  { key: "navigable", label: "Navigable chart", href: "#navigable-chart-heading" },
  { key: "audio", label: "Audio", href: "#chart-audio" },
];

export function ChartReadingView({ file, phase, rows = 0, columns = 0, outputs }: Props) {
  const url = usePictureUrl(file);
  const seconds = useElapsedSeconds(phase === "reading");

  const summary = {
    waiting: "Choose how this picture may be read, below. Nothing is sent until you do.",
    reading: "Reading your chart. This can take a few seconds.",
    done: `Read ${rows} ${rows === 1 ? "row" : "rows"} and ${columns} ${columns === 1 ? "column" : "columns"}. Check them against your picture.`,
    failed: "The chart could not be read. The reason is below. You can try again or use a CSV instead.",
  }[phase];

  return (
    <section className="card charts-reading" aria-labelledby="charts-reading-heading">
      <h2 id="charts-reading-heading">Your chart picture</h2>
      {url && file && (
        <img className="charts-reading__picture" src={url} alt={`The chart picture you chose: ${file.name}`} />
      )}
      {/* Not a live region: the panel below announces the start and the outcome once. */}
      <p className="charts-reading__summary">
        {summary}
        {phase === "reading" && (
          <>
            {" "}
            <span aria-hidden="true" className="charts-reading__timer">
              {seconds} s
            </span>
          </>
        )}
      </p>

      <h3>What this makes</h3>
      <ul className="charts-reading__results">
        {RESULTS.map(({ key, label, href }) => (
          <li key={key}>
            {phase === "done" && outputs[key] ? (
              <>
                <a href={href}>{label}</a> <span>ready</span>
              </>
            ) : (
              <>
                {label} <span>{phase === "failed" ? "not made" : "waiting for the reading"}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
