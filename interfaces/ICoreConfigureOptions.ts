import { IUnblockedPluginClass } from '@stag-org/unblocked-specification/plugin/IUnblockedPlugin';
import type ISessionRegistry from '@stag-org/hero-core/interfaces/ISessionRegistry';

export default interface ICoreConfigureOptions {
  maxConcurrentClientCount?: number;
  maxConcurrentClientsPerBrowser?: number;
  dataDir?: string;
  defaultUnblockedPlugins?: IUnblockedPluginClass[];
  shouldShutdownOnSignals?: boolean;
  sessionRegistry?: ISessionRegistry;
  disableSessionPersistence?: boolean;
}
