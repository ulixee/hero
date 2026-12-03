import DisconnectedError from '@stag-org/net/errors/DisconnectedError';
import { registerSerializableErrorType } from '@stag-org/commons/lib/TypeSerializer';
import addGlobalInstance from '@stag-org/commons/lib/addGlobalInstance';

export default class DisconnectedFromCoreError extends DisconnectedError {
  public override code = 'DisconnectedFromCore';
  constructor(readonly coreHost: string) {
    super(`This Hero has been disconnected from Core (coreHost: ${coreHost})`);
    this.name = 'DisconnectedFromCore';
  }
}

addGlobalInstance(DisconnectedFromCoreError);
registerSerializableErrorType(DisconnectedFromCoreError);
