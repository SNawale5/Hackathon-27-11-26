import { useRef, type UIEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { DetectedEntity } from '../engine/detectionEngine.ts';
import type { RedactedSegment, RedactionMode } from '../engine/redactionEngine.ts';

interface DiffViewerProps {
  rawText: string;
  sourceEntities: DetectedEntity[];
  sanitizedSegments: RedactedSegment[];
  mode: RedactionMode;
  isCsvMode: boolean;
}

interface LineChunk {
  text: string;
  entity?: DetectedEntity;
  isRedacted?: boolean;
}

function splitSourceIntoLines(
  text: string,
  entities: DetectedEntity[]
): LineChunk[][] {
  if (!text) return [[]];
  const lines: LineChunk[][] = [[]];
  let entityIdx = 0;
  let pos = 0;

  const rawLines = text.split('\n');
  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const lineText = rawLines[lineIdx];
    const lineStart = pos;
    const lineEnd = pos + lineText.length;
    const chunks: LineChunk[] = [];
    let cursor = lineStart;

    while (entityIdx < entities.length && entities[entityIdx].end <= lineStart) {
      entityIdx += 1;
    }

    let scanIdx = entityIdx;
    while (scanIdx < entities.length && entities[scanIdx].start < lineEnd) {
      const ent = entities[scanIdx];
      const segStart = Math.max(ent.start, lineStart);
      const segEnd = Math.min(ent.end, lineEnd);

      if (segStart > cursor) {
        chunks.push({ text: text.slice(cursor, segStart) });
      }
      if (segEnd > segStart) {
        chunks.push({ text: text.slice(segStart, segEnd), entity: ent });
      }
      cursor = segEnd;
      if (ent.end <= lineEnd) {
        scanIdx += 1;
      } else {
        break;
      }
    }

    if (cursor < lineEnd) {
      chunks.push({ text: text.slice(cursor, lineEnd) });
    }
    if (chunks.length === 0) {
      chunks.push({ text: '' });
    }
    lines[lineIdx] = chunks;
    pos = lineEnd + 1;
  }

  return lines;
}

function splitSegmentsIntoLines(segments: RedactedSegment[]): LineChunk[][] {
  if (segments.length === 0) return [[]];
  const lines: LineChunk[][] = [[]];
  for (const seg of segments) {
    const parts = seg.text.split('\n');
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) lines.push([]);
      if (parts[i].length > 0) {
        lines[lines.length - 1].push({
          text: parts[i],
          entity: seg.entity,
          isRedacted: seg.isRedacted
        });
      }
    }
  }
  return lines;
}

