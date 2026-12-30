/** A sprinting figure, drawn with thick round strokes. */
const Runner = ({ className }) => (
  <svg className={className} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="43" cy="10" r="6.5" fill="currentColor" stroke="none" />
    <path d="M37 21 L28 37" strokeWidth="9" />
    <path d="M37 21 L46 29 L55 25" strokeWidth="5.5" />
    <path d="M35 21 L23 20 L17 29" strokeWidth="5.5" />
    <path d="M28 38 L41 43 L37 57" />
    <path d="M27 38 L20 48 L7 47" />
  </svg>
);

export default Runner;
