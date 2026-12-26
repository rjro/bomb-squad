import { WiresModule } from './WiresModule.js';
import { ButtonModule } from './ButtonModule.js';
import { KeypadModule } from './KeypadModule.js';
import { SimonModule } from './SimonModule.js';
import { MemoryModule } from './MemoryModule.js';
import { MorseModule } from './MorseModule.js';
import { ComplicatedWiresModule } from './ComplicatedWiresModule.js';
import { PasswordModule } from './PasswordModule.js';
import { WireSequencesModule } from './WireSequencesModule.js';
import { MazeModule } from './MazeModule.js';

export const MODULE_CLASSES = {
  wires: WiresModule,
  button: ButtonModule,
  keypad: KeypadModule,
  simon: SimonModule,
  memory: MemoryModule,
  morse: MorseModule,
  complicated_wires: ComplicatedWiresModule,
  password: PasswordModule,
  wire_sequences: WireSequencesModule,
  maze: MazeModule,
};

export function createModule(id, opts) {
  const Cls = MODULE_CLASSES[id];
  if (!Cls) throw new Error(`Unknown module ID: ${id}`);
  return new Cls(opts);
}