export function DiffViewer({
  rawText,
  sourceEntities,
  sanitizedSegments,
  mode,
  isCsvMode
}: DiffViewerProps) {
  const { t } = useTranslation();
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef<'left' | 'right' | null>(null);

  const inspectedLines = splitSourceIntoLines(rawText, sourceEntities);
  const sanitizedLines = splitSegmentsIntoLines(sanitizedSegments);

  const handleLeftScroll = (e: UIEvent<HTMLDivElement>) => {
    if (syncingRef.current === 'right') {
      syncingRef.current = null;
      return;
    }
    if (rightRef.current) {
      syncingRef.current = 'left';
      rightRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleRightScroll = (e: UIEvent<HTMLDivElement>) => {
    if (syncingRef.current === 'left') {
      syncingRef.current = null;
      return;
    }
    if (leftRef.current) {
      syncingRef.current = 'right';
      leftRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const renderOutputToken = (chunk: LineChunk, key: string) => {
    if (!chunk.isRedacted) return <span key={key}>{chunk.text}</span>;

    if (mode === 'REHYDRATE') {
      return (
        <span
          key={key}
          className="inline-block px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-[#16A37A]/40 font-semibold text-xs"
        >
          {chunk.text}
        </span>
      );
    }

    if (mode === 'FULL') {
      return (
        <span
          key={key}
          className="inline-block px-1.5 py-0.5 rounded bg-[#24164F] text-white font-semibold text-xs"
        >
          {chunk.text}
        </span>
      );
    }

    if (mode === 'PARTIAL') {
      return (
        <span
          key={key}
          className="inline-block px-1.5 py-0.5 rounded bg-[#F3EFFF] text-[#49318E] border-b-2 border-[#7950D9] font-medium text-xs"
        >
          {chunk.text}
        </span>
      );
    }

    return (
      <span
        key={key}
        className="inline-block px-1.5 py-0.5 rounded bg-[#E9DFFF] text-[#49318E] border border-[#7950D9]/50 font-semibold text-xs"
      >
        {chunk.text}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Left: Original Text with Highlights */}
      <article className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] shadow-xs overflow-hidden flex flex-col">
        <div className="px-4 py-3 bg-[var(--bg-secondary)]/70 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-main)]">
              {t('sanitizer.originalTitle')}
            </h3>
            {isCsvMode && (
              <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#065F46] font-mono text-[10px] font-semibold">
                {t('sanitizer.csvBadge')}
              </span>
            )}
          </div>
          <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
            {sourceEntities.length} {t('sanitizer.highlightedSuffix')}
          </span>
        </div>

        <div
          ref={leftRef}
          onScroll={handleLeftScroll}
          className="h-[320px] overflow-auto p-3 font-mono text-[13px] leading-6 bg-[var(--bg-card)]"
          aria-label={t('sanitizer.originalTitle')}
        >
          {!rawText ? (
            <div className="h-full flex items-center justify-center text-center text-xs font-sans text-[var(--text-secondary)] px-6">
              {t('sanitizer.emptyOriginal')}
            </div>
          ) : (
            inspectedLines.map((chunks, lineIdx) => (
              <div key={lineIdx} className="flex hover:bg-[var(--bg-secondary)]/40 rounded">
                <span className="w-9 pr-3 text-right text-[var(--text-secondary)]/60 select-none shrink-0 tabular-nums text-xs leading-6">
                  {lineIdx + 1}
                </span>
                <div className="flex-1 whitespace-pre-wrap break-words text-[var(--text-main)]">
                  {chunks.map((chunk, cIdx) => {
                    if (!chunk.entity) return <span key={cIdx}>{chunk.text}</span>;
                    return (
                      <mark
                        key={cIdx}
                        tabIndex={0}
                        data-type={chunk.entity.type}
                        aria-label={`${chunk.entity.type} (${chunk.entity.validationNote})`}
                        className="privora-mark"
                      >
                        {chunk.text}
                        <span className="privora-mark-tip" aria-hidden="true">
                          {chunk.entity.type} · {chunk.entity.validationNote}
                        </span>
                      </mark>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </article>

      {/* Right: Sanitized Output */}
      <article className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border)] shadow-xs overflow-hidden flex flex-col">
        <div className="px-4 py-3 bg-[var(--bg-secondary)]/70 border-b border-[var(--border)] flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--text-main)]">
            {mode === 'REHYDRATE' ? t('sanitizer.restoredTitle') : t('sanitizer.sanitizedTitle')}
          </h3>
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {t('sanitizer.lineBreaksNote')}
          </span>
        </div>

        <div
          ref={rightRef}
          onScroll={handleRightScroll}
          className="h-[320px] overflow-auto p-3 font-mono text-[13px] leading-6 bg-[var(--bg-card)]"
          aria-label={t('sanitizer.sanitizedTitle')}
        >
          {!rawText ? (
            <div className="h-full flex items-center justify-center text-center text-xs font-sans text-[var(--text-secondary)] px-6">
              {t('sanitizer.emptySanitized')}
            </div>
          ) : (
            sanitizedLines.map((chunks, lineIdx) => (
              <div key={lineIdx} className="flex hover:bg-[var(--bg-secondary)]/40 rounded">
                <span className="w-9 pr-3 text-right text-[var(--text-secondary)]/60 select-none shrink-0 tabular-nums text-xs leading-6">
                  {lineIdx + 1}
                </span>
                <div className="flex-1 whitespace-pre-wrap break-words text-[var(--text-main)]">
                  {chunks.length === 0 ? (
                    <span>&nbsp;</span>
                  ) : (
                    chunks.map((chunk, cIdx) => renderOutputToken(chunk, `${lineIdx}-${cIdx}`))
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </article>
    </div>
  );
}
