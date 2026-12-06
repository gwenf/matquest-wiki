/**
 * Which files in a data/ folder are bundled.
 *
 * `*.draft.json` is the review gate: a draft sits next to the real content, in
 * the same shape, and is skipped by the build until someone approves it by
 * renaming it to plain `.json`.
 */
export const isDraftFile = (name) => name.endsWith('.draft.json')
export const isContentFile = (name) => name.endsWith('.json') && !isDraftFile(name)
