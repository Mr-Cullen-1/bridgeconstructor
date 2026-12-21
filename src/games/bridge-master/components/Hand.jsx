// A pointing hand. Its fingertip is at (22, 2) in the 46 x 58 box.
export default function Hand({ className = "tour-hand-art", width = 46, height = 58 }) {
  return (
    <svg className={className} width={width} height={height} viewBox="0 0 46 58" aria-hidden="true" focusable="false">
      <path
        d="M16 8a6 6 0 0 1 12 0v18l9.5-2.6a5 5 0 0 1 6 5.3l-1.4 15.6A12 12 0 0 1 30.2 55H23a12 12 0 0 1-9.6-4.8L5.4 39.5a4.6 4.6 0 0 1 7-5.8L16 38Z"
        fill="#fff"
        stroke="#192258"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M22 29v6m6-7v6m6-7v5" stroke="#8c9aca" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M16 46Q29 41 43 46L42 54Q31 59 18 55Z" fill="#396cf4" stroke="#192258" strokeWidth="3" />
      <path d="M19 48Q30 45 40 48" fill="none" stroke="#b3eaff" strokeWidth="2.5" />
    </svg>
  );
}
