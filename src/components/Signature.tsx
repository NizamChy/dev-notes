/** Nizam's signature, drawn as pen strokes so it inherits the ink colour and can "write itself" on load. */
const NAME =
  "M12 80C20 62 25 36 30 17C36 40 44 62 52 77C56 56 61 32 67 14C69 9 75 11 76 18" +
  "M70 75C76 73 80 65 83 54C82 63 82 71 89 74C94 67 97 58 100 55C106 56 110 55 115 54" +
  "C109 62 102 70 99 76C105 74 111 74 117 75C122 76 123 87 116 93C108 98 107 86 119 79" +
  "C125 75 130 64 139 56C130 51 119 66 125 74C131 80 139 67 142 56C140 66 141 74 148 74" +
  "C151 67 153 60 155 56C156 63 156 70 156 75C159 61 166 52 169 60C171 66 169 72 169 75" +
  "C172 61 179 52 183 60C185 67 183 73 188 74C200 74 212 66 222 56";
const UNDERLINE = "M28 88C90 81 160 84 230 74";

export default function Signature({ className = "signature" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 100" role="img" aria-label="Nizam">
      <path className="sig-name" d={NAME} pathLength={1} />
      <path className="sig-line" d={UNDERLINE} pathLength={1} />
      <circle className="sig-dot" cx="85" cy="44" r="3" />
    </svg>
  );
}
