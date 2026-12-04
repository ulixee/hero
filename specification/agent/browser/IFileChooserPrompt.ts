import { IJsPath } from '@stag-org/js-path';

export default interface IFileChooserPrompt {
  frameId: number;
  selectMultiple: boolean;
  jsPath: IJsPath;
}
