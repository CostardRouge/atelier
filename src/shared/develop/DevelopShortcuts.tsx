import ShortcutsSheet from '../ui/ShortcutsSheet';
import { DEVELOP_SHORTCUTS } from './develop-shortcut-rows';

/**
 * The shortcuts, as a sheet over the editor (`ShortcutsSheet`, the suite's
 * form). Closed by Escape, by its button, or by the same `H` that opened it
 * (the host's key handler).
 *
 * It USED to be a legend along the bottom of the roll editor, under the
 * photograph — six shortcuts as one grey sentence that wrapped to three lines
 * on a narrow screen and was read exactly once. Behind `H` it grew into a
 * manual (53 rows, one group of 28, rows of 37 words) that nobody reads
 * either: the rows and their rules are `develop-shortcut-rows.ts`.
 */
export default function DevelopShortcuts({ onClose }: { onClose: () => void }) {
  return <ShortcutsSheet groups={DEVELOP_SHORTCUTS} onClose={onClose} foot="Keys rest while you type in a field." />;
}
