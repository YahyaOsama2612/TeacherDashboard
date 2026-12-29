/* Ready-made comments the teacher taps to describe a student's level quickly. A tap adds the sentence to the comment
   (a second tap takes it out again); the teacher can still type anything around it. They are never added by
   themselves — choosing stars doesn't write a comment. */

export const QUICK_PHRASES = [
  'Understood the lesson well and solved the examples confidently.',
  'Participated actively and asked good questions.',
  'Needs more practice on today\'s topic — please review the lesson.',
  'Makes careless mistakes — needs to read each question carefully.',
  'Was not focused during the session.',
  'Didn\'t finish the previous homework.',
  'Clear improvement compared to the last session.',
  'Needs extra help on this topic — a mistakes session is recommended.',
]

const has = (comment, p) => (comment || '').includes(p)

/** Adds the phrase to the comment, or takes it out when it is already there. */
export const togglePhrase = (comment, p) => {
  const text = comment || ''
  if (has(text, p)) return text.replace(p, '').replace(/\s{2,}/g, ' ').trim()
  return text.trim() ? `${text.trim()} ${p}` : p
}

export default function QuickPhrases({ comment, onChange, name }) {
  return (
    <div className="mt-2" role="group" aria-label={`Ready comments for ${name}`}>
      <p className="text-[11px] font-semibold text-gray-400 mb-1">Tap to add a ready comment — or write your own</p>
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PHRASES.map((p) => {
          const on = has(comment, p)
          return (
            <button key={p} type="button" aria-pressed={on} onClick={() => onChange(togglePhrase(comment, p))}
              className={`text-left text-[11px] leading-snug px-2.5 py-1 rounded-lg border ${on
                ? 'bg-math-red text-white border-math-red'
                : 'bg-white text-gray-600 border-gray-200 hover:border-math-red hover:text-math-red'}`}>
              {on && <i className="fa-solid fa-check mr-1" aria-hidden="true"></i>}{p}
            </button>
          )
        })}
      </div>
    </div>
  )
}
