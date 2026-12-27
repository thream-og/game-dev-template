// Entry point. One game is the normal case. Several games show a picker first (variants of a core, see the process document in docs/).
import { startFrame } from './frame/frame';
import { game } from './game';

startFrame([game]);
