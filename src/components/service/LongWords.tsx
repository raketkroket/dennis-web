import React from 'react';

/**
 * A title in which a long word like "badkamerrenovatie" stays whole where it fits, and is hyphenated
 * where it does not: on a narrow phone, or when the visitor has enlarged the text (.st-long in styles.css).
 */
export default function LongWords({ text }: { text: string }) {
  return text.split(/(\p{L}{5,}renovatie\S*)/iu).map((part, index) => (index % 2 ? <span key={index} className="st-long">{part}</span> : part));
}
