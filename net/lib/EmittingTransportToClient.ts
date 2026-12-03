import ITypedEventEmitter from '@stag-org/commons/interfaces/ITypedEventEmitter';
import addGlobalInstance from '@stag-org/commons/lib/addGlobalInstance';
import { TypedEventEmitter } from '@stag-org/commons/lib/eventUtils';
import '@stag-org/commons/lib/SourceMapSupport';
import ITransport, { ITransportEvents } from '../interfaces/ITransport';

let counter = 0;

type TEvents = ITransportEvents & {
  outbound: any;
};

export default class EmittingTransportToClient
  extends TypedEventEmitter<TEvents>
  implements ITransport, ITypedEventEmitter<TEvents>
{
  remoteId = String((counter += 1));
  isConnected = true;

  send(message: any): Promise<void> {
    this.emit('outbound', message);
    return Promise.resolve();
  }
}

addGlobalInstance(EmittingTransportToClient);
