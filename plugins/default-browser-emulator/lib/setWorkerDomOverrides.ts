import { IWorker } from '@stag-org/unblocked-specification/agent/browser/IWorker';
import IBrowserData from '../interfaces/IBrowserData';
import DomOverridesBuilder from './DomOverridesBuilder';

export default function setWorkerDomOverrides(
  domOverrides: DomOverridesBuilder,
  data: IBrowserData,
  worker: IWorker,
): Promise<any[]> {
  const scriptNames = domOverrides.getWorkerOverrides();
  const script = domOverrides.build(worker.type, scriptNames);
  if (script.callbacks.length) {
    throw new Error("Workers can't create callbacks");
  }
  return worker.evaluate(script.script, true);
}
