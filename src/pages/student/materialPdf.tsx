import { pdfLinkFor } from '../../lib/pdfLinks';
import { hasPdf } from '../../lib/lessons';
import React, { useState } from 'react';
import { useApp } from '../../lib/store';
import { Button } from '../../components/UI';
import { pdfAllowed } from '../../lib/domain';
import { askSubscribe } from '../../components/Upsell';
import { tr } from '../../lib/i18n';

export const materialPdf = (s: any): string => pdfLinkFor(s);
/** Is there a PDF at all? (a closed one is shown with a lock) */
export const pdfExists = (s: any): boolean => !!s && (!!s.pdfUrl || !!materialPdf(s) || hasPdf(s.id));

/** Open / download buttons for a lesson PDF; locked for anyone outside their allowed levels. */

export function PdfActions({ s, stop = false, extra = null }: { s: any; stop?: boolean; extra?: React.ReactNode }) {
  const { user, data } = useApp();
  if (!user || !pdfExists(s)) return null;
  const ok = pdfAllowed(user, s, data.levels);
  const st = stop ? { onClick: (e: React.MouseEvent) => e.stopPropagation() } : {};
  if (!ok) return     <Button size="sm" variant="ghost" onClick={(e: any) => { e.stopPropagation(); askSubscribe(s.levelId); }}>🔒 PDF</Button>;
  return <>
    <a className="btn btn-primary btn-sm" href={materialPdf(s)} target="_blank" rel="noreferrer" {...st}>PDF</a>
    {extra}
  </>;
}
