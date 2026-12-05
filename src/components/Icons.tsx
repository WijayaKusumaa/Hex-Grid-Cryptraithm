
// Small stroke icons — consistent 24px grid, inherit currentColor.
type P = { size?: number };
const base = (size = 20) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const IconGrid  = ({ size }: P) => <svg {...base(size)}><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>;
export const IconHelp  = ({ size }: P) => <svg {...base(size)}><circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/></svg>;
export const IconUndo  = ({ size }: P) => <svg {...base(size)}><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>;
export const IconRedo  = ({ size }: P) => <svg {...base(size)}><path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>;
export const IconCheck = ({ size }: P) => <svg {...base(size)}><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>;
export const IconClose = ({ size }: P) => <svg {...base(size)}><path d="M6 6l12 12M18 6 6 18"/></svg>;
export const IconBulb  = ({ size }: P) => <svg {...base(size)}><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z"/></svg>;
export const IconLock  = ({ size }: P) => <svg {...base(size)}><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>;
export const IconClock = ({ size }: P) => <svg {...base(size)}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>;
export const IconStar  = ({ size = 20 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8L12 2.8Z"/></svg>;
export const IconHex   = ({ size = 20 }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5 20.2 7.2v9.6L12 21.5 3.8 16.8V7.2L12 2.5Z"/></svg>;

