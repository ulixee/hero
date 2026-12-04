import type ISourceCodeLocation from '@stag-org/commons/interfaces/ISourceCodeLocation';

export default interface ISourceCodeReference {
  sourcecode: (ISourceCodeLocation & { code: string })[];
}
